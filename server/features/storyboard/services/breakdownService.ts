import { callAI } from '../../../providers/router.js';
import sceneRepository from '../repositories/sceneRepository.js';
import shotRepository from '../repositories/shotRepository.js';
import bibleRepository from '../repositories/bibleRepository.js';

export class BreakdownService {
    cleanAiJsonResponse(raw: any) {
        if (!raw) return '{}';
        let str = typeof raw === 'string' ? raw : (raw.text || raw.content || JSON.stringify(raw));
        str = str.replace(/^```json\s*/im, '').replace(/^```\s*/im, '').replace(/```$/m, '').trim();
        const startIdx = str.indexOf('{');
        const endIdx = str.lastIndexOf('}');
        if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
            return str.substring(startIdx, endIdx + 1);
        }
        const arrStart = str.indexOf('[');
        const arrEnd = str.lastIndexOf(']');
        if (arrStart !== -1 && arrEnd !== -1 && arrEnd > arrStart) {
            return str.substring(arrStart, arrEnd + 1);
        }
        return str;
    }

    async generateStory({ premise, genre = 'Drama', tone = 'Cinematic', targetAudience = 'General', user }: any) {
        const systemPrompt = `You are an expert Hollywood Screenwriter.
Transform this premise into a cinematic story foundation.
Return ONLY valid JSON with this exact structure:
{
  "logline": "1-2 sentence compelling logline",
  "synopsis": "2-3 paragraph story synopsis",
  "genre": "${genre}",
  "tone": "${tone}",
  "themes": ["theme 1", "theme 2"],
  "acts": [
    { "act": 1, "title": "Act I: Setup", "description": "Story setup and inciting incident" },
    { "act": 2, "title": "Act II: Confrontation", "description": "Rising stakes and midpoint" },
    { "act": 3, "title": "Act III: Resolution", "description": "Climax and transformation" }
  ],
  "characters": [
    { "name": "Character Name", "role": "Protagonist", "description": "Traits and motivations" }
  ]
}`;
        const userPrompt = `Premise: "${premise}"\nGenre: ${genre}\nTone: ${tone}`;
        try {
            const raw = await callAI(userPrompt, { systemPrompt, user, temperature: 0.7 });
            return JSON.parse(this.cleanAiJsonResponse(raw));
        } catch (e) {
            return {
                logline: `A gripping ${genre.toLowerCase()} journey: ${premise.slice(0, 100)}.`,
                synopsis: premise,
                genre,
                tone,
                themes: ['Conflict', 'Destiny'],
                acts: [
                    { act: 1, title: 'Act I: Setup', description: 'The normal world disrupted.' },
                    { act: 2, title: 'Act II: Escalation', description: 'Stakes intensify.' },
                    { act: 3, title: 'Act III: Climax', description: 'Decisive confrontation.' }
                ],
                characters: [{ name: 'Alex', role: 'Protagonist', description: 'Resourceful hero.' }]
            };
        }
    }

    async breakdownScript({ scriptText, user }: any) {
        const systemPrompt = `You are an elite Hollywood Production Breakdown Supervisor, Cinematographer, and VFX Supervisor.
Analyze and break down this screenplay/scene text comprehensively.
Extract:
1. Scenes with INT/EXT, location name, time of day, description.
2. Discovered Characters: name, role (Protagonist, Antagonist, Supporting), description.
3. Discovered Locations: name, type, time of day, environment description.
4. Discovered Props: hero items, weapons, devices, accessories.
5. Discovered Vehicles: land, aerial, spacecraft, combat vehicles.
6. Discovered Creatures & VFX moments: creatures, monsters, CG assets, complex simulations (fire, explosion, energy, destruction), stunts.
7. Shots per scene: shot type, camera angle, movement, focal length, lighting, visual prompt, dialogue, action, VFX notes, SFX cues.

Return ONLY a valid JSON object matching:
{
  "discovered_characters": [
    { "name": "Character Name", "role": "Protagonist", "description": "Brief traits and look" }
  ],
  "discovered_locations": [
    { "name": "Location Name", "type": "Interior / Exterior", "time_of_day": "Day / Night", "description": "Setting visual look" }
  ],
  "discovered_props": [
    { "name": "Prop Name", "category": "Weapon / Device / Hero Item", "description": "Visual appearance" }
  ],
  "discovered_vehicles": [
    { "name": "Vehicle Name", "vehicle_type": "land / aerial / spacecraft / naval", "description": "Visual specs" }
  ],
  "discovered_creatures_assets": [
    { "name": "Asset Name", "asset_type": "creature / robot / alien / sim_effect", "description": "Details", "vfx_requirements": "Simulation or CG requirements" }
  ],
  "scenes": [
    {
      "scene_number": 1,
      "title": "Scene Title",
      "description": "Environment & mood summary",
      "time_of_day": "Day / Night / Golden Hour",
      "environment": "INT / EXT",
      "location_name": "Location Name",
      "vfx_notes": "Key visual effects needed",
      "stunt_notes": "Stunt choreography if any",
      "shots": [
        {
          "shot_number": 1,
          "title": "Shot Title",
          "shot_type": "wide / medium / close_up / extreme_close_up",
          "camera_angle": "eye_level / low_angle / high_angle / dutch_angle",
          "movement": "static / dolly_in / pan_left / pan_right / tracking / crane",
          "focal_length": "24mm / 35mm / 50mm / 85mm",
          "lighting": "natural / golden_hour / low_key / neon_noir",
          "duration": 3.0,
          "visual_prompt": "Highly detailed visual description for AI image generation",
          "dialogue": "Character dialogue or voiceover if any",
          "action": "Physical action occurring in frame",
          "sfx_cue": "Key sound or musical cue",
          "is_vfx": false
        }
      ]
    }
  ]
}`;
        try {
            const raw = await callAI(scriptText, { systemPrompt, user, temperature: 0.4 });
            return JSON.parse(this.cleanAiJsonResponse(raw));
        } catch (e) {
            return {
                discovered_characters: [],
                discovered_locations: [],
                discovered_props: [],
                discovered_vehicles: [],
                discovered_creatures_assets: [],
                scenes: [
                    {
                        scene_number: 1,
                        title: 'Scene 1: Establishing',
                        description: scriptText.slice(0, 120),
                        time_of_day: 'Day',
                        environment: 'INT',
                        shots: [
                            {
                                shot_number: 1,
                                title: 'Opening Establishing Shot',
                                shot_type: 'wide',
                                camera_angle: 'eye_level',
                                movement: 'static',
                                focal_length: '24mm',
                                lighting: 'natural',
                                duration: 4.0,
                                visual_prompt: scriptText,
                                dialogue: '',
                                action: 'Scene opens.'
                            }
                        ]
                    }
                ]
            };
        }
    }

    async applyBreakdownToStoryboard(storyboardId: any, scriptText: any, user: any) {
        const breakdown = await this.breakdownScript({ scriptText, user });
        const createdScenes: any[] = [];

        // 1. Populate Discovered Characters into Character Bible
        if (Array.isArray(breakdown.discovered_characters)) {
            const existingChars = await bibleRepository.listCharacters(storyboardId).catch(() => []);
            const existingNames = new Set(existingChars.map(c => c.name.toLowerCase()));

            for (const ch of breakdown.discovered_characters) {
                if (ch.name && !existingNames.has(ch.name.toLowerCase())) {
                    await bibleRepository.createCharacter({
                        storyboardId,
                        name: ch.name,
                        role: ch.role || 'Supporting',
                        faceDescription: ch.description || '',
                        primaryClothing: '',
                        personality: ch.description || ''
                    }).catch(() => {});
                    existingNames.add(ch.name.toLowerCase());
                }
            }
        }

        // 2. Populate Discovered Locations into Location Bible
        if (Array.isArray(breakdown.discovered_locations)) {
            const existingLocs = await bibleRepository.listLocations(storyboardId).catch(() => []);
            const existingLocNames = new Set(existingLocs.map(l => l.name.toLowerCase()));

            for (const loc of breakdown.discovered_locations) {
                if (loc.name && !existingLocNames.has(loc.name.toLowerCase())) {
                    await bibleRepository.createLocation({
                        storyboardId,
                        name: loc.name,
                        type: loc.type || 'Interior',
                        timeOfDay: loc.time_of_day || 'Day',
                        description: loc.description || ''
                    }).catch(() => {});
                    existingLocNames.add(loc.name.toLowerCase());
                }
            }
        }

        // 3. Populate Discovered Props into Prop Bible
        if (Array.isArray(breakdown.discovered_props)) {
            const existingProps = await bibleRepository.listProps(storyboardId).catch(() => []);
            const existingPropNames = new Set(existingProps.map(p => p.name.toLowerCase()));

            for (const pr of breakdown.discovered_props) {
                if (pr.name && !existingPropNames.has(pr.name.toLowerCase())) {
                    await bibleRepository.createProp({
                        storyboardId,
                        name: pr.name,
                        category: pr.category || 'Hero Item',
                        description: pr.description || '',
                        isHero: true
                    }).catch(() => {});
                    existingPropNames.add(pr.name.toLowerCase());
                }
            }
        }

        // 4. Populate Discovered Vehicles into Vehicle Bible
        if (Array.isArray(breakdown.discovered_vehicles)) {
            const existingVehicles = await bibleRepository.listVehicles(storyboardId).catch(() => []);
            const existingVehNames = new Set(existingVehicles.map(v => v.name.toLowerCase()));

            for (const veh of breakdown.discovered_vehicles) {
                if (veh.name && !existingVehNames.has(veh.name.toLowerCase())) {
                    await bibleRepository.createVehicle({
                        storyboardId,
                        name: veh.name,
                        vehicleType: veh.vehicle_type || 'land',
                        description: veh.description || ''
                    }).catch(() => {});
                    existingVehNames.add(veh.name.toLowerCase());
                }
            }
        }

        // 5. Populate Discovered Creatures & VFX Assets into Creature Bible
        if (Array.isArray(breakdown.discovered_creatures_assets)) {
            const existingCreatures = await bibleRepository.listCreaturesAssets(storyboardId).catch(() => []);
            const existingCreatureNames = new Set(existingCreatures.map(c => c.name.toLowerCase()));

            for (const cr of breakdown.discovered_creatures_assets) {
                if (cr.name && !existingCreatureNames.has(cr.name.toLowerCase())) {
                    await bibleRepository.createCreatureAsset({
                        storyboardId,
                        name: cr.name,
                        assetType: cr.asset_type || 'creature',
                        description: cr.description || '',
                        vfxRequirements: cr.vfx_requirements || ''
                    }).catch(() => {});
                    existingCreatureNames.add(cr.name.toLowerCase());
                }
            }
        }

        // 6. Create Scenes and Shots
        for (const scData of breakdown.scenes || []) {
            const scene = await sceneRepository.createScene({
                storyboardId,
                sceneNumber: scData.scene_number || 1,
                description: scData.description || scData.title,
                timeOfDay: (scData.time_of_day || 'day').toLowerCase(),
                environment: (scData.environment || 'interior').toLowerCase()
            });

            const createdShots: any[] = [];
            for (let i = 0; i < (scData.shots || []).length; i++) {
                const shData = scData.shots[i];
                const shot = await shotRepository.createShot({
                    sceneId: scene.id,
                    shotNumber: shData.shot_number || (i + 1),
                    orderIndex: i,
                    title: shData.title || `Shot ${i + 1}`,
                    shotType: shData.shot_type || 'medium',
                    cameraAngle: shData.camera_angle || 'eye_level',
                    movement: shData.movement || 'static',
                    focalLength: shData.focal_length || '35mm',
                    lighting: shData.lighting || 'natural',
                    duration: shData.duration || 3.0,
                    visualPrompt: shData.visual_prompt || '',
                    dialogue: shData.dialogue || '',
                    action: shData.action || ''
                });
                createdShots.push(shot);
            }
            scene.shots = createdShots;
            createdScenes.push(scene);
        }

        return {
            scenes: createdScenes,
            breakdownMetadata: {
                characters: breakdown.discovered_characters || [],
                locations: breakdown.discovered_locations || [],
                props: breakdown.discovered_props || [],
                vehicles: breakdown.discovered_vehicles || [],
                creatures_assets: breakdown.discovered_creatures_assets || []
            }
        };
    }
}

export default new BreakdownService();
