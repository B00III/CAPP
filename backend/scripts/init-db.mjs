/**
 * Creates the local development schema (drops and recreates the 8 tables).
 * Usage: node scripts/init-db.mjs --force
 * NEVER run this against the production database.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPool, closePool } from '../src/config/db.js';
import { env } from '../src/config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const force = process.argv.includes('--force');

async function main() {
  if (env.isProduction) {
    console.error('Refusing to run init-db in production.');
    process.exit(1);
  }
  if (!force) {
    console.error('This script DROPS and RECREATES the 8 attendance tables.');
    console.error(`Target: ${env.dbServer} / ${env.dbDatabase}`);
    console.error('Run again with --force if you are sure this is a local development database.');
    process.exit(1);
  }

  const sqlPath = path.resolve(__dirname, '../database/schema.sql');
  const script = await fs.readFile(sqlPath, 'utf8');
  const batches = script
    .split(/^\s*GO\s*$/gim)
    .map((b) => b.trim())
    .filter(Boolean);

  const pool = await getPool();
  console.log(`Applying schema to ${env.dbServer} / ${env.dbDatabase} (${batches.length} batches)...`);
  for (const batch of batches) {
    await pool.request().query(batch);
  }
  console.log('Schema created successfully.');
}

main()
  .catch((error) => {
    console.error('init-db failed:', error?.message || error?.code || JSON.stringify(error));
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
