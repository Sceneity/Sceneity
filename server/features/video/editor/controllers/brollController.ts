import pool from '../../../../config/db.js';
import { CREDIT_COSTS } from '../../../../config/pricing.js';
import { chargeCreditsForRequest } from './creditUtils.js';
import { randomUUID } from 'crypto';

export const setupBrollTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ai_broll_jobs (
        id UUID PRIMARY KEY,
        project_id UUID,
        prompt TEXT,
        duration INTEGER,
        style TEXT,
        camera_angle TEXT,
        provider TEXT,
        status TEXT,
        output_url TEXT,
        created_at TIMESTAMP
      )
    `);
    console.log('AI B-Roll table ready.');
  } catch (error) {
    console.error('Error creating ai_broll_jobs table:', error);
  }
};

// Initialize table on load
setupBrollTable();

export async function generateBroll(req: any, res: any) {
  try {
    const { projectId, prompt, duration, provider = 'Wan 2.1', style = 'Cinematic', cameraAngle = 'Drone' } = req.body;
    
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const jobId = randomUUID();
    
    // Create initial job in DB
    await pool.query(
      `INSERT INTO ai_broll_jobs (id, project_id, prompt, duration, style, camera_angle, provider, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'processing', NOW())`,
      [jobId, projectId || null, prompt, duration || 5, style, cameraAngle, provider]
    );

    // MOCK DELAY to simulate Generation Time (e.g., 2-3 seconds)
    await new Promise((resolve) => setTimeout(resolve, 2500));

    // MOCK RESPONSES - Since we don't have actual APIs yet, we'll return a placeholder video URL.
    // In reality, this would poll Veo/Runway/Kling API.
    const mockOutputUrl = '/uploads/media/mock-broll-video.mp4'; // Assuming we have some mock video, or a generic placeholder URL
    
    await pool.query(
      `UPDATE ai_broll_jobs SET status = 'completed', output_url = $1, updated_at = NOW() WHERE id = $2`,
      [mockOutputUrl, jobId]
    );

    const creditResult = await chargeCreditsForRequest(
      req,
      CREDIT_COSTS.video_editor_broll,
      'video_editor_broll',
      { success: true, kind: 'video', output: mockOutputUrl, status: 'completed', mock: true },
      jobId
    );

    return res.json({
      success: true,
      jobId,
      media: {
        id: jobId,
        url: mockOutputUrl, // Real output would go here
        kind: 'video',
        name: `B-Roll: ${style} - ${cameraAngle}`,
        duration: duration || 5,
        type: 'video/mp4'
      },
      ...creditResult,
    });

  } catch (error: any) {
    console.error('Generate B-Roll Error:', error);
    return res.status(error.status || 500).json({
      error: `Failed to generate b-roll: ${error.message}`,
      creditsNeeded: error.creditsNeeded,
    });
  }
}

export async function generateBrollFromScript(req: any, res: any) {
  try {
    const { projectId, script, provider = 'Wan 2.1' } = req.body;
    if (!script) {
      return res.status(400).json({ error: 'Script is required' });
    }

    // Advanced NLP Mock: Splitting by newlines or periods to detect scenes
    const rawScenes = script.split(/\n+|\.\s+/).filter((s: any) => s.trim().length > 10);
    
    const generatedClips: any[] = [];

    // Process scenes in parallel (mock)
    await Promise.all(rawScenes.map(async (sceneText: any, index: any) => {
      const jobId = randomUUID();
      const style = 'Cinematic';
      const cameraAngle = 'Auto';
      const duration = 5;

      await pool.query(
        `INSERT INTO ai_broll_jobs (id, project_id, prompt, duration, style, camera_angle, provider, status, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'processing', NOW())`,
        [jobId, projectId || null, sceneText.trim(), duration, style, cameraAngle, provider]
      );

      // Simulating API wait
      await new Promise((resolve) => setTimeout(resolve, 2000 + (Math.random() * 1000)));

      const mockOutputUrl = `/uploads/media/mock-broll-scene-${index + 1}.mp4`;

      await pool.query(
        `UPDATE ai_broll_jobs SET status = 'completed', output_url = $1 WHERE id = $2`,
        [mockOutputUrl, jobId]
      );

      generatedClips.push({
        id: jobId,
        url: mockOutputUrl,
        kind: 'video',
        name: `Scene ${index + 1}`,
        duration,
        type: 'video/mp4',
        sceneText: sceneText.trim()
      });
    }));

    const scriptCreditCost = CREDIT_COSTS.video_editor_broll_script * generatedClips.length;
    const creditResult = scriptCreditCost > 0
      ? await chargeCreditsForRequest(
          req,
          scriptCreditCost,
          'video_editor_broll_script',
          {
            success: true,
            kind: 'video',
            output: generatedClips[0]?.url,
            status: 'completed',
            mock: true,
          },
          generatedClips[0]?.id
        )
      : { creditsCharged: 0, remainingCredits: req.user?.plan === 'admin' ? -1 : null };

    return res.json({
      success: true,
      clips: generatedClips,
      ...creditResult
    });

  } catch (error: any) {
    console.error('Generate Script B-Roll Error:', error);
    return res.status(error.status || 500).json({
      error: `Failed to generate script b-roll: ${error.message}`,
      creditsNeeded: error.creditsNeeded,
    });
  }
}
