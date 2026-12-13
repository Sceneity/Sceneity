import { callAI } from '../../../providers/router.js';
import shotRepository from '../repositories/shotRepository.js';
import sceneRepository from '../repositories/sceneRepository.js';
import bibleRepository from '../repositories/bibleRepository.js';
import storyboardRepository from '../repositories/storyboardRepository.js';

export class ShotPlanningService {
    cleanAiJsonResponse(raw: any) {
        if (!raw) return '[]';
        let str = typeof raw === 'string' ? raw : (raw.text || raw.content || JSON.stringify(raw));
        str = str.replace(/^```json\s*/im, '').replace(/^```\s*/im, '').replace(/```$/m, '').trim();
        const startIdx = str.indexOf('[');
        const endIdx = str.lastIndexOf(']');
        if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
            return str.substring(startIdx, endIdx + 1);
        }
        const objStart = str.indexOf('{');
        const objEnd = str.lastIndexOf('}');
        if (objStart !== -1 && objEnd !== -1 && objEnd > objStart) {
            return str.substring(objStart, objEnd + 1);
        }
        return str;
    }

    /**
     * AI Scene → Shot Plan Generator
     * Analyzes scene objectives, dialogue, characters, emotional beats, and cinematic pacing
     * to produce a professional director's shot list.
     */
    async planSceneShots({ storyboardId, sceneId, user, shotCount = 5, style = 'cinematic', directorStyle = 'Fincher / Villeneuve' }: any) {
        const storyboard = await storyboardRepository.getStoryboardById(storyboardId);
        const scene = await sceneRepository.getSceneById(sceneId);
        if (!scene) throw new Error('Scene not found');

        const characters = await bibleRepository.listCharacters(storyboardId);
        const locations = await bibleRepository.listLocations(storyboardId);
        const props = await bibleRepository.listProps(storyboardId);

        const systemPrompt = `
You are a master Hollywood Director and Director of Photography (cinematic style: ${directorStyle}).
Your job is to break down this scene into a film production shot plan (${shotCount} shots) following professional cinematic language:
- Visual variety: establishing wide, medium coverage, inserts/cutaways, close-ups for emotional peaks, two-shots for dialogue.
- Camera optics: choose focal length (e.g., 24mm wide, 35mm environmental, 50mm natural, 85mm portrait/emotional, 135mm telephoto compressed).
- Movement: static, dolly_in, tracking, slow_push, pan, tilt, handheld.
- Purpose: clearly define why this shot exists in the visual grammar of the scene.
- Visual Prompt: create a hyper-detailed prompt for AI image generation adhering to the project's style ("${style || 'cinematic'}"). Mention lighting, color palette, atmospheric depth, and framing.

Return ONLY a valid JSON array of shot objects matching this exact schema:
[
  {
    "shot_number": 1,
    "title": "Establishing Wide",
    "purpose": "Establish location geography and moody atmospheric tone",
    "shot_type": "wide",
    "camera_angle": "eye_level",
    "focal_length": "24mm",
    "movement": "slow_push",
    "composition": "leading_lines",
    "lighting": "low_key",
    "duration": 4.5,
    "action": "Description of physical action in frame",
    "dialogue": "Spoken dialogue if present or empty string",
    "visual_prompt": "Ultra-detailed prompt for AI image rendering with lighting and atmosphere",
    "negative_prompt": "blurry, low quality, oversaturated, deformed",
    "character_names": ["Name of character present"],
    "prop_names": ["Prop name if featured"]
  }
]
`;

        const sceneContext = `
Storyboard Title: ${storyboard?.title || 'Untitled'}
Genre: ${storyboard?.genre || 'Drama'} | Mood: ${storyboard?.mood || 'Cinematic'} | Aspect Ratio: ${storyboard?.aspect_ratio || '16:9'}
Scene ${scene.scene_number}: ${scene.heading || scene.title || 'Scene'}
Location: ${scene.environment || scene.int_ext || 'INT'} ${scene.location || ''} - Time: ${scene.time_of_day || 'NIGHT'}
Scene Objective: ${scene.objective || 'Develop characters and narrative tension'}
Emotional Beat: ${scene.emotional_beat || 'Tension and anticipation'}
Scene Description: ${scene.description || scene.visual_prompt || ''}
Dialogue / Actions: ${scene.voiceover_text || scene.description || ''}

Available Characters: ${characters.map(c => `${c.name} (${c.role || 'Character'}, ${c.description || ''})`).join(', ')}
Available Locations: ${locations.map(l => l.name).join(', ')}
Available Props: ${props.map(p => p.name).join(', ')}
Target Shot Count: ${shotCount}
`;

        let rawResponse;
        try {
            rawResponse = await callAI(sceneContext, { systemPrompt, user, temperature: 0.65 });
        } catch (err: any) {
            console.warn('[ShotPlanningService] AI call failed, using intelligent algorithmic generator:', err.message);
            rawResponse = null;
        }

        let proposedShots: any[] = [];
        if (rawResponse) {
            try {
                const cleaned = this.cleanAiJsonResponse(rawResponse);
                const parsed = JSON.parse(cleaned);
                proposedShots = Array.isArray(parsed) ? parsed : (parsed.shots || []);
            } catch (e: any) {
                console.warn('[ShotPlanningService] JSON parse failed, falling back to cinematic template:', e.message);
            }
        }

        // High quality fallback if AI or parse was empty
        if (!proposedShots || proposedShots.length === 0) {
            proposedShots = [
                {
                    shot_number: 1,
                    title: 'Scene Establishing Shot',
                    purpose: 'Establish environment, atmosphere, and spatial geography',
                    shot_type: 'wide',
                    camera_angle: 'eye_level',
                    focal_length: '24mm',
                    movement: 'dolly_in',
                    composition: 'leading_lines',
                    lighting: 'low_key',
                    duration: 4.0,
                    action: `${scene.heading || 'Scene'} opens, setting the atmospheric tone.`,
                    dialogue: '',
                    visual_prompt: `Cinematic wide establishing shot of ${scene.heading || 'location'}, ${storyboard?.style || 'cinematic'} aesthetic, detailed architectural atmosphere, atmospheric lighting, 8k resolution, cinematic color grade`,
                    negative_prompt: 'blurry, lowres, distorted',
                    character_names: characters[0] ? [characters[0].name] : [],
                    prop_names: []
                },
                {
                    shot_number: 2,
                    title: 'Character Introduction',
                    purpose: 'Introduce protagonist and their immediate physical/emotional state',
                    shot_type: 'medium',
                    camera_angle: 'eye_level',
                    focal_length: '50mm',
                    movement: 'static',
                    composition: 'rule_of_thirds',
                    lighting: 'natural',
                    duration: 3.5,
                    action: 'Character stands poised, taking in the environment.',
                    dialogue: '',
                    visual_prompt: `Cinematic medium shot of protagonist in ${scene.heading || 'environment'}, shallow depth of field, 50mm anamorphic lens, filmic texture, moody lighting`,
                    negative_prompt: 'blurry, amateur, bad anatomy',
                    character_names: characters[0] ? [characters[0].name] : [],
                    prop_names: []
                },
                {
                    shot_number: 3,
                    title: 'Atmospheric Environmental Insert',
                    purpose: 'Visual punctuation highlighting tension or key prop detail',
                    shot_type: 'insert',
                    camera_angle: 'high_angle',
                    focal_length: '85mm',
                    movement: 'static',
                    composition: 'center_weighted',
                    lighting: 'low_key',
                    duration: 2.0,
                    action: 'Close detail of environmental element or key narrative prop.',
                    dialogue: '',
                    visual_prompt: `Cinematic macro insert shot of tactile details, cinematic lighting, sharp focal plane, film grain, atmospheric depth`,
                    negative_prompt: 'blurry, flat',
                    character_names: [],
                    prop_names: props[0] ? [props[0].name] : []
                },
                {
                    shot_number: 4,
                    title: 'Dramatic Confrontation / Entrance',
                    purpose: 'Drive narrative conflict and shift dynamic between subjects',
                    shot_type: 'medium_close_up',
                    camera_angle: 'low_angle',
                    focal_length: '50mm',
                    movement: 'tracking',
                    composition: 'rule_of_thirds',
                    lighting: 'dramatic_rim',
                    duration: 4.0,
                    action: 'Characters engage as tension escalates.',
                    dialogue: scene.voiceover_text ? scene.voiceover_text.slice(0, 100) : '',
                    visual_prompt: `Dramatic medium close-up, intense expressions, dynamic cinematic lighting, depth of field, high contrast, cinematic film still`,
                    negative_prompt: 'cartoon, oversaturated, deformed',
                    character_names: characters.slice(0, 2).map(c => c.name),
                    prop_names: []
                },
                {
                    shot_number: 5,
                    title: 'Emotional Climax Close-Up',
                    purpose: 'Capture internal emotional turn or critical reaction beat',
                    shot_type: 'close_up',
                    camera_angle: 'eye_level',
                    focal_length: '85mm',
                    movement: 'push_in',
                    composition: 'center_weighted',
                    lighting: 'low_key',
                    duration: 3.5,
                    action: 'Intense micro-expression revealing character decision.',
                    dialogue: '',
                    visual_prompt: `Cinematic tight close-up on character eyes and face, subtle emotional intensity, catchlight in eyes, 85mm portrait lens, dramatic rim lighting`,
                    negative_prompt: 'blurry, bad eyes, flat lighting',
                    character_names: characters[0] ? [characters[0].name] : [],
                    prop_names: []
                }
            ];
        }

        return proposedShots;
    }

    /**
     * Applies proposed shot plan to the scene, creating actual DB records
     */
    async applyShotPlan({ sceneId, shots, replaceExisting = false }: any) {
        if (replaceExisting) {
            const existing = await shotRepository.getShotsBySceneId(sceneId);
            for (const sh of existing) {
                await shotRepository.deleteShot(sh.id);
            }
        }

        const created: any[] = [];
        for (let i = 0; i < shots.length; i++) {
            const sh = shots[i];
            const newShot = await shotRepository.createShot({
                sceneId,
                shotNumber: sh.shot_number || (i + 1),
                orderIndex: i,
                title: sh.title || `Shot ${i + 1}`,
                purpose: sh.purpose || '',
                shotType: sh.shot_type || 'medium',
                cameraAngle: sh.camera_angle || 'eye_level',
                focalLength: sh.focal_length || '35mm',
                movement: sh.movement || 'static',
                composition: sh.composition || 'rule_of_thirds',
                lighting: sh.lighting || 'natural',
                duration: parseFloat(sh.duration) || 3.0,
                action: sh.action || '',
                dialogue: sh.dialogue || '',
                visualPrompt: sh.visual_prompt || '',
                negativePrompt: sh.negative_prompt || '',
                productionStatus: 'SHOT_PLAN_READY'
            });
            created.push(newShot);
        }

        // Update scene status to SHOT_PLAN_READY
        await sceneRepository.updateScene(sceneId, { production_status: 'SHOT_PLAN_READY' });

        return created;
    }
}

export default new ShotPlanningService();
