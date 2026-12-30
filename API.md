# AgriSense — API Documentation

## 1. Overview

AgriSense exposes a REST API developed with NestJS.

The API supports authentication, health monitoring, telemetry ingestion, alert management, incident tracking and irrigation recommendations.

Interactive API documentation is available through Swagger:

`http://localhost:8080/api/docs`

## 2. Base URL

Local environment:

`http://localhost:8080`

The API is accessed through the configured reverse proxy.

## 3. Health Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check application health |

## 4. Authentication Endpoints

Base path: `/auth`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/login` | Authenticate a user |
| POST | `/auth/refresh` | Refresh authentication tokens |
| POST | `/auth/logout` | Log out and revoke the refresh token |
| GET | `/auth/me` | Retrieve the authenticated user's information |

## 5. Alert and Rule Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/rules` | List detection rules |
| POST | `/rules` | Create a detection rule |
| PATCH | `/rules/:id` | Configure or disable a rule |

Rule creation and modification are restricted to `PLATFORM_ADMIN` and `FARM_MANAGER` roles.

## 6. Incident Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/incidents` | List incidents |
| GET