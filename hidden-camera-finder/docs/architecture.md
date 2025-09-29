# Architecture Overview

## System Architecture

The Hidden Camera Finder application follows a modern web application architecture with a clear separation of concerns between the backend API and frontend user interface.

```
┌─────────────────┐    HTTP/REST    ┌─────────────────┐
│   Frontend      │◄────────────────►│   Backend API   │
│   (HTML/CSS/JS) │                  │   (Node.js)     │
└─────────────────┘                  └─────────────────┘
         │                                   │
         │                                   │
         ▼                                   ▼
┌─────────────────┐                  ┌─────────────────┐
│   Browser       │                  │   File System   │
│   (User Agent)  │                  │   (Mock Data)   │
└─────────────────┘                  └─────────────────┘
```

## Backend Architecture

### Technology Stack
- **Runtime**: Node.js 14+
- **Framework**: Express.js
- **Testing**: Jest + Supertest
- **Security**: Helmet, CORS
- **Logging**: Custom logger with file output
- **Configuration**: dotenv for environment variables

### Directory Structure
```
backend/
├── server.js              # Main application entry point
├── routes/                # API route definitions
│   └── scan.js           # Scan-related endpoints
├── controllers/          # Business logic layer
│   └── scanController.js # Scan operations
├── middleware/           # Express middleware
│   └── errorHandler.js   # Global error handling
├── utils/                # Utility functions
│   └── logger.js         # Logging utility
├── data/                 # Static data files
│   └── devices.json      # Mock device database
└── tests/                # Unit and integration tests
    └── scan.test.js      # API endpoint tests
```

### API Design

The API follows RESTful principles with the following endpoints:

- `GET /health` - Health check endpoint
- `GET /api/scan` - Perform a camera scan
- `GET /api/scan/results` - Retrieve scan results
- `GET /api/scan/status` - Get current scan status

### Data Flow

1. **Request Reception**: Express middleware processes incoming requests
2. **Routing**: Routes direct requests to appropriate controllers
3. **Business Logic**: Controllers handle the core application logic
4. **Data Access**: Controllers interact with data sources (currently mock data)
5. **Response**: JSON responses are returned to the client

### Error Handling

- Global error handler middleware catches all unhandled errors
- Structured error responses with appropriate HTTP status codes
- Comprehensive logging for debugging and monitoring
- Development vs production error detail levels

## Frontend Architecture

### Technology Stack
- **HTML5**: Semantic markup and accessibility
- **CSS3**: Modern styling with CSS custom properties
- **Vanilla JavaScript**: ES6+ features, no frameworks
- **Fetch API**: HTTP requests to backend API

### Directory Structure
```
frontend/
├── index.html            # Main application page
├── css/
│   └── style.css         # Application styles
├── js/
│   └── app.js            # Main application logic
├── components/           # Reusable UI components
│   ├── navbar.html       # Navigation component
│   └── footer.html       # Footer component
└── assets/               # Static assets
    ├── logo.png          # Application logo
    └── screenshots/      # Demo screenshots
```

### Component Architecture

The frontend uses a component-based approach with:

- **Main Application**: `HiddenCameraFinder` class manages overall state
- **Dynamic Components**: Navbar and footer loaded via fetch
- **Event-Driven**: User interactions trigger API calls and UI updates
- **State Management**: In-memory state for scan results and status

### User Interface Flow

1. **Initial Load**: Components are loaded and event listeners attached
2. **Scan Initiation**: User clicks scan button, triggers API call
3. **Progress Display**: Visual feedback during scan operation
4. **Results Display**: Scan results rendered in structured format
5. **Error Handling**: User-friendly error messages for failures

## Security Considerations

### Backend Security
- Helmet middleware for security headers
- CORS configuration for cross-origin requests
- Input validation and sanitization
- Error message sanitization in production

### Frontend Security
- Content Security Policy (via Helmet)
- Secure HTTP requests only
- Input validation on user interactions
- XSS prevention through proper encoding

## Performance Considerations

### Backend Performance
- Efficient JSON parsing and serialization
- Streaming responses for large datasets
- Connection pooling for database operations (future)
- Caching strategies for frequently accessed data

### Frontend Performance
- Minimal DOM manipulation
- Efficient event handling
- Progressive loading of components
- Optimized CSS for fast rendering

## Scalability

### Horizontal Scaling
- Stateless API design allows for easy scaling
- Load balancer friendly architecture
- Database connection pooling

### Vertical Scaling
- Efficient memory usage
- Optimized algorithms for scan operations
- Monitoring and profiling capabilities

## Deployment

### Development Environment
- Local Node.js server
- Hot reloading with nodemon
- Local file serving for frontend

### Production Environment
- Containerized deployment (Docker)
- Reverse proxy (nginx)
- Environment-specific configurations
- Monitoring and logging aggregation

## Future Enhancements

### Planned Features
- Real network scanning capabilities
- Database integration (MongoDB/PostgreSQL)
- User authentication and authorization
- Real-time scan progress updates
- Advanced filtering and search
- Export functionality (PDF, CSV)
- Mobile application companion

### Technical Improvements
- GraphQL API for flexible queries
- WebSocket support for real-time updates
- Microservices architecture
- CI/CD pipeline implementation
- Performance monitoring and analytics
