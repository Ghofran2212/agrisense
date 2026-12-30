# AgriSense — Testing Documentation

## 1. Overview

AgriSense uses automated backend tests, static code analysis and build validation to verify application quality.

The backend test suite is executed with Vitest. The frontend is validated through Angular production builds and Oxlint.

## 2. Backend Testing

### Testing Framework

- Framework: Vitest
- Coverage provider: V8
- Test file extension: `.spec.ts`

### Test Files

The backend currently contains four test files:

| Test file | Main purpose |
|---|---|
| `alerts/rules.spec.ts` | Detection rule logic |
| `analytics/calc.spec.ts` | Analytics calculations |
| `auth/tenant.spec.ts` | Authentication and tenant-related logic |
| `telemetry/readings.spec.ts` | Telemetry reading logic |

### Execute Backend Tests

Run all backend tests:

```bash
cd backend
npm run test
```

Run tests with coverage:

```bash
npm run test:cov
```

## 3. Backend Test Results

The following results were obtained from a local coverage test execution:

| Metric | Result |
|---|---:|
| Test files passed | 4 |
| Tests passed | 33 |
| Statement coverage | 97.5% |
| Branch coverage | 93.02% |
| Function coverage | 100% |
| Line coverage | 96.42% |

These results represent the recorded local test execution and may change when the code or test suite is updated.

## 4. Backend Static Analysis and Build

Backend lint command:

```bash
npm run lint
```

Recorded result:
- 0 errors.
- 2 warnings.

Backend production build:

```bash
npm run build
```

Recorded result: successful build.

The two lint warnings should be reviewed and resolved where appropriate.

## 5. Frontend Testing

The frontend uses Angular 18 and TypeScript.

Production build:

```bash
cd frontend
npm run build
```

Recorded result: successful production build.

Static analysis:

```bash
npx oxlint@1.100.0 src
```

Recorded result:
- 0 errors.
- 0 warnings.

No frontend automated test files were identified during the current project inspection.

Frontend unit-test coverage is therefore not reported.

## 6. Docker Validation

Docker Compose configuration validation:

```bash
docker compose config --quiet
```

Docker image build:

```bash
docker compose build
```

Recorded result: configuration validation and the backend, frontend and migration image builds completed successfully.

## 7. Continuous Integration

The GitHub Actions workflow validates the backend and frontend.

The workflow includes:
- Dependency installation.
- Prisma client generation.
- Backend linting.
- Backend automated tests and coverage.
- Backend production build.
- Frontend static analysis.
- Frontend production build.
- Docker image build.
- Container vulnerability scanning.
- Conditional image publishing and deployment.

Deployment is conditional on the configured workflow conditions.

## 8. Security and Vulnerability Checks

The CI pipeline uses Trivy to scan container images.

The configured scan targets HIGH and CRITICAL vulnerabilities.

The scan report is uploaded as a workflow artifact. A report-only scan does not necessarily block the pipeline.

## 9. Known Testing Limitations

- Frontend automated test coverage has not yet been established.
- Two backend lint warnings remain to be reviewed.
- Test coverage does not guarantee the absence of defects.
- Integration and end-to-end coverage should be expanded as the application evolves.

## 10. Conclusion

The backend automated test suite, backend and frontend builds, static analysis and Docker image builds provide a foundation for validating AgriSense.

Testing should be repeated after significant code, dependency or configuration changes.