# AgriSense — System Architecture

## 1. Overview

AgriSense follows a modular client-server architecture. The frontend communicates with the backend through HTTP APIs, while the backend manages business logic and database operations.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Angular 18, TypeScript |
| Backend | NestJS |
| ORM | Prisma |
| Database | MySQL 8.4 |
| Containerization | Docker |
| Orchestration | Docker Compose |
| CI/CD | GitHub Actions |
| Container Registry | Docker Hub |
| Deployment | Azure Virtual Machine |
| Reverse Proxy | Caddy |

## 3. Main Components

### Frontend

The Angular application provides the user interface. It communicates with the backend API and displays application data.

### Backend

The NestJS application handles:
- Authentication and authorization.
- Business logic.
- Data validation.
- Farm and device-related operations.
- Telemetry, alerts and analytics.
- Database access through Prisma.

### Database

MySQL stores application data. Prisma provides database access and migration management.

### Reverse Proxy

Caddy acts as the web server and reverse proxy. It serves the frontend and forwards API and Socket.IO requests to the backend.

### Docker Compose

Docker Compose manages the application services:
- MySQL
- Database migration and seeding
- Backend
- Frontend

The simulator is available through the optional `sim` profile.

## 4. Application Flow

1. The user accesses the Angular frontend through a browser.
2. The frontend sends HTTP requests to the backend.
3. NestJS validates requests and executes business logic.
4. Prisma communicates with MySQL.
5. The backend returns responses to the frontend.
6. The frontend displays the resulting information.

## 5. Deployment Architecture

The application is containerized using Docker.

The deployment environment uses:
- An Azure Linux virtual machine.
- Docker Engine and Docker Compose.
- Docker images stored in Docker Hub.
- A reverse proxy for web and API traffic.
- GitHub Actions for automated validation and deployment.

## 6. Architecture Diagram

```text
                User Browser
                     |
                     v
              Caddy / Reverse Proxy
                     |
             +-------+--------+
             |                |
             v                v
       Angular Frontend   NestJS Backend
                              |
                              v
                         Prisma ORM
                              |
                              v
                           MySQL