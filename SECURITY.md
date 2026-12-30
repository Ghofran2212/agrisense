# AgriSense — Security Documentation

## 1. Overview

Security is an important part of the AgriSense architecture. The backend implements authentication, role-based access control and protected endpoints.

This document describes the security mechanisms identified in the project source code.

## 2. Authentication

AgriSense uses JSON Web Tokens (JWT) for API authentication.

The authentication guard:
- Protects routes by default.
- Allows public access only to routes explicitly marked with `@Public()`.
- Requires a Bearer token in the HTTP Authorization header.
- Verifies the JWT before allowing access.
- Returns `401 Unauthorized` when the token is missing or invalid.

## 3. Role-Based Access Control

The application defines three roles:

| Role | Description |
|---|---|
| `PLATFORM_ADMIN` | Platform administrator |
| `FARM_MANAGER` | Farm manager |
| `OPERATOR` | Operator |

The backend uses the `@Roles()` decorator and the authentication guard to restrict access to specific operations.

For example, detection-rule creation and modification are restricted to `PLATFORM_ADMIN` and `FARM_MANAGER`.

Unauthorized role access results in `403 Forbidden`.

## 4. Password Security

The User model stores a `passwordHash` field instead of a plaintext password.

Passwords must never be stored or logged in plaintext.

The exact password hashing algorithm and configuration should be verified in the authentication service implementation.

## 5. Refresh Token Security

The database includes a `RefreshToken` model.

It stores:
- A unique token hash.
- The associated user identifier.
- An expiration timestamp.
- An optional revocation timestamp.

The schema also defines cascading deletion of refresh tokens when their associated user is deleted.

## 6. Device Authentication

The telemetry ingestion endpoint is protected by a dedicated `DeviceKeyGuard`.

This separates device authentication from normal user authentication.

The device ingestion endpoint is explicitly configured with `@Public()` and protected by the device-key guard.

Device authentication secrets must be stored securely in environment variables and must not be committed to Git.

## 7. Multi-Tenant Data Isolation

AgriSense organizes users and resources around organizations.

The database schema associates farms, rules and incidents with organizations.

Tenant isolation is important to ensure that users can only access resources permitted by their organization and role.

Backend authorization and tenant-scoping logic must be maintained and tested for every organization-specific operation.

## 8. Environment Variables and Secrets

Sensitive configuration is supplied through environment variables.

Examples include:
- Database connection settings.
- JWT signing secret.
- Device ingestion key.
- Other deployment credentials.

Security recommendations:

- Never commit `.env` files.
- Do not expose credentials in logs or documentation.
- Use strong, unique secrets.
- Restrict access to deployment credentials.
- Rotate secrets when exposure is suspected.

## 9. Database Security

- Use hashed passwords and refresh tokens.
- Restrict database access to trusted services.
- Avoid exposing the MySQL port publicly.
- Keep database credentials outside source control.
- Use persistent storage for database data.

## 10. Security Testing

Security-related behavior should be validated through automated tests, including:

- Missing or invalid JWT tokens.
- Access to protected routes.
- Role-based authorization.
- Organization-level data isolation.
- Refresh-token expiration and revocation.
- Device-key authentication.

The backend test suite includes authentication and tenant-related tests.

## 11. Security Limitations

Security depends on correct configuration of the application and deployment environment.

The implementation should be reviewed regularly, particularly for:
- Token expiration and revocation.
- Password hashing configuration.
- Device-key rotation.
- Tenant isolation across all endpoints.
- HTTPS configuration.
- Dependency vulnerabilities.

## 12. Source Code References

Main security-related files:

- `backend/src/auth/auth.guard.ts`
- `backend/src/auth/auth.service.ts`
- `backend/src/auth/auth.module.ts`
- `backend/src/telemetry/device-key.guard.ts`
- `backend/prisma/schema.prisma`

The source code is the authoritative reference for the implemented security behavior.