import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import _path from 'path';
const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = _path.dirname(__filename);
const { Pool } = require('pg');
const pool = new Pool({
  host: 'localhost',
  user: 'postgres',
  password: 'ajay123',
  database: 'sceneity',
  port: 5432
});

async function addAddressColumn() {
  try {
    await pool.query(`ALTER TABLE billing_addresses ADD COLUMN IF NOT EXISTS address TEXT;`);
    console.log("Successfully added address column to billing_addresses");
  } catch (err) {
    console.error("Error adding column:", err);
  } finally {
    pool.end();
  }
}

addAddressColumn();
