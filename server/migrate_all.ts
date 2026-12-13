import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import _path from 'path';
const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = _path.dirname(__filename);
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const clientConfig = {
  host: 'localhost',
  user: 'postgres',
  password: 'ajay123',
  database: 'sceneity',
  port: 5432
};

async function runSql(client: any, sql: any, description: any) {
  console.log(`Applying: ${description}...`);
  try {
    await client.query(sql);
    console.log(`✅ Success: ${description}`);
    return true;
  } catch (err: any) {
    console.error(`❌ Error in ${description}:`, err.message);
    return false;
  }
}

async function migrateAll() {
  const client = new Client(clientConfig);
  await client.connect();

  // 1. AI Music Schema
  const musicPath = path.resolve(__dirname, '../database/ai_music_schema.sql');
  if (fs.existsSync(musicPath)) {
    const musicSql = fs.readFileSync(musicPath, 'utf-8');
    await runSql(client, musicSql, 'database/ai_music_schema.sql');
  }

  // 2. Migrations in server/migrations
  const migrations = [
    '20260714_billing_credit_wallets.sql',
    '20260714_chat_generated_media.sql',
    '20260714_image_style_references.sql',
    '20260817_ai_jobs_reservation.sql',
    '20260906_character_avatar_studio.sql',
    '20260916_dynamic_provider_and_creative_studio.sql'
  ];

  for (const mig of migrations) {
    const migPath = path.resolve(__dirname, 'migrations', mig);
    if (fs.existsSync(migPath)) {
      let migSql = fs.readFileSync(migPath, 'utf-8');
      // In 20260916, video_tracks foreign key might refer to video_projects with id UUID
      migSql = migSql.replace(/project_id VARCHAR\(100\) REFERENCES video_projects\(id\)/g, 'project_id UUID REFERENCES video_projects(id)');
      migSql = migSql.replace(/CREATE TABLE IF NOT EXISTS video_projects \([\s\S]*?\);\n/g, '');
      await runSql(client, migSql, mig);
    }
  }

  // Billing address table if needed
  await runSql(client, `
    CREATE TABLE IF NOT EXISTS billing_addresses (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
      name VARCHAR(255),
      address TEXT,
      city VARCHAR(100),
      state VARCHAR(100),
      postal_code VARCHAR(20),
      country VARCHAR(100),
      tax_id VARCHAR(100),
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `, 'billing_addresses table');

  // List all tables
  const res = await client.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name;
  `);

  console.log(`\n========================================`);
  console.log(`Total active tables in sceneity database: ${res.rowCount}`);
  console.log(`========================================`);
  console.log(res.rows.map((r: any) => r.table_name).join(', '));

  await client.end();
}

migrateAll().catch(err => {
  console.error('Migration fatal error:', err);
  process.exit(1);
});
