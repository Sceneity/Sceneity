import { callAI } from '../../../providers/router.js';
import storyboardRepository from '../repositories/storyboardRepository.js';
import sceneRepository from '../repositories/sceneRepository.js';
import shotRepository from '../repositories/shotRepository.js';
import bibleRepository from '../repositories/bibleRepository.js';
import shotPlanningService from './shotPlanningService.js';

export class ScriptAnalysisService {
    cleanAiJsonResponse(raw: any) {
        if (!raw) return '{}';
        let str = typeof raw === 'string' ? raw : (raw.text || raw.content || JSON.stringify(raw));
        str = str.replace(/^```json\s*/im, '').replace(/^```\s*/im, '').replace(/```$/m, '').trim();
        const startIdx = str.indexOf('{');
        const endIdx = str.lastIndexOf('}');
        if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
            return str.substring(startIdx, endIdx + 1);
        }
        return str;
    }

    /**
     * AI Script Analyzer: Parses screenplay into Story Structure, Scenes, Characters, Locations & Props
     */
    async analyzeScreenplay({ scriptText, user, generateShots = true }: any) {
        const systemPrompt = `
You are an expert Hollywood Screenplay Analyst, Script Supervisor, and Line Producer.
Analyze the following screenplay text and break it down into an industry-standard production blueprint.

Return ONLY a valid JSON object matching this exact schema:
{
  "story": {
    "logline": "Punchy 1-2 sentence logline highlighting protagonist, goal, obstacle, stakes",
    "synopsis": "Comprehensive narrative synopsis",
    "genre": "Genre (e.g. Neo-Noir, Sci-Fi, Thriller)",
    "tone": "Tone (e.g. Atmospheric, Gritty, Tense)",
    "acts": [
      { "act": 1, "title": "Act I: Setup", "description": "Story catalyst and introduction" },
      { "act": 2, "title": "Act II: Confrontation", "description": "Rising complications and midpoint" },
      { "act": 3, "title": "Act III: Resolution", "description": "Climax and transformation" }
    ],
    "story_beats": [
      { "beat_number": 1, "name": "Opening Image", "description": "Visual snapshot" },
      { "beat_number": 2, "name": "Inciting Incident", "description": "Disruptive event" },
      { "beat_number": 3, "name": "Midpoint", "description": "Crucial shift" },
      { "beat_number": 4, "name": "Climax", "description": "Highest conflict" }
    ]
  },
  "characters": [
    {
      "name": "CHARACTER NAME",
      "role": "Protagonist / Antagonist / Supporting",
      "description": "Physical appearance, age, distinctive features",
      "personality": "Core motivations and traits",
      "wardrobe": "Default clothing and style",
      "voice_profile": "Tone and cadence of speech"
    }
  ],
  "locations": [
    {
      "name": "Location Name",
      "int_ext": "INT / EXT",
      "time_of_day": "DAY / NIGHT / DUSK",
      "description": "Visual architecture, lighting, color palette, weather atmosphere"
    }
  ],
  "props": [
    {
      "name": "Prop Name",
      "description": "Visual description and significance in scene"
    }
  ],
  "scenes": [
    {
      "scene_number": 1,
      "heading": "INT. / EXT. LOCATION - TIME",
      "int_ext": "INT",
      "location": "Location Name",
      "time_of_day": "NIGHT",
      "description": "Atmospheric visual summary of the setting and action",
      "objective": "What is at stake and what characters want",
      "emotional_beat": "The emotional turning point",
      "characters_present": ["CHARACTER NAME"],
      "action_summary": "Summary of actions occurring",
      "dialogue_summary": "Summary of key dialogues",
      "estimated_duration": 60.0
    }
  ]
}
`;

        let rawResponse;
        try {
            rawResponse = await callAI(scriptText, { systemPrompt, user, temperature: 0.6 });
        } catch (err: any) {
            console.warn('[ScriptAnalysisService] AI call failed, using heuristic script parser:', err.message);
            rawResponse = null;
        }

        let parsed = null;
        if (rawResponse) {
            try {
                parsed = JSON.parse(this.cleanAiJsonResponse(rawResponse));
            } catch (e: any) {
                console.warn('[ScriptAnalysisService] Failed to parse AI JSON:', e.message);
            }
        }

        // Algorithmic fallback parser if AI failed
        if (!parsed || !parsed.scenes || parsed.scenes.length === 0) {
            parsed = this.heuristicScriptParser(scriptText);
        }

        return parsed;
    }

    /**
     * Regex-based heuristic screenplay parser for instantaneous parsing or AI offline fallback
     */
    heuristicScriptParser(text: any) {
        const lines = text.split('\n');
        const scenes: any[] = [];
        const charactersSet = new Set();
        const locationsSet = new Set();
        const propsSet = new Set();

        let currentScene = null;
        let sceneNum = 1;

        const sceneHeadingRegex = /^(INT\.|EXT\.|INT\/EXT\.|I\/E\.)\s+([^-]+)\s*-\s*([^\n]+)/i;
        const charDialogueRegex = /^([A-Z0-9\s]{2,20})$/;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;

            const match = line.match(sceneHeadingRegex);
            if (match) {
                if (currentScene) scenes.push(currentScene);

                const intExt = match[1].replace('.', '').toUpperCase();
                const loc = match[2].trim();
                const time = match[3].trim().toUpperCase();
                locationsSet.add(loc);

                currentScene = {
                    scene_number: sceneNum++,
                    heading: line,
                    int_ext: intExt.includes('INT') ? 'INT' : 'EXT',
                    location: loc,
                    time_of_day: time,
                    description: '',
                    objective: 'Advance narrative through character dialogue and key scene actions.',
                    emotional_beat: 'Curiosity and tension',
                    characters_present: [] as string[],
                    action_summary: '',
                    dialogue_summary: '',
                    estimated_duration: 60.0
                };
            } else if (currentScene) {
                if (line === line.toUpperCase() && line.length < 25 && !line.includes('.')) {
                    charactersSet.add(line);
                    if (!currentScene.characters_present.includes(line)) {
                        currentScene.characters_present.push(line);
                    }
                } else {
                    currentScene.description += (currentScene.description ? ' ' : '') + line;
                }
            }
        }
        if (currentScene) scenes.push(currentScene);

        // If no scene headings found, create a single scene from the text
        if (scenes.length === 0) {
            scenes.push({
                scene_number: 1,
                heading: 'INT. PRODUCTION STAGE - DAY',
                int_ext: 'INT',
                location: 'Main Stage',
                time_of_day: 'DAY',
                description: text.slice(0, 300),
                objective: 'Execute dramatic sequence',
                emotional_beat: 'Engaging setup',
                characters_present: ['Lead Character'],
                action_summary: text.slice(0, 150),
                dialogue_summary: '',
                estimated_duration: 45.0
            });
            charactersSet.add('Lead Character');
            locationsSet.add('Main Stage');
        }

        return {
            story: {
                logline: `A cinematic screenplay sequence featuring ${Array.from(charactersSet).slice(0, 2).join(' and ') || 'characters'} in high stakes tension.`,
                synopsis: text.slice(0, 400),
                genre: 'Cinematic Drama',
                tone: 'Atmospheric',
                acts: [
                    { act: 1, title: 'Act I: Setup', description: 'Characters are introduced in their environment.' },
                    { act: 2, title: 'Act II: Confrontation', description: 'Key conflict escalates.' },
                    { act: 3, title: 'Act III: Resolution', description: 'The scene draws to a conclusive transition.' }
                ],
                story_beats: [
                    { beat_number: 1, name: 'Setup', description: 'Opening establishment' },
                    { beat_number: 2, name: 'Climax', description: 'Dramatic engagement' }
                ]
            },
            characters: Array.from(charactersSet).map(name => ({
                name,
                role: 'Featured Character',
                description: 'Distinctive cinematic character presence.',
                personality: 'Focused and determined.',
                wardrobe: 'Contemporary filmic attire.',
                voice_profile: 'Naturalistic dialogue'
            })),
            locations: Array.from(locationsSet).map(name => ({
                name,
                int_ext: 'INT',
                time_of_day: 'NIGHT',
                description: 'Atmospheric cinematic environment with rich lighting and depth.'
            })),
            props: Array.from(propsSet).map(name => ({
                name,
                description: 'Key story prop.'
            })),
            scenes
        };
    }

    /**
     * Applies the complete parsed script analysis to a storyboard project:
     * Saves Story Structure, creates Scenes, Characters, Locations, Props, and generates Shots.
     */
    async applyScriptAnalysis({ storyboardId, analysis, user, generateShots = true }: any) {
        // 1. Update Storyboard Story structure
        await storyboardRepository.updateStoryboard(storyboardId, {
            logline: analysis.story?.logline || '',
            synopsis: analysis.story?.synopsis || '',
            genre: analysis.story?.genre || 'Drama',
            mood: analysis.story?.tone || 'Cinematic',
            act_structure: { acts: analysis.story?.acts || [] },
            story_beats: analysis.story?.story_beats || [],
            production_status: 'SCRIPT_READY'
        });

        // 2. Populate Characters Bible
        if (analysis.characters && analysis.characters.length > 0) {
            for (const char of analysis.characters) {
                await (bibleRepository as any).createCharacter(storyboardId, {
                    name: char.name,
                    role: char.role || 'Character',
                    description: char.description || '',
                    personality: char.personality || '',
                    wardrobe: char.wardrobe || '',
                    voice_profile: char.voice_profile || ''
                }).catch(() => {});
            }
        }

        // 3. Populate Locations Bible
        if (analysis.locations && analysis.locations.length > 0) {
            for (const loc of analysis.locations) {
                await (bibleRepository as any).createLocation(storyboardId, {
                    name: loc.name,
                    int_ext: loc.int_ext || 'INT',
                    time_of_day: loc.time_of_day || 'NIGHT',
                    description: loc.description || ''
                }).catch(() => {});
            }
        }

        // 4. Populate Props Bible
        if (analysis.props && analysis.props.length > 0) {
            for (const prop of analysis.props) {
                await (bibleRepository as any).createProp(storyboardId, {
                    name: prop.name,
                    description: prop.description || ''
                }).catch(() => {});
            }
        }

        // 5. Populate Scenes and propose/generate Shots
        const createdScenes: any[] = [];
        for (const sc of analysis.scenes || []) {
            const newScene = await sceneRepository.createScene({
                storyboardId,
                sceneNumber: sc.scene_number,
                title: sc.heading || `Scene ${sc.scene_number}`,
                heading: sc.heading || '',
                intExt: sc.int_ext || 'INT',
                timeOfDay: sc.time_of_day || 'NIGHT',
                description: sc.description || sc.action_summary || '',
                objective: sc.objective || '',
                emotionalBeat: sc.emotional_beat || '',
                duration: sc.estimated_duration || 60.0
            });

            // Automatically plan shots if requested
            if (generateShots) {
                try {
                    const proposedShots = await shotPlanningService.planSceneShots({
                        storyboardId,
                        sceneId: newScene.id,
                        user,
                        shotCount: 4
                    });
                    newScene.shots = await shotPlanningService.applyShotPlan({
                        sceneId: newScene.id,
                        shots: proposedShots
                    });
                } catch (shotErr: any) {
                    console.warn(`[ScriptAnalysisService] Shot planning failed for scene ${newScene.id}:`, shotErr.message);
                }
            }

            createdScenes.push(newScene);
        }

        return {
            success: true,
            scenes: createdScenes
        };
    }
}

export default new ScriptAnalysisService();
