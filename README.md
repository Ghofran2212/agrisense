# AgriSense

AgriSense is a farm monitoring and management platform designed to centralize agricultural data, monitor connected devices, and support operational decision-making.

## Technology Stack

### Frontend
- Angular 18
- TypeScript

### Backend
- NestJS
- Prisma ORM
- MySQL 8.4
- Swagger API documentation

### DevOps
- Docker
- Docker Compose
- GitHub Actions
- Docker Hub
- Azure Virtual Machine
- Caddy / reverse proxy

## Architecture

The application follows a client-server architecture:

- Angular provides the user interface.
- NestJS exposes the REST API.
- Prisma handles database access.
- MySQL stores application data.
- Docker Compose orchestrates the application services.
- GitHub Actions automates validation and deployment workflows.

See `ARCHITECTURE.md` for more details.

## Project Structure

```text
agrisense/
├── backend/
├── frontend/
├── .github/
│   └── workflows/
├── docker-compose.yml
├── AI_USAGE.md
├── DEPLOYMENT.md
└── README.md