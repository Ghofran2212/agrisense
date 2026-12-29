# AI usage

Tool: Claude (model Claude Sonnet 5.6), chat interface.
Prompts are copied as typed (French, typos included).

## 1. Planning and project setup
- Prompts:
  - "je partage avec vous un test technique nous avons faire ce travail ensenble"
  - (attached the assessment brief PDF)
  - "je fait quoi"
  - "et ce que ajourdhuoi on va finir"
- Contribution: analysis of the brief, work plan, data model draft, setup commands, docker-compose.yml.
- Files: docker-compose.yml, .env.example, .gitignore, AI_USAGE.md
- Verification: MySQL container reported "healthy".

## 2. Database schema
- Prompts:
  - "donne drectiment le code vers le termiaill de vs code"
  - (pasted terminal errors from PowerShell, npm and Prisma)
- Contribution: Prisma schema, fixes for installation errors.
- Files: backend/prisma/schema.prisma, backend/.npmrc
- Verification: initial migration applied to the local database.

## 3. Authentication and roles
- Prompts: (pasted package.json, tsconfig.json and main.ts)
- Contribution: script setup-auth.mjs generating authentication, session rotation, role guard, health check and seed data.
- Files: backend/src/main.ts, env.ts, app.module.ts, prisma.service.ts, health.controller.ts, src/auth/*, prisma/seed.mjs
- Verification: server started; login with a seeded manager account succeeded.

## 4. Farm management, devices, audit, Swagger
- Prompts: "s affche oui" (confirmation to continue)
- Contribution: script setup-farms.mjs generating the catalog module.
- Files: backend/src/catalog/*, src/app.module.ts, src/main.ts
- Verification: a manager from another organization tried to rename a farm and received 404.

## Manual changes
None to the generated code so far.

## Known limitations
No automated tests yet. Audit records and Swagger pages not yet verified in detail.

## DevOps (Docker, CI/CD, deployment)
Tool: Claude (model Claude Sonnet 5.6), chat interface.
- Prompts:
  - "je finni le travaill de code mais il reste la partie devops nous avons travailler ensenble" (with the assessment brief PDF)
  - "https://github.com/Ghofran2212/agrisense.git"
- Contribution: Dockerfiles, Compose stack, Caddy configuration, GitHub Actions pipeline, DEPLOYMENT.md, proxy setting in main.ts.
- Files: backend/Dockerfile, backend/.dockerignore, frontend/Dockerfile, frontend/.dockerignore, frontend/Caddyfile, docker-compose.yml, .env.example, .github/workflows/ci-cd.yml, DEPLOYMENT.md, backend/src/main.ts
- Verification: to be completed after running the pipeline (Docker was not available to the AI tool).
- Manual changes: to be completed.
