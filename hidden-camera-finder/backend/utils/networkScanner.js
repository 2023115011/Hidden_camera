const portscanner = require('portscanner');
const mdns = require('mdns');
const os = require('os');
const logger = require('./logger');

class NetworkScanner {
  constructor() {
    this.localIP = this.getLocalIP();
    this.commonPorts = [80, 443, 554, 8080, 8000]; // HTTP, HTTPS, RTSP, common camera ports
    this.cameraServices = ['_http._tcp', '_rtsp._tcp', '_onvif._tcp', '_ssdp._udp'];
  }

  getLocalIP() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
      for (const iface of interfaces[name]) {
        if (iface.family === 'IPv4' && !iface.internal) {
          return iface.address;
        }
      }
    }
    return '192.168.1.1'; // fallback
  }

  async scanLocalNetwork(subnet = null) {
    const subnetToScan = subnet || `${this.localIP.substring(0, this.localIP.lastIndexOf('.') + 1)}0/24`;
    logger.info(`Starting network scan on subnet: ${subnetToScan}`);

    try {
      // Use portscanner to find open ports on local network
      const hosts = await this.scanHosts(subnetToScan);
      const devices = await this.probeDevices(hosts);
      
      // mDNS/SSDP discovery
      const mdnsDevices = await this.discoverServices();
      
      // Combine and deduplicate
      const allDevices = this.combineDevices(devices, mdnsDevices);
      
      logger.info(`Network scan completed. Found ${allDevices.length} devices.`);
      return allDevices;
    } catch (error) {
      logger.error('Network scan failed:', error);
      throw error;
    }
  }

  async scanHosts(subnet) {
    return new Promise((resolve, reject) => {
      portscanner.findGateways(subnet, (error, gateways) => {
        if (error) return reject(error);
        
        // Scan common hosts in subnet
        const hosts = [];
        const startIP = parseInt(subnet.split('/')[0].split('.').pop()) || 1;
        const endIP = startIP + 254;
        
        let checked = 0;
        const total = endIP - startIP;
        
        for (let i = startIP; i <= endIP; i++) {
          const ip = subnet.split('/')[0].substring(0, subnet.lastIndexOf('.') + 1) + i;
          portscanner.checkPortRange(1, 1, ip, (err, open) => {
            if (!err && open) {
              hosts.push(ip);
            }
            checked++;
            if (checked === total) {
              resolve(hosts);
            }
          });
        }
      });
    });
  }

  async probeDevices(hosts) {
    const devices = [];
    for (const host of hosts) {
      try {
        const openPorts = await this.scanPorts(host);
        if (openPorts.length > 0) {
          devices.push({
            ip: host,
            mac: null, // Would need ARP table or other method
            ports: openPorts,
            services: this.identifyServices(openPorts),
            type: this.guessDeviceType(openPorts),
            riskLevel: this.assessRisk(openPorts),
            confidence: 0.7,
            scanMethod: 'network_probe'
          });
        }
      } catch (error) {
        logger.warn(`Failed to probe ${host}:`, error.message);
      }
    }
    return devices;
  }

  async scanPorts(host) {
    return new Promise((resolve) => {
      const openPorts = [];
      let checked = 0;
      this.commonPorts.forEach(port => {
        portscanner.checkPortStatus(port, host, (error, status) => {
          if (!error && status === 'open') {
            openPorts.push(port);
          }
          checked++;
          if (checked === this.commonPorts.length) {
            resolve(openPorts);
          }
        });
      });
    });
  }

  identifyServices(ports) {
    const services = [];
    if (ports.includes(554)) services.push('RTSP');
    if (ports.includes(80) || ports.includes(8080)) services.push('HTTP');
    if (ports.includes(443)) services.push('HTTPS');
    if (ports.includes(8000)) services.push('Camera UI');
    return services;
  }

  guessDeviceType(ports) {
    if (ports.includes(554)) return 'IP Camera';
    if (ports.includes(80) && ports.includes(8080)) return 'Web Camera';
    if (ports.includes(8000)) return 'Security Camera';
    return 'Unknown Device';
  }

  assessRisk(ports) {
    if (ports.includes(554) || ports.includes(8000)) return 'high';
    if (ports.includes(80) || ports.includes(8080)) return 'medium';
    return 'low';
  }

  discoverServices() {
    return new Promise((resolve) => {
      const devices = [];
      const browser = mdns.createBrowser(mdns.tcp('http'));
      
      browser.on('serviceUp', (service) => {
        if (this.cameraServices.some(s => service.type === s)) {
          devices.push({
            ip: service.addresses[0],
            name: service.name,
            type: service.type,
            port: service.port,
            txt: service.txtRecord,
            riskLevel: 'medium',
            confidence: 0.8,
            scanMethod: 'mdns_discovery'
          });
        }
      });

      browser.start();
      
      setTimeout(() => {
        browser.stop();
        resolve(devices);
      }, 5000); // Scan for 5 seconds
    });
  }

  combineDevices(probed, mdnsDevices) {
    const combined = [...probed];
    mdnsDevices.forEach(mdnsDev => {
      const existing = combined.find(d => d.ip === mdnsDev.ip);
      if (!existing) {
        combined.push(mdnsDev);
      } else {
        // Merge info
        existing.services = [...new Set([...existing.services, mdnsDev.type])];
        existing.type = mdnsDev.type.includes('rtsp') || mdnsDev.type.includes('onvif') ? 'IP Camera' : existing.type;
      }
    });
    return combined;
  }
}

module.exports = NetworkScanner;
