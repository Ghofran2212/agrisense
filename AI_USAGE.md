# AI Usage and Transparency

## 1. Overview

AI tools were used during the development and documentation of AgriSense to support project planning, implementation, troubleshooting and DevOps activities.

The project author remains responsible for reviewing, validating and testing the generated outputs.

## 2. AI Tools Used

| Tool | Model | Main usage |
|---|---|---|
| Claude | Claude Sonnet 5.6 | Project planning, code generation, database design and DevOps implementation assistance |
| ChatGPT | GPT-6 | Technical troubleshooting, test-result analysis and documentation preparation |

## 3. Planning and Project Setup

**Tool:** Claude

Contributions:
- Analysis of the technical assessment.
- Project planning and implementation guidance.
- Initial database design.
- Docker Compose configuration assistance.
- Environment and Git configuration assistance.

Files involved:
- `docker-compose.yml`
- `.env.example`
- `.gitignore`
- `AI_USAGE.md`

Verification:
- MySQL container reported a healthy status.

## 4. Database Schema

**Tool:** Claude

Contributions:
- Prisma schema generation.
- Database model design.
- Troubleshooting Prisma and dependency installation issues.

Files involved:
- `backend/prisma/schema.prisma`
- `backend/.npmrc`

Verification:
- Initial database migration was applied successfully.
- The Prisma schema was inspected during documentation preparation.

## 5. Authentication and Authorization

**Tool:** Claude

Contributions:
- Authentication implementation assistance.
- JWT-based authentication.
- Refresh-token management.
- Role-based access control.
- Health endpoint and seed data setup.

Files involved:
- `backend/src/auth/`
- `backend/src/main.ts`
- `backend/src/app.module.ts`
- `backend/src/health.controller.ts`
- `backend/prisma/seed.mjs`

Verification:
- Backend server started successfully.
- Login with a seeded manager account succeeded.
- Authentication and tenant-related tests were subsequently executed.

## 6. Farm Management and Monitoring

**Tool:** Claude

Contributions:
- Farm and catalog module implementation assistance.
- Device and monitoring-related functionality.
- Audit and Swagger integration assistance.

Files involved:
- `backend/src/catalog/`
- Related backend modules and application configuration.

Verification:
- A manager belonging to another organization attempted to rename a farm and received a 404 response.

## 7. DevOps and Deployment

**Tool:** Claude

Contributions:
- Dockerfiles.
- Docker Compose configuration.
- Caddy reverse-proxy configuration.
- GitHub Actions CI/CD workflow.
- Deployment documentation.
- Backend proxy configuration.

Files involved:
- `backend/Dockerfile`
- `backend/.dockerignore`
- `frontend/Dockerfile`
- `frontend/.dockerignore`
- `frontend/Caddyfile`
- `docker-compose.yml`
- `.github/workflows/ci-cd.yml`
- `DEPLOYMENT.md`
- `backend/src/main.ts`

Verification performed:
- Docker Compose configuration validation succeeded.
- Backend, frontend and migration Docker images built successfully.
- GitHub Actions workflow jobs for backend, frontend and image building completed successfully in a recorded run.
- Deployment was skipped in that run because its execution conditions were not met.
- Azure VM deployment and application access were tested separately.

## 8. Testing and Quality Validation

**Tool:** ChatGPT

ChatGPT assisted with interpreting test results and documenting the validation process.

Recorded backend test results:
- 4 test files passed.
- 33 tests passed.
- Statement coverage: 97.5%.
- Branch coverage: 93.02%.
- Function coverage: 100%.
- Line coverage: 96.42%.

Additional validation:
- Backend production build succeeded.
- Frontend production build succeeded.
- Frontend Oxlint reported zero warnings and zero errors.
- Backend lint reported zero errors and two warnings.

No frontend automated test files were identified during the project inspection.

## 9. Documentation Assistance

**Tool:** ChatGPT

ChatGPT assisted in preparing and organizing the following documentation:

- `README.md`
- `HOW_TO_USE.md`
- `ARCHITECTURE.md`
- `DATABASE.md`
- `API.md`
- `SECURITY.md`
- `TESTING.md`
- `LIMITATIONS.md`

The documentation was prepared using project files, terminal outputs and implementation details supplied during the review.

## 10. Human Review and Responsibility

AI-generated suggestions and code were not treated as automatically correct.

The project author performed validation through:
- Reviewing project files.
- Running terminal commands.
- Building Docker images.
- Executing backend tests.
- Building the frontend.
- Checking application accessibility.
- Reviewing deployment and CI/CD results.

AI tools were used as development assistants. Final project decisions and validation remain the responsibility of the project author.

## 11. Known Limitations

- Frontend automated test coverage has not yet been established.
- Two backend lint warnings remain to be reviewed.
- Some security and operational behaviors require further testing.
- Container vulnerability reports require regular review.
- AI-generated code and documentation may require updates as the project evolves.