# Project Structure

## Root Directory
- `/` - Project root
  - `README.md` - Project overview and setup instructions
  - `.env` - Environment variables
  - `.env.example` - Example environment variables
  - `.gitignore` - Git ignore file
  - `roadmap.md` - Project roadmap
  - `project.md` - Product overview

## Source Code
- `/src` - Application source code
  - `/core` - Core application logic
    - `/scrapers` - Web scraping modules
    - `/analysis` - Competitor analysis algorithms
    - `/monitoring` - Change detection and monitoring
  - `/config` - Configuration settings and feature flags
  - `/utils` - Utility functions and helpers
  - `/models` - Data models and schemas
  - `/api` - API endpoints
  - `/services` - External service integrations

## Frontend
- `/frontend` - User interface
  - `/components` - UI components
  - `/pages` - Application pages
  - `/styles` - CSS/styling files
  - `/public` - Static assets

## Backend
- `/server` - Server-side code
  - `/controllers` - Request handlers
  - `/middleware` - Express middleware
  - `/database` - Database models and migrations
  - `/jobs` - Scheduled jobs

## Data
- `/data` - Data storage
  - `/cache` - Cached responses
  - `/exports` - Exported reports
  - `/snapshots` - Historical snapshots

## Tests
- `/tests` - Testing suite
  - `/unit` - Unit tests
  - `/integration` - Integration tests
  - `/e2e` - End-to-end tests

## Documentation
- `/docs` - Documentation
  - `/api` - API documentation
  - `/setup` - Setup guides
  - `/usage` - Usage examples

## Scripts
- `/scripts` - Utility scripts
  - `/setup` - Setup scripts
  - `/deployment` - Deployment scripts
  - `/data` - Data management scripts
