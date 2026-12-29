# Deployment

## Local
```bash
cp .env.example .env   # fill in the secrets
docker compose up -d --build
docker compose --profile sim up -d simulator
```
Application: http://localhost:8080 - API docs: http://localhost:8080/api/docs

## Architecture
Caddy (`web`) serves Angular and proxies `/api` and `/socket.io` to NestJS. MySQL is only bound to loopback. `migrate` applies migrations and the seed before the backend starts.

## Pipeline (`.github/workflows/ci-cd.yml`)
1. Backend: lint, tests with coverage, build. Frontend: lint, build.
2. Full-stack smoke test (health and login), Trivy 0.69.3 scan, push to Docker Hub (`main` only).
3. Deploy over SSH and HTTPS smoke test (`main` only, when `DEPLOY_ENABLED=true`).

Images are tagged with the commit SHA. The scan is report-only and does not block the pipeline.

## Cloud setup (Azure VM)
1. Create an Ubuntu 24.04 VM (2 vCPU, 4 GB), set a DNS name label, open ports 22, 80, 443 only. SSH uses keys only.
2. Install Docker Engine with the Compose plugin and add the user to the `docker` group.
3. Create `~/agrisense/.env` from `.env.example` with production values.
4. In GitHub, add secrets `DOCKERHUB_TOKEN`, `VM_HOST`, `VM_USER`, `VM_SSH_KEY`, `VM_KNOWN_HOSTS` and variable `DEPLOY_ENABLED=true`.

## Rollback
On the VM, set `IMAGE_TAG` in `.env` to the previous commit SHA, then:
```bash
docker compose pull migrate backend web && docker compose up -d --no-build
```
Database migrations are not reverted: keep them backward compatible.

## Data
`mysql_data` persists across restarts. Never run `docker compose down -v`.

## To complete with real evidence
- [ ] Provider, region, VM size and estimated cost
- [ ] Application URL and successful pipeline run link
- [ ] Trivy results
