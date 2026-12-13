import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import _path from 'path';
const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = _path.dirname(__filename);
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

const TEMPLATES = [
  {
    id: 'video-commercial',
    title: 'AI Video Commercial Producer',
    description: 'Transform a single commercial concept into a high-production 4K video ad with script, hero visuals, cinematic motion, and voiceover.',
    category: 'commercial',
    difficulty: 'intermediate',
    estimated_credits: 45,
    supported_models: JSON.stringify(['gpt-4o', 'flux-2-pro', 'kling', 'elevenlabs']),
    nodes: JSON.stringify([
      { id: 'node_1', type: 'prompt_input', position: { x: 100, y: 150 }, config: { prompt: 'Futuristic running shoes made of liquid neon mesh powering through midnight rain.' } },
      { id: 'node_2', type: 'llm_generate', position: { x: 420, y: 150 }, config: { systemPrompt: 'Write a high-energy 10-second cinematic voiceover and visual direction.' } },
      { id: 'node_3', type: 'text_to_image', position: { x: 760, y: 100 }, config: { quality: 'hd', aspectRatio: '16:9' } },
      { id: 'node_4', type: 'audio_tts', position: { x: 760, y: 350 }, config: { voice: 'Adam' } },
      { id: 'node_5', type: 'image_to_video', position: { x: 1100, y: 100 }, config: { duration: 5, cameraMotion: 'fpv_drone' } },
      { id: 'node_6', type: 'timeline_output', position: { x: 1450, y: 220 }, config: { label: 'Commercial Master' } }
    ]),
    edges: JSON.stringify([
      { id: 'e1', source: 'node_1', sourceHandle: 'prompt', target: 'node_2', targetHandle: 'prompt', sourceType: 'prompt', targetType: 'prompt' },
      { id: 'e2', source: 'node_2', sourceHandle: 'text', target: 'node_3', targetHandle: 'prompt', sourceType: 'text', targetType: 'prompt' },
      { id: 'e3', source: 'node_2', sourceHandle: 'text', target: 'node_4', targetHandle: 'text', sourceType: 'text', targetType: 'text' },
      { id: 'e4', source: 'node_3', sourceHandle: 'image', target: 'node_5', targetHandle: 'image', sourceType: 'image', targetType: 'image' },
      { id: 'e5', source: 'node_5', sourceHandle: 'video', target: 'node_6', targetHandle: 'video', sourceType: 'video', targetType: 'video' },
      { id: 'e6', source: 'node_4', sourceHandle: 'audio', target: 'node_6', targetHandle: 'audio', sourceType: 'audio', targetType: 'audio' }
    ]),
    variables: JSON.stringify({ brand: 'Sceneity Velocity', mood: 'epic cyberpunk' }),
    thumbnail_url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop',
    is_featured: true
  },
  {
    id: 'character-storybook',
    title: 'Consistent Character Storybook',
    description: 'Cast a character from your Sceneity Character Studio and generate cohesive narrative scenes maintaining appearance, wardrobe, and art style.',
    category: 'storytelling',
    difficulty: 'beginner',
    estimated_credits: 30,
    supported_models: JSON.stringify(['flux-dev', 'gemini-2.5-flash', 'elevenlabs']),
    nodes: JSON.stringify([
      { id: 'node_char', type: 'character_input', position: { x: 100, y: 200 }, config: {} },
      { id: 'node_story', type: 'llm_generate', position: { x: 420, y: 200 }, config: { systemPrompt: 'Write 3 scene beats for a whimsical adventure.' } },
      { id: 'node_scene1', type: 'text_to_image', position: { x: 800, y: 100 }, config: { style: 'storybook_illustration' } },
      { id: 'node_narrator', type: 'audio_tts', position: { x: 800, y: 350 }, config: { voice: 'Bella' } },
      { id: 'node_preview', type: 'media_preview', position: { x: 1150, y: 220 }, config: {} }
    ]),
    edges: JSON.stringify([
      { id: 'e1', source: 'node_char', sourceHandle: 'character', target: 'node_story', targetHandle: 'character', sourceType: 'character', targetType: 'character' },
      { id: 'e2', source: 'node_story', sourceHandle: 'text', target: 'node_scene1', targetHandle: 'prompt', sourceType: 'text', targetType: 'prompt' },
      { id: 'e3', source: 'node_story', sourceHandle: 'text', target: 'node_narrator', targetHandle: 'text', sourceType: 'text', targetType: 'text' },
      { id: 'e4', source: 'node_scene1', sourceHandle: 'image', target: 'node_preview', targetHandle: 'image', sourceType: 'image', targetType: 'image' }
    ]),
    variables: JSON.stringify({ characterName: 'Luna the Alchemist' }),
    thumbnail_url: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=600&auto=format&fit=crop',
    is_featured: true
  },
  {
    id: 'product-social-reel',
    title: 'Product Photo to Social Reel',
    description: 'Upload a raw product photo, cleanly remove the background, upscale to 4K, and generate a dynamic 360-orbit social media reel.',
    category: 'ecommerce',
    difficulty: 'beginner',
    estimated_credits: 35,
    supported_models: JSON.stringify(['remove-bg', 'upscaler', 'wan-2.1']),
    nodes: JSON.stringify([
      { id: 'node_input', type: 'image_input', position: { x: 100, y: 180 }, config: {} },
      { id: 'node_rembg', type: 'image_remove_bg', position: { x: 420, y: 180 }, config: {} },
      { id: 'node_upscale', type: 'image_upscale', position: { x: 750, y: 180 }, config: { factor: 2 } },
      { id: 'node_animate', type: 'image_to_video', position: { x: 1100, y: 180 }, config: { cameraMotion: 'orbit_360', duration: 5 } },
      { id: 'node_preview', type: 'media_preview', position: { x: 1450, y: 180 }, config: {} }
    ]),
    edges: JSON.stringify([
      { id: 'e1', source: 'node_input', sourceHandle: 'image', target: 'node_rembg', targetHandle: 'image', sourceType: 'image', targetType: 'image' },
      { id: 'e2', source: 'node_rembg', sourceHandle: 'image', target: 'node_upscale', targetHandle: 'image', sourceType: 'image', targetType: 'image' },
      { id: 'e3', source: 'node_upscale', sourceHandle: 'image', target: 'node_animate', targetHandle: 'image', sourceType: 'image', targetType: 'image' },
      { id: 'e4', source: 'node_animate', sourceHandle: 'video', target: 'node_preview', targetHandle: 'video', sourceType: 'video', targetType: 'video' }
    ]),
    variables: JSON.stringify({ productType: 'Cosmetics & Perfume' }),
    thumbnail_url: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=600&auto=format&fit=crop',
    is_featured: true
  },
  {
    id: 'faceless-shorts',
    title: 'Viral Faceless Shorts Automation',
    description: 'Feed an intriguing topic or hook; the workflow generates a viral narration script, visual scenes, studio voiceover, and output clip ready for TikTok & YouTube Shorts.',
    category: 'social',
    difficulty: 'intermediate',
    estimated_credits: 40,
    supported_models: JSON.stringify(['deepseek-v3', 'flux-2-pro', 'wan-2.1', 'elevenlabs']),
    nodes: JSON.stringify([
      { id: 'node_topic', type: 'prompt_input', position: { x: 100, y: 180 }, config: { prompt: 'Top 3 deepest ocean mysteries science cannot explain.' } },
      { id: 'node_script', type: 'llm_generate', position: { x: 420, y: 180 }, config: { systemPrompt: 'Write a gripping 20-second TikTok / YouTube Short hook and fast-paced narration.' } },
      { id: 'node_frame', type: 'text_to_image', position: { x: 760, y: 100 }, config: { aspectRatio: '9:16' } },
      { id: 'node_voice', type: 'audio_tts', position: { x: 760, y: 320 }, config: { voice: 'Antoni' } },
      { id: 'node_motion', type: 'image_to_video', position: { x: 1100, y: 100 }, config: { aspectRatio: '9:16', duration: 5 } },
      { id: 'node_out', type: 'timeline_output', position: { x: 1450, y: 200 }, config: { label: 'Shorts Composition' } }
    ]),
    edges: JSON.stringify([
      { id: 'e1', source: 'node_topic', sourceHandle: 'prompt', target: 'node_script', targetHandle: 'prompt', sourceType: 'prompt', targetType: 'prompt' },
      { id: 'e2', source: 'node_script', sourceHandle: 'text', target: 'node_frame', targetHandle: 'prompt', sourceType: 'text', targetType: 'prompt' },
      { id: 'e3', source: 'node_script', sourceHandle: 'text', target: 'node_voice', targetHandle: 'text', sourceType: 'text', targetType: 'text' },
      { id: 'e4', source: 'node_frame', sourceHandle: 'image', target: 'node_motion', targetHandle: 'image', sourceType: 'image', targetType: 'image' },
      { id: 'e5', source: 'node_motion', sourceHandle: 'video', target: 'node_out', targetHandle: 'video', sourceType: 'video', targetType: 'video' },
      { id: 'e6', source: 'node_voice', sourceHandle: 'audio', target: 'node_out', targetHandle: 'audio', sourceType: 'audio', targetType: 'audio' }
    ]),
    variables: JSON.stringify({ niche: 'Deep Ocean Mysteries' }),
    thumbnail_url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop',
    is_featured: true
  },
  {
    id: 'video-localizer',
    title: 'Multi-Lingual Video & Voiceover Localizer',
    description: 'Translate and generate synchronized voiceovers and captions for international audiences across Spanish, Japanese, French, and German.',
    category: 'localization',
    difficulty: 'advanced',
    estimated_credits: 25,
    supported_models: JSON.stringify(['gpt-4o', 'elevenlabs']),
    nodes: JSON.stringify([
      { id: 'node_script', type: 'prompt_input', position: { x: 100, y: 180 }, config: { prompt: 'Welcome to Sceneity, the next-generation creative operating system for multi-modal AI.' } },
      { id: 'node_translate', type: 'llm_generate', position: { x: 450, y: 180 }, config: { systemPrompt: 'Translate this script accurately into natural spoken Spanish, keeping cadence.' } },
      { id: 'node_voice_es', type: 'audio_tts', position: { x: 800, y: 180 }, config: { voice: 'Sofia' } },
      { id: 'node_preview', type: 'media_preview', position: { x: 1150, y: 180 }, config: {} }
    ]),
    edges: JSON.stringify([
      { id: 'e1', source: 'node_script', sourceHandle: 'prompt', target: 'node_translate', targetHandle: 'prompt', sourceType: 'prompt', targetType: 'prompt' },
      { id: 'e2', source: 'node_translate', sourceHandle: 'text', target: 'node_voice_es', targetHandle: 'text', sourceType: 'text', targetType: 'text' },
      { id: 'e3', source: 'node_voice_es', sourceHandle: 'audio', target: 'node_preview', targetHandle: 'audio', sourceType: 'audio', targetType: 'audio' }
    ]),
    variables: JSON.stringify({ targetLanguage: 'Spanish' }),
    thumbnail_url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&auto=format&fit=crop',
    is_featured: true
  }
];

async function seed() {
  try {
    console.log('Seeding curated Flow Templates...');
    for (const t of TEMPLATES) {
      const query = `
        INSERT INTO flow_templates (id, title, description, category, difficulty, estimated_credits, supported_models, nodes, edges, variables, thumbnail_url, is_featured)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        ON CONFLICT (id) DO UPDATE SET
          title = EXCLUDED.title,
          description = EXCLUDED.description,
          category = EXCLUDED.category,
          difficulty = EXCLUDED.difficulty,
          estimated_credits = EXCLUDED.estimated_credits,
          supported_models = EXCLUDED.supported_models,
          nodes = EXCLUDED.nodes,
          edges = EXCLUDED.edges,
          variables = EXCLUDED.variables,
          thumbnail_url = EXCLUDED.thumbnail_url,
          is_featured = EXCLUDED.is_featured
      `;
      await pool.query(query, [
        t.id, t.title, t.description, t.category, t.difficulty,
        t.estimated_credits, t.supported_models, t.nodes, t.edges,
        t.variables, t.thumbnail_url, t.is_featured
      ]);
    }
    console.log(`✅ Successfully seeded ${TEMPLATES.length} Flow templates!`);
  } catch (err: any) {
    console.error('Seed error:', err.message);
  } finally {
    await pool.end();
  }
}

seed();
