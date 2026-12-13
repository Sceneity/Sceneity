import pool from '../../../../config/db.js';
import fs from 'fs/promises';
import path from 'path';
import { projectsDir } from './paths.js';

const TABLE_NAME = 'video_editor_projects';

async function ensureProjectTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
      id VARCHAR(255) PRIMARY KEY,
      name VARCHAR(255) NOT NULL DEFAULT 'Untitled video',
      duration NUMERIC NOT NULL DEFAULT 30,
      project_data JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );
  `);
}

function sanitizeProjectId(projectId = 'local-draft') {
  return String(projectId).replace(/[^a-zA-Z0-9_-]/g, '-');
}

async function loadProjectFromFile(projectId: any) {
  const filePath = path.join(projectsDir, `${sanitizeProjectId(projectId)}.json`);
  const raw = await fs.readFile(filePath, 'utf8');
  return JSON.parse(raw);
}

export async function saveProjectJson(projectId: any, project: any) {
  await ensureProjectTable();

  const safeId = sanitizeProjectId(projectId);
  const projectName = project.name || 'Untitled video';
  const duration = project.duration || 30;
  
  const payload = {
    ...project,
    id: safeId,
    updatedAt: new Date().toISOString(),
  };
  
  const query = `
    INSERT INTO ${TABLE_NAME} (id, name, duration, project_data, created_at, updated_at)
    VALUES ($1, $2, $3, $4, NOW(), NOW())
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      duration = EXCLUDED.duration,
      project_data = EXCLUDED.project_data,
      updated_at = NOW()
    RETURNING project_data;
  `;
  
  const values = [safeId, projectName, duration, JSON.stringify(payload)];
  
  try {
    const result = await pool.query(query, values);
    return result.rows[0].project_data;
  } catch (err) {
    console.error('Failed to save project to Postgres:', err);
    throw err;
  }
}

export async function loadProjectJson(projectId: any) {
  await ensureProjectTable();

  const safeId = sanitizeProjectId(projectId);
  
  const query = `SELECT project_data FROM ${TABLE_NAME} WHERE id = $1`;
  try {
    const result = await pool.query(query, [safeId]);
    if (result.rows.length > 0) {
      return result.rows[0].project_data;
    }

    try {
      const fileProject = await loadProjectFromFile(safeId);
      return await saveProjectJson(safeId, fileProject);
    } catch (fileError: any) {
      if (fileError.code === 'ENOENT') {
        const error: any = new Error('Project not found');
        error.code = 'ENOENT';
        throw error;
      }
      throw fileError;
    }
  } catch (err) {
    throw err;
  }
}

export async function loadAllProjects() {
  await ensureProjectTable();
  const query = `SELECT id, name, duration, project_data as "projectData", created_at as "createdAt", updated_at as "updatedAt" FROM ${TABLE_NAME} ORDER BY updated_at DESC`;
  try {
    const result = await pool.query(query);
    return result.rows;
  } catch (err) {
    console.error('Failed to load all projects:', err);
    throw err;
  }
}

export async function deleteProjectById(projectId: any) {
  await ensureProjectTable();
  const safeId = sanitizeProjectId(projectId);
  const query = `DELETE FROM ${TABLE_NAME} WHERE id = $1 RETURNING id`;
  try {
    const result = await pool.query(query, [safeId]);
    return (result.rowCount ?? 0) > 0;
  } catch (err) {
    throw err;
  }
}
