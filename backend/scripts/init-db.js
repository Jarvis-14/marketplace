// Convenience script: `npm run db:init` applies schema.sql and seed.sql using the same
// .env settings as the API, so beginners don't need the psql command-line tool.
// (You can still run the .sql files with psql if you prefer; both do the same thing.)
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const { config, assertRequiredEnv } = require('../src/config/env');

async function main() {
  assertRequiredEnv();
  const client = new Client(config.db);
  await client.connect();
  try {
    for (const file of ['schema.sql', 'seed.sql']) {
      const sql = fs.readFileSync(path.join(__dirname, '..', '..', 'database', file), 'utf8');
      await client.query(sql); // pg allows several statements in one call when there are no parameters
      console.log(`Applied ${file}`);
    }
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('Database initialisation failed:', err.message);
  process.exit(1);
});
