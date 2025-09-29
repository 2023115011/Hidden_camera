# Project Improvements TODO

## Frontend
- [ ] Add responsive CSS for mobile devices (update style.css)
- [ ] Implement WebSocket for real-time scan progress (update app.js)
- [ ] Enhance results visualization with charts (using Chart.js in app.js)

## Backend
- [ ] Add WebSocket support with Socket.io for live updates (update server.js, package.json)
- [ ] Improve Bluetooth scanner with more camera signatures (update bluetoothScanner.js)
- [ ] Add WiFi scanning using additional libraries if needed (update networkScanner.js, package.json)

## Features
- [ ] User authentication for saving scan history (add auth routes, JWT)
- [ ] Device risk assessment with ML-like scoring (update utils or add new module)

## Testing
- [ ] Add more test cases for scanners (update tests/scan.test.js)

## Documentation
- [ ] Update README with full setup and usage (update README.md)

## Followup
- [ ] Install dependencies (socket.io, chart.js, etc.)
- [ ] Test all scanning modes
- [ ] Verify on mobile browser
