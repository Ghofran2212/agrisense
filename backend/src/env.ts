import { existsSync } from 'node:fs';

// Local development reads .env; containers receive real environment variables.
if (existsSync('.env')) process.loadEnvFile('.env');
