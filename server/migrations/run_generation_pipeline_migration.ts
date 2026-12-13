import fs from 'fs';
import path from 'path';
import pool from '../config/db.js';

async function runMigration() {
    try {
        const sqlPath = path.resolve('./server/migrations/20260924_storyboard_generation_pipeline.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');
        console.log('Running migration: 20260924_storyboard_generation_pipeline.sql');
        await pool.query(sql);
        console.log('✅ Migration executed successfully!');
        process.exit(0);
    } catch (err) {
        console.error('❌ Migration failed:', err);
        process.exit(1);
    }
}

runMigration();
