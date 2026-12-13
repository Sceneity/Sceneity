import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import _path from 'path';
const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = _path.dirname(__filename);
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'ajay123',
  database: process.env.DB_NAME || 'sceneity',
  port: Number(process.env.DB_PORT) || 5432
});

async function runMigration() {
  try {
    const sqlPath = path.join(__dirname, 'migrations', '20260918_flow_storyboard_creative_os.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    console.log('Applying Flow & Storyboard migration...');
    await pool.query(sql);
    console.log('✅ Migration applied successfully!');
  } catch (err: any) {
    console.error('Migration notice / status:', err.message);
  } finally {
    await pool.end();
  }
}

runMigration();
