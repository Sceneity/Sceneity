import pool from '../../../config/db.js';
import { callAI } from '../../../providers/router.js';
import storyboardRepository from '../repositories/storyboardRepository.js';

export class StoryboardStoryScriptService {
    /**
     * Helper to clean JSON string from AI code blocks or wrapping markdown.
     */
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

    /**
     * Phase 1: Generate full Story structure from premise/idea
     */
    async generateStory({ premise, genre = 'Drama', tone = 'Cinematic', targetAudience = 'General', user }: any) {
        const systemPrompt = `
You are an award-winning Hollywood Screenwriter and Narrative Designer.
Transform the provided premise/idea into a rich, structured story foundation for cinematic production.

Respond ONLY with a valid JSON object matching this exact schema:
{
  "logline": "1-2 sentence compelling logline with protagonist, inciting incident, goal, and stakes",
  "synopsis": "Comprehensive 2-3 paragraph story synopsis covering setup, escalation, climax, and resolution",
  "genre": "${genre}",
  "tone": "${tone}",
  "target_audience": "${targetAudience}",
  "themes": ["theme 1", "theme 2", "theme 3"],
  "characters_suggested": [
    {
      "name": "Character Name",
      "role": "Protagonist / Antagonist / Mentor / Ally",
      "description": "Physical appearance and distinctive traits",
      "personality": "Core motivations, fatal flaw, and internal conflict"
    }
  ],
  "act_structure": {
    "acts": [
      {
        "act": 1,
        "title": "Act I: Setup & Inciting Incident",
        "description": "Establish normal world, inciting event, and refusal/acceptance of call"
      },
      {
        "act": 2,
        "title": "Act II: Confrontation & Midpoint",
        "description": "Rising action, obstacles, allies/enemies, midpoint shift, and all is lost moment"
      },
      {
        "act": 3,
        "title": "Act III: Resolution & Climax",
        "description": "Final confrontation, climax, transformation, and new equilibrium"
      }
    ]
  },
  "outline": "Scene-by-scene high level narrative beats formatted in clear numbered points."
}
`;

        const userPrompt = `Premise: "${premise}"\nGenre: ${genre}\nTone: ${tone}\nTarget Audience: ${targetAudience}`;
        const responseText = await callAI(userPrompt, {
            user,
            systemPrompt,
            temperature: 0.7
        });

        const cleanJson = this.cleanAiJsonResponse(responseText);
        try {
            return JSON.parse(cleanJson);
        } catch (e) {
            // Fallback object if parsing fails
            return {
                logline: `A gripping ${genre.toLowerCase()} journey sparked by ${premise.slice(0, 80)}.`,
                synopsis: `${premise}\n\nAs tensions rise, the characters must confront unprecedented stakes before time runs out.`,
                genre,
                tone,
                target_audience: targetAudience,
                themes: ['Identity', 'Ambition', 'Redemption'],
                characters_suggested: [
                    { name: 'Alex', role: 'Protagonist', description: 'Determined and resourceful', personality: 'Haunted by the past' }
                ],
                act_structure: {
                    acts: [
                        { act: 1, title: 'Act I: Setup', description: 'The journey begins.' },
                        { act: 2, title: 'Act II: Escalation', description: 'Stakes multiply.' },
                        { act: 3, title: 'Act III: Climax', description: 'Final confrontation.' }
                    ]
                },
                outline: `1. Opening Hook: Ordinary world disrupted.\n2. Turning Point: Inciting conflict begins.\n3. Escalation: Obstacles and mid-story revelations.\n4. Climax: Decisive moment.\n5. Resolution: Aftermath.`
            };
        }
    }

    /**
     * Phase 1: Expand story with deeper lore, secondary characters, and act breakdowns
     */
    async expandStory({ story, focusArea = 'all', user }: any) {
        const systemPrompt = `
You are an expert Hollywood Script Doctor and Story Editor.
Expand the provided story details, deepening the narrative complexity, emotional depth, and cinematic imagery.

Respond ONLY with a valid JSON object matching this schema:
{
  "logline": "Refined and punchier logline",
  "synopsis": "Expanded synopsis with richer subplots and character arcs",
  "themes": ["theme 1", "theme 2", "theme 3", "theme 4"],
  "characters_suggested": [
    {
      "name": "Character Name",
      "role": "Role",
      "description": "Visual and physical traits",
      "personality": "Detailed internal conflict and voice"
    }
  ],
  "act_structure": {
    "acts": [
      { "act": 1, "title": "Act I", "description": "Detailed setup and turning points" },
      { "act": 2, "title": "Act II-A", "description": "Fun and games / rising stakes" },
      { "act": 3, "title": "Act II-B", "description": "Dark night of the soul and turnaround" },
      { "act": 4, "title": "Act III", "description": "High stakes climax and resolution" }
    ]
  },
  "outline": "Expanded numbered beat sheet."
}
`;
        const prompt = `Current Story:\nLogline: ${story.logline || ''}\nSynopsis: ${story.synopsis || ''}\nPremise: ${story.premise || ''}\nFocus area to expand: ${focusArea}`;
        const responseText = await callAI(prompt, { user, systemPrompt, temperature: 0.7 });
        const clean = this.cleanAiJsonResponse(responseText);
        try {
            return JSON.parse(clean);
        } catch (e) {
            return { ...story, outline: `${story.outline || ''}\n\n[Expanded Beats]: Deepened character dynamics and heightened stakes.` };
        }
    }

    /**
     * Phase 1: Rewrite story with stylistic instruction or genre twist
     */
    async rewriteStory({ story, instruction, tone = 'Cinematic', user }: any) {
        const systemPrompt = `
You are a Hollywood script development executive.
Rewrite and calibrate the story according to the director's instructions.
Apply tone: ${tone}.
Instruction: "${instruction}"

Respond ONLY with a valid JSON object matching the standard story schema:
{
  "logline": "Updated logline",
  "synopsis": "Updated synopsis reflecting instructions",
  "genre": "${story.genre || 'Cinematic'}",
  "tone": "${tone}",
  "themes": ["Theme 1", "Theme 2"],
  "outline": "Updated scene outline"
}
`;
        const prompt = `Story:\nLogline: ${story.logline}\nSynopsis: ${story.synopsis}\nOutline: ${story.outline}`;
        const responseText = await callAI(prompt, { user, systemPrompt, temperature: 0.75 });
        const clean = this.cleanAiJsonResponse(responseText);
        try {
            return JSON.parse(clean);
        } catch (e) {
            return { ...story, tone, synopsis: `${story.synopsis}\n\n(Director Note Applied: ${instruction})` };
        }
    }

    /**
     * Phase 1: Generate scene-by-scene screenplay outline from story
     */
    async generateOutline({ story, beatCount = 6, user }: any) {
        const systemPrompt = `
You are a professional Screenplay Outliner.
Turn the provided story into a clean, numbered beat-by-beat scene outline of exactly ${beatCount} key cinematic scenes.

Respond ONLY with a valid JSON object matching this schema:
{
  "beats": [
    {
      "scene_number": 1,
      "heading": "INT. / EXT. LOCATION - TIME",
      "summary": "What happens dramatically in this scene",
      "dramatic_question": "What tension drives the scene?",
      "characters_present": ["Character 1", "Character 2"]
    }
  ],
  "full_outline_text": "Complete formatted beat sheet text"
}
`;
        const prompt = `Logline: ${story.logline || ''}\nSynopsis: ${story.synopsis || ''}\nActs: ${JSON.stringify(story.act_structure || {})}`;
        const responseText = await callAI(prompt, { user, systemPrompt, temperature: 0.65 });
        const clean = this.cleanAiJsonResponse(responseText);
        try {
            return JSON.parse(clean);
        } catch (e) {
            return {
                beats: [
                    { scene_number: 1, heading: 'INT. CONTROL ROOM - NIGHT', summary: 'Inciting incident breaks routine.', dramatic_question: 'Can the breach be contained?', characters_present: ['Lead'] },
                    { scene_number: 2, heading: 'EXT. CITY STREETS - RAIN', summary: 'Pursuit and discovery of the stakes.', dramatic_question: 'Who is following them?', characters_present: ['Lead', 'Ally'] }
                ],
                full_outline_text: '1. INT. CONTROL ROOM - NIGHT\nInciting incident breaks routine.\n\n2. EXT. CITY STREETS - RAIN\nPursuit and discovery of the stakes.'
            };
        }
    }

    /**
     * Phase 1: Generate industry-standard screenplay blocks from story/outline
     * Block types: 'scene_heading', 'action', 'character', 'dialogue', 'parenthetical', 'transition'
     */
    async generateScriptFromStory({ story, outline = '', sceneCount = 3, user }: any) {
        const systemPrompt = `
You are a master Hollywood Screenwriter formatting screenplays in the industry standard format.
Convert the story and outline into screenplay blocks.
Every block must have:
- block_type: one of ["scene_heading", "action", "character", "dialogue", "parenthetical", "transition"]
- content: the formatted text

Rules:
1. "scene_heading" MUST start with INT. or EXT. or INT./EXT. followed by LOCATION - TIME (e.g. "INT. WAREHOUSE - NIGHT")
2. "action" contains cinematic scene descriptions, character movements, and atmosphere. Keep active present tense.
3. "character" contains uppercase character name (e.g. "MARCUS")
4. "dialogue" contains spoken speech directly following character or parenthetical.
5. "parenthetical" contains brief delivery notes (e.g. "(whispering)")
6. "transition" contains cuts (e.g. "CUT TO:", "SMASH CUT TO:")

Respond ONLY with a valid JSON array of block objects:
[
  { "block_type": "scene_heading", "content": "INT. SAFE HOUSE - NIGHT" },
  { "block_type": "action", "content": "Rain drums heavily against the skylight. MARCUS (30s) checks the chamber of his sidearm." },
  { "block_type": "character", "content": "MARCUS" },
  { "block_type": "parenthetical", "content": "(without looking up)" },
  { "block_type": "dialogue", "content": "You were supposed to be in Geneva an hour ago." },
  { "block_type": "character", "content": "ELENA" },
  { "block_type": "dialogue", "content": "Geneva was burned." },
  { "block_type": "transition", "content": "CUT TO:" }
]
Generate approx ${sceneCount} full dramatic scenes.
`;
        const prompt = `Story Logline: ${story.logline || ''}\nSynopsis: ${story.synopsis || ''}\nOutline / Beats: ${outline || story.outline || ''}`;
        const responseText = await callAI(prompt, { user, systemPrompt, temperature: 0.7 });
        const clean = this.cleanAiJsonResponse(responseText);
        try {
            const parsed = JSON.parse(clean);
            if (Array.isArray(parsed)) return parsed;
            if (parsed.blocks && Array.isArray(parsed.blocks)) return parsed.blocks;
            return [];
        } catch (e) {
            // Fallback screenplay blocks
            return [
                { block_type: 'scene_heading', content: 'INT. SECURE ARCHIVE - NIGHT' },
                { block_type: 'action', content: 'Dim fluorescent light flickers over rows of steel servers. Shadows stretch across the polished concrete floor.' },
                { block_type: 'character', content: 'PROTAGONIST' },
                { block_type: 'dialogue', content: 'The cipher is active. We have less than three minutes.' },
                { block_type: 'action', content: 'A heavy metal door creaks open in the corridor outside.' },
                { block_type: 'transition', content: 'CUT TO:' }
            ];
        }
    }

    /**
     * Phase 1: Rewrite screenplay blocks for punchier dialogue, sensory action, or pacing
     */
    async rewriteScriptBlocks({ blocks, instruction = 'Punch up dialogue and sensory details', user }: any) {
        const systemPrompt = `
You are a senior Hollywood Screenplay Polisher.
Rewrite the provided screenplay blocks based on this instruction: "${instruction}".
Maintain the exact block structure (scene_heading, action, character, dialogue, parenthetical, transition).

Respond ONLY with a valid JSON array of blocks:
[
  { "block_type": "scene_heading", "content": "..." },
  { "block_type": "action", "content": "..." },
  { "block_type": "character", "content": "..." },
  { "block_type": "dialogue", "content": "..." }
]
`;
        const prompt = `Original Blocks:\n${JSON.stringify(blocks, null, 2)}`;
        const responseText = await callAI(prompt, { user, systemPrompt, temperature: 0.65 });
        const clean = this.cleanAiJsonResponse(responseText);
        try {
            const parsed = JSON.parse(clean);
            return Array.isArray(parsed) ? parsed : (parsed.blocks || blocks);
        } catch (e) {
            return blocks;
        }
    }

    /**
     * Phase 1: Parse Script Blocks directly into Database Scenes & Shots
     * Transforms screenplay blocks into persistent scenes and shots in PostgreSQL.
     */
    async parseScriptToScenes({ storyboardId, blocks, userId }: any) {
        if (!blocks || blocks.length === 0) {
            blocks = await storyboardRepository.getScriptBlocks(storyboardId);
        }
        if (!blocks || blocks.length === 0) {
            throw new Error('No script blocks found to convert into scenes');
        }

        // Group blocks by scene_heading
        const scenesData: any[] = [];
        let currentScene = null;
        let shotNumber = 1;

        for (const block of blocks) {
            const bType = block.block_type || block.blockType || block.type;
            const content = (block.content || '').trim();

            if (bType === 'scene_heading') {
                if (currentScene) {
                    scenesData.push(currentScene);
                }
                const sceneNumber = scenesData.length + 1;
                // Parse heading: e.g. "INT. APARTMENT - NIGHT"
                let locationName = content;
                let environmentType = 'INT';
                let timeOfDay = 'Day';

                if (content.toUpperCase().startsWith('EXT.')) {
                    environmentType = 'EXT';
                    locationName = content.substring(4).trim();
                } else if (content.toUpperCase().startsWith('INT.')) {
                    environmentType = 'INT';
                    locationName = content.substring(4).trim();
                }

                if (locationName.includes('-')) {
                    const parts = locationName.split('-');
                    timeOfDay = parts[parts.length - 1].trim();
                    locationName = parts.slice(0, -1).join('-').trim();
                }

                currentScene = {
                    sceneNumber,
                    title: content,
                    description: '',
                    environmentType,
                    timeOfDay,
                    shots: [] as any[]
                } as Record<string, any>;
                shotNumber = 1;
            } else if (currentScene) {
                if (bType === 'action') {
                    currentScene.description = currentScene.description
                        ? `${currentScene.description}\n${content}`
                        : content;

                    currentScene.shots.push({
                        shotNumber: shotNumber++,
                        title: `Shot ${shotNumber - 1}`,
                        shotType: 'wide',
                        cameraAngle: 'eye_level',
                        movement: 'static',
                        duration: 4.0,
                        visualPrompt: `${content}, cinematic lighting, 8k, photorealistic`,
                        action: content,
                        dialogue: ''
                    });
                } else if (bType === 'character') {
                    // Stash current character name for next dialogue block
                    currentScene._lastCharacter = content;
                } else if (bType === 'dialogue') {
                    const charName = currentScene._lastCharacter || 'Character';
                    currentScene.shots.push({
                        shotNumber: shotNumber++,
                        title: `Shot ${shotNumber - 1}: ${charName}`,
                        shotType: 'medium_close_up',
                        cameraAngle: 'eye_level',
                        movement: 'slow_push',
                        duration: 3.5,
                        visualPrompt: `Close-up of ${charName} speaking intensely in cinematic lighting, 8k`,
                        action: `${charName} speaks: "${content}"`,
                        dialogue: `${charName}: "${content}"`
                    });
                    currentScene._lastCharacter = null;
                }
            }
        }

        if (currentScene) {
            scenesData.push(currentScene);
        }

        if (scenesData.length === 0) {
            throw new Error('No scene headings (INT. / EXT.) found in script blocks to parse');
        }

        // Save into PostgreSQL
        const createdScenes: any[] = [];
        for (const sc of scenesData) {
            const sceneRecord = await storyboardRepository.createScene({
                storyboardId,
                sceneNumber: sc.sceneNumber,
                title: sc.title,
                description: sc.description,
                timeOfDay: sc.timeOfDay,
                environmentType: sc.environmentType
            });

            const createdShots: any[] = [];
            for (let i = 0; i < sc.shots.length; i++) {
                const sh = sc.shots[i];
                const shotRecord = await storyboardRepository.createShot({
                    sceneId: sceneRecord.id,
                    shotNumber: sh.shotNumber,
                    title: sh.title,
                    orderIndex: i,
                    shotType: sh.shotType,
                    cameraAngle: sh.cameraAngle,
                    movement: sh.movement,
                    duration: sh.duration,
                    visualPrompt: sh.visualPrompt,
                    action: sh.action,
                    dialogue: sh.dialogue,
                    lighting: 'natural'
                });
                createdShots.push(shotRecord);
            }
            sceneRecord.shots = createdShots;
            createdScenes.push(sceneRecord);
        }

        return {
            storyboardId,
            scenesCount: createdScenes.length,
            scenes: createdScenes
        };
    }
}

export default new StoryboardStoryScriptService();
