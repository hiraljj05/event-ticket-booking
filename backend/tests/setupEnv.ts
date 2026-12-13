import { execSync } from 'child_process';

/** Creates a fresh test database schema once before the whole suite. */
export default async function globalSetup() {
  execSync('npx prisma db push --force-reset --skip-generate', {
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'inherit',
  });
}