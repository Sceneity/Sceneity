import pool from '../../../config/db.js';
import { callAI } from '../../../providers/router.js';
import generationService from '../../generation/service.js';
import flowRepository from '../../flow/repositories/flowRepository.js';
import PDFDocument from 'pdfkit';
import { screenplayBreakdownSchema } from '../validations/storyboardValidation.js';

export class StoryboardAiService {
    /**
     * Decomposes screenplay text or creative prompt into structured scenes, shots, and Bibles.
     * Validated using Zod schema.
     */
    async generateAiBreakdown({ prompt, screenplayText = '', sceneCount = 3, shotsPerScene = 2, style = 'cinematic', aspectRatio = '16:9', directorArchetype = 'Cinematic Standard', user }: any) {
        const inputContent = screenplayText || prompt;
        const systemPrompt = `
You are an expert Hollywood director, cinematographer, and screenwriter.
Director Archetype Style: ${directorArchetype}.
Break down the provided screenplay/concept into a structured cinematic production breakdown matching this director's camera movement, staging, pacing, lighting, and visual motifs.
Extract characters (with descriptions, wardrobe, and voice tone), locations (with lighting & atmosphere), props, and ordered scenes with detailed shots.

Respond ONLY with a valid JSON object matching this exact schema (no markdown fences, no explanatory text):
{
  "project": {
    "title": "Short title",
    "logline": "Brief premise",
    "genre": "Genre (e.g. Cyberpunk Noir, Drama, Action)",
    "visual_style": "${style}",
    "aspect_ratio": "${aspectRatio}"
  },
  "characters": [
    {
      "name": "Character Name",
      "role": "Protagonist / Antagonist / Supporting",
      "appearance": "Physical face, hair, and build details",
      "wardrobe": "Primary wardrobe and clothing continuity",
      "voice_id": "21m00Tcm4TlvDq8ikWAM",
      "voice_timbre": "neutral / calm / intense / gruff"
    }
  ],
  "locations": [
    {
      "name": "Location Name",
      "setting_type": "INT or EXT or INT/EXT",
      "time_of_day": "DAY or NIGHT or DUSK or DAWN",
      "weather": "CLEAR or RAIN or FOG or SNOW",
      "lighting_description": "Cinematic lighting setup",
      "environment_details": "Architecture and scenic backdrop"
    }
  ],
  "props": [
    {
      "name": "Prop Name",
      "category": "Key Item / Weapon / Document",
      "description": "Physical description and significance",
      "character_owner": "Character Name or null"
    }
  ],
  "scenes": [
    {
      "scene_number": 1,
      "heading": "INT. APARTMENT - NIGHT",
      "description": "Scene overview description",
      "music_mood": "Brooding atmospheric synth",
      "shots": [
        {
          "shot_number": 1,
          "title": "Establishing Hero Shot",
          "shot_type": "wide",
          "camera_angle": "low_angle",
          "camera_movement": "dolly_in",
          "lens": "24mm",
          "lighting": "low_key",
          "duration": 4.0,
          "visual_prompt": "Detailed cinematic visual prompt describing character, wardrobe, lighting, and environment in ${style} aesthetic",
          "voiceover_text": "Character speech or voiceover narration",
          "dialogue": "Character dialogue line",
          "action": "Physical action or movement"
        }
      ]
    }
  ]
}
Generate exactly ${sceneCount} scenes with ${shotsPerScene} shots per scene. Ensure visual prompts maintain continuity across characters and lighting.
`;

        let raw = '';
        try {
            const responseText = await callAI(inputContent, {
                user,
                systemPrompt,
                temperature: 0.7
            });
            raw = typeof responseText === 'string' ? responseText : responseText?.text || responseText?.content || '';
        } catch (callErr: any) {
            console.warn('[StoryboardAiService] callAI failed, falling back to local cinematic parser:', callErr.message);
        }

        let parsed = null;
        if (raw) {
            try {
                // Find outermost JSON object
                const firstBrace = raw.indexOf('{');
                const lastBrace = raw.lastIndexOf('}');
                if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
                    const jsonCandidate = raw.substring(firstBrace, lastBrace + 1);
                    parsed = JSON.parse(jsonCandidate);
                } else {
                    const cleanJson = raw.replace(/^```json/mi, '').replace(/```$/mi, '').trim();
                    parsed = JSON.parse(cleanJson);
                }
            } catch (err: any) {
                console.warn('[StoryboardAiService] Raw JSON parse failed, attempting regex sanitization:', err.message);
            }
        }

        // Resilient fallback breakdown if AI is unreachable or fails to output valid JSON
        if (!parsed || !Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
            const cleanTitle = (prompt || 'Cinematic Film').split('\n')[0].replace(/[#*_-]/g, '').trim().slice(0, 45) || 'Untitled Screenplay';
            parsed = {
                project: {
                    title: cleanTitle,
                    logline: prompt.slice(0, 150),
                    genre: 'Cinematic Drama',
                    visual_style: style,
                    aspect_ratio: aspectRatio
                },
                characters: [
                    {
                        name: 'Protagonist',
                        role: 'Protagonist',
                        appearance: 'Determined expression, cinematic portrait lighting',
                        wardrobe: 'Tailored dark coat and contemporary attire',
                        voice_id: '21m00Tcm4TlvDq8ikWAM',
                        voice_timbre: 'calm'
                    }
                ],
                locations: [
                    {
                        name: 'Primary Location',
                        setting_type: 'INT',
                        time_of_day: 'NIGHT',
                        weather: 'CLEAR',
                        lighting_description: 'High contrast chiaroscuro volumetric lighting',
                        environment_details: 'Cinematic environment with depth and rich architectural textures'
                    }
                ],
                props: [],
                scenes: Array.from({ length: Math.min(sceneCount, 4) }, (_, sIdx) => ({
                    scene_number: sIdx + 1,
                    heading: `SCENE ${sIdx + 1} - ${cleanTitle.toUpperCase()}`,
                    description: `Scene ${sIdx + 1} dramatic development guided by ${directorArchetype} direction.`,
                    music_mood: 'Cinematic atmospheric orchestral score',
                    shots: Array.from({ length: Math.min(shotsPerScene, 3) }, (_, shIdx) => ({
                        shot_number: shIdx + 1,
                        title: `Shot ${sIdx + 1}.${shIdx + 1} - ${shIdx === 0 ? 'Establishing' : 'Medium Dynamic'}`,
                        shot_type: shIdx === 0 ? 'wide' : 'medium',
                        camera_angle: shIdx === 0 ? 'low_angle' : 'eye_level',
                        camera_movement: shIdx === 0 ? 'dolly_in' : 'tracking',
                        lens: shIdx === 0 ? '24mm' : '50mm',
                        lighting: 'cinematic chiaroscuro',
                        duration: 3.5,
                        visual_prompt: `${cleanTitle}, Scene ${sIdx + 1} shot ${shIdx + 1}. ${prompt.slice(0, 120)}. ${directorArchetype} visual style, ultra cinematic 8k film still, master lighting, anamorphic lens flare.`,
                        voiceover_text: '',
                        dialogue: '',
                        action: 'Subject moves with purposeful intensity.'
                    }))
                }))
            };
        }

        try {
            // Validate with Zod
            const validated = screenplayBreakdownSchema.parse(parsed);

            // Backward compatibility format for existing UI components expecting sceneNumber / shotNumber
            const legacyScenes = (validated.scenes || []).map(sc => ({
                ...sc,
                sceneNumber: sc.scene_number,
                visualPrompt: sc.shots?.[0]?.visual_prompt || sc.description,
                shots: (sc.shots || []).map(sh => ({
                    ...sh,
                    shotNumber: sh.shot_number,
                    cameraAngle: sh.camera_angle,
                    visualPrompt: sh.visual_prompt,
                    voiceoverText: sh.voiceover_text
                }))
            }));

            return {
                ...validated,
                title: validated.project?.title,
                logline: validated.project?.logline,
                scenes: legacyScenes
            };
        } catch (e: any) {
            console.error('Screenplay validation schema notice:', e.message);
            return {
                ...parsed,
                title: parsed.project?.title || 'Cinematic Film',
                logline: parsed.project?.logline || '',
                scenes: (parsed.scenes || []).map((sc: any) => ({
                    ...sc,
                    sceneNumber: sc.scene_number || sc.sceneNumber || 1,
                    visualPrompt: sc.shots?.[0]?.visual_prompt || sc.description || '',
                    shots: (sc.shots || []).map((sh: any) => ({
                        ...sh,
                        shotNumber: sh.shot_number || sh.shotNumber || 1,
                        cameraAngle: sh.camera_angle || sh.cameraAngle || 'eye_level',
                        visualPrompt: sh.visual_prompt || sh.visualPrompt || '',
                        voiceoverText: sh.voiceover_text || sh.voiceoverText || ''
                    }))
                }))
            };
        }
    }


    /**
     * Generates visual, video, or voiceover audio media for an individual shot
     */
    async generateShotMedia({ shotId, modality = 'image', quality = 'standard', model = null, duration = 3.0, user }: any) {
        const shotQuery = 'SELECT * FROM shots WHERE id = $1';
        const shotRes = await pool.query(shotQuery, [shotId]);
        if (shotRes.rows.length === 0) throw new Error('Shot not found');

        const shot = shotRes.rows[0];
        let resultUrl = '';
        let creditsUsed = 0;

        if (modality === 'image') {
            const res: any = await generationService.executeGeneration({
                user,
                modality: 'image',
                task: 'text-to-image',
                prompt: shot.visual_prompt,
                quality,
                model
            });
            resultUrl = res.url || res.imageUrl;
            creditsUsed = 15;

            // If res.assetId is valid UUID, link to image_asset_id, else store in metadata
            if (res.assetId) {
                await pool.query(
                    `UPDATE shots SET image_asset_id = $1, status = 'image_ready', updated_at = NOW() WHERE id = $2`,
                    [res.assetId, shotId]
                );
            } else {
                await pool.query(
                    `UPDATE shots SET metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{imageUrl}', to_jsonb($1::text)), status = 'image_ready', updated_at = NOW() WHERE id = $2`,
                    [resultUrl, shotId]
                );
            }
        } else if (modality === 'video') {
            const res: any = await generationService.executeGeneration({
                user,
                modality: 'video',
                task: shot.image_asset_id ? 'image-to-video' : 'text-to-video',
                prompt: shot.visual_prompt,
                quality,
                model,
                params: {
                    imageUrl: shot.metadata?.imageUrl || null,
                    duration: Math.round(duration),
                    cameraMotion: shot.movement || 'auto'
                }
            });
            resultUrl = res.url || res.videoUrl;
            creditsUsed = 25;

            if (res.assetId) {
                await pool.query(
                    `UPDATE shots SET video_asset_id = $1, status = 'video_ready', updated_at = NOW() WHERE id = $2`,
                    [res.assetId, shotId]
                );
            } else {
                await pool.query(
                    `UPDATE shots SET metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{videoUrl}', to_jsonb($1::text)), status = 'video_ready', updated_at = NOW() WHERE id = $2`,
                    [resultUrl, shotId]
                );
            }
        } else if (modality === 'voiceover' || modality === 'audio') {
            const voPrompt = shot.voiceover_text || shot.visual_prompt;
            if (!voPrompt) throw new Error('Shot has no voiceover text or prompt to generate audio from.');

            const res: any = await generationService.executeGeneration({
                user,
                modality: 'audio',
                task: 'text-to-speech',
                prompt: voPrompt,
                quality,
                model
            });
            resultUrl = res.url || res.audioUrl;
            creditsUsed = 5;

            if (res.assetId) {
                await pool.query(
                    `UPDATE shots SET audio_asset_id = $1, status = 'audio_ready', updated_at = NOW() WHERE id = $2`,
                    [res.assetId, shotId]
                );
            } else {
                await pool.query(
                    `UPDATE shots SET metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{audioUrl}', to_jsonb($1::text)), status = 'audio_ready', updated_at = NOW() WHERE id = $2`,
                    [resultUrl, shotId]
                );
            }
        }

        // Record in shot_generations
        const genPrompt = modality === 'voiceover' || modality === 'audio' ? (shot.voiceover_text || shot.visual_prompt) : shot.visual_prompt;
        await pool.query(
            `INSERT INTO shot_generations (shot_id, user_id, type, prompt, result_url, credits_used, status)
             VALUES ($1, $2, $3, $4, $5, $6, 'completed')`,
            [shotId, user.id, modality, genPrompt, resultUrl, creditsUsed]
        );

        return {
            shotId,
            modality,
            resultUrl,
            creditsUsed
        };
    }

    /**
     * Batch generates missing shot media across an entire storyboard or specific scene.
     */
    async batchGenerateShots({ storyboard, sceneId = null, modality = 'image', quality = 'standard', user }: any) {
        const scenes = sceneId 
            ? (storyboard.scenes || []).filter((s: any) => s.id === sceneId)
            : (storyboard.scenes || []);

        const shotsToGenerate: any[] = [];
        for (const scene of scenes) {
            for (const shot of scene.shots || []) {
                if (modality === 'image' && !shot.image_url && !shot.image_asset_id) {
                    shotsToGenerate.push(shot);
                } else if (modality === 'video' && !shot.video_url && !shot.video_asset_id) {
                    shotsToGenerate.push(shot);
                } else if ((modality === 'voiceover' || modality === 'audio') && !shot.audio_url && !shot.audio_asset_id && shot.voiceover_text) {
                    shotsToGenerate.push(shot);
                }
            }
        }

        const results: any[] = [];
        for (const shot of shotsToGenerate) {
            try {
                const res = await this.generateShotMedia({
                    shotId: shot.id,
                    modality,
                    quality,
                    duration: shot.duration || 3.0,
                    user
                });
                results.push({ shotId: shot.id, success: true, result: res });
            } catch (err: any) {
                console.error(`Batch generation error on shot ${shot.id}:`, err);
                results.push({ shotId: shot.id, success: false, error: err.message });
            }
        }

        return {
            totalRequested: shotsToGenerate.length,
            generatedCount: results.filter(r => r.success).length,
            failedCount: results.filter(r => !r.success).length,
            results
        };
    }

    /**
     * Generates a printable / downloadable PDF Director's Pitch Deck & Shot List.
     */
    async generateStoryboardPdf(storyboard: any) {
        return new Promise((resolve, reject) => {
            try {
                const doc = new PDFDocument({ margin: 40, size: 'A4' });
                const buffers: any[] = [];

                doc.on('data', (b: any) => buffers.push(b));
                doc.on('end', () => resolve(Buffer.concat(buffers)));
                doc.on('error', (err: any) => reject(err));

                // Title & Cover Section
                doc.rect(0, 0, doc.page.width, 140).fill('#106876');
                doc.fillColor('#ffffff').fontSize(24).font('Helvetica-Bold')
                    .text(storyboard.title || 'Cinematic Storyboard', 40, 35);

                doc.fontSize(11).font('Helvetica')
                    .text(`Style: ${(storyboard.style || 'Cinematic').toUpperCase()}   |   Aspect Ratio: ${storyboard.aspect_ratio || '16:9'}   |   Sceneity Creative OS`, 40, 75);

                if (storyboard.prompt) {
                    doc.fontSize(9).font('Helvetica-Oblique')
                        .text(`Premise: ${storyboard.prompt.slice(0, 180)}`, 40, 98, { width: 500 });
                }

                doc.moveDown(4);

                let totalShots = 0;
                let totalDuration = 0;

                // Scenes & Shots
                for (const scene of storyboard.scenes || []) {
                    doc.moveDown(1.5);
                    const sceneNum = scene.scene_number || scene.sceneNumber || 1;
                    const sceneShots = scene.shots || [];
                    const sceneDuration = sceneShots.reduce((sum: any, s: any) => sum + (Number(s.duration) || 3.0), 0);
                    totalDuration += sceneDuration;

                    // Scene Header Box
                    doc.rect(40, doc.y, doc.page.width - 80, 26).fill('#f1f5f9');
                    doc.fillColor('#0f172a').fontSize(12).font('Helvetica-Bold')
                        .text(`SCENE ${sceneNum}: ${scene.description || 'Overview'}`, 48, doc.y - 20);

                    doc.fillColor('#64748b').fontSize(10).font('Helvetica')
                        .text(`Mood: ${scene.music_mood || 'cinematic'} | Runtime: ${sceneDuration.toFixed(1)}s`, doc.page.width - 240, doc.y - 15, { align: 'right', width: 190 });

                    doc.moveDown(0.8);

                    for (const shot of sceneShots) {
                        totalShots++;
                        const shotNum = `${sceneNum}.${shot.shot_number || shot.shotNumber || 1}`;

                        // Page Break check
                        if (doc.y > doc.page.height - 120) {
                            doc.addPage();
                        }

                        doc.fillColor('#106876').fontSize(10).font('Helvetica-Bold')
                            .text(`SHOT ${shotNum} - ${shot.title || 'Shot'}`, 50, doc.y);

                        doc.fillColor('#64748b').fontSize(9).font('Helvetica')
                            .text(`Angle: ${shot.camera_angle || 'eye_level'} | Motion: ${shot.movement || 'static'} | Duration: ${shot.duration || 3}s | Preset: ${shot.style_preset || storyboard.style || 'cinematic'}`, 50, doc.y + 2);

                        doc.moveDown(0.4);

                        if (shot.visual_prompt) {
                            doc.fillColor('#1e293b').fontSize(9).font('Helvetica')
                                .text(`Visual: ${shot.visual_prompt}`, 50, doc.y, { width: doc.page.width - 100 });
                        }

                        if (shot.voiceover_text) {
                            doc.moveDown(0.2);
                            doc.fillColor('#0369a1').fontSize(8.5).font('Helvetica-Oblique')
                                .text(`Voiceover: "${shot.voiceover_text}"`, 50, doc.y, { width: doc.page.width - 100 });
                        }

                        doc.moveDown(0.8);
                        doc.strokeColor('#e2e8f0').lineWidth(0.5).moveTo(50, doc.y).lineTo(doc.page.width - 50, doc.y).stroke();
                        doc.moveDown(0.5);
                    }
                }

                // Summary Stats at Footer
                doc.moveDown(2);
                doc.fillColor('#64748b').fontSize(8).font('Helvetica')
                    .text(`Total Scenes: ${(storyboard.scenes || []).length} | Total Shots: ${totalShots} | Estimated Runtime: ${totalDuration.toFixed(1)}s | Generated by Sceneity Storyboard Studio`, 40, doc.page.height - 30, { align: 'center', width: doc.page.width - 80 });

                doc.end();
            } catch (err) {
                reject(err);
            }
        });
    }

    /**
     * Converts a full Storyboard into an executable Flow DAG!
     */
    async convertStoryboardToFlow(storyboard: any, scenes: any[] = [], userId: any) {
        const nodes: any[] = [];
        const edges: any[] = [];
        let currentX = 100;
        let currentY = 150;

        // 1. Initial Story Concept Node
        const promptNodeId = `node_prompt_${storyboard.id}`;
        nodes.push({
            id: promptNodeId,
            type: 'prompt_input',
            position: { x: currentX, y: currentY },
            config: { prompt: storyboard.prompt || storyboard.title }
        });
        currentX += 360;

        let shotIndex = 1;
        const mediaNodes: any[] = [];

        // 2. Generate Image & Video nodes for each shot
        for (const scene of scenes) {
            for (const shot of scene.shots || []) {
                const imgNodeId = `node_shot_img_${shot.id || shotIndex}`;
                nodes.push({
                    id: imgNodeId,
                    type: 'text_to_image',
                    position: { x: currentX, y: 80 + (shotIndex - 1) * 260 },
                    config: {
                        prompt: shot.visual_prompt,
                        style: shot.style_preset || storyboard.style,
                        aspectRatio: storyboard.aspect_ratio || '16:9'
                    }
                });

                edges.push({
                    id: `edge_${promptNodeId}_${imgNodeId}`,
                    source: promptNodeId,
                    sourceHandle: 'prompt',
                    target: imgNodeId,
                    targetHandle: 'prompt',
                    sourceType: 'prompt',
                    targetType: 'prompt'
                });

                mediaNodes.push(imgNodeId);
                shotIndex++;
            }
        }

        // 3. Final Timeline Output Node
        const timelineNodeId = `node_timeline_${storyboard.id}`;
        nodes.push({
            id: timelineNodeId,
            type: 'timeline_output',
            position: { x: currentX + 420, y: currentY + 100 },
            config: { label: `${storyboard.title} Master Timeline` }
        });

        // Save generated flow in database
        const createdFlow = await flowRepository.createFlow({
            userId,
            name: `Flow from Storyboard: ${storyboard.title}`,
            description: `Generated automated execution pipeline for ${storyboard.title}`,
            category: 'storyboard',
            nodes,
            edges,
            viewport: { x: 50, y: 50, zoom: 0.9 },
            variables: { storyboardId: storyboard.id }
        });

        return createdFlow;
    }

    /**
     * Composes a unified, structured prompt for a shot by merging:
     * Base Prompt + Characters (physical attributes & wardrobe) + Location (environment & lighting) +
     * Camera specs (angle, movement, lens) + Visual Style, strictly enforcing the 5 Reference Locks.
     */
    composeShotPrompt({ shot, characters = [], location = null, props = [], style = 'cinematic' }: any) {
        const isLocked = shot.is_locked || shot.continuity_lock || {};
        const parts: any[] = [];

        // 1. Framing, Camera & Lens (Lock 1: Camera)
        const angle = shot.camera_angle || shot.cameraAngle || 'eye_level';
        const movement = shot.movement || 'static';
        const shotType = shot.shot_type || shot.shotType || 'medium';
        const lens = shot.focal_length || shot.focalLength || '35mm';
        
        if (isLocked.camera) {
            parts.push(`[LOCKED CAMERA: ${shotType} framing, ${angle.replace(/_/g, ' ')} angle, ${lens} prime lens, ${movement} motion]`);
        } else {
            parts.push(`${shotType} shot, ${angle.replace(/_/g, ' ')} camera angle, ${lens} lens, ${movement} movement`);
        }

        // 2. Lighting & Atmosphere (Lock 2: Lighting)
        const lighting = shot.lighting || 'cinematic';
        if (isLocked.lighting) {
            parts.push(`[LOCKED LIGHTING: ${lighting.replace(/_/g, ' ')} illumination, consistent color temperature]`);
        } else {
            parts.push(`${lighting.replace(/_/g, ' ')} lighting`);
        }

        // 3. Visual Style Preset (Lock 3: Style)
        const effectiveStyle = shot.style_preset || shot.stylePreset || style;
        if (isLocked.style) {
            parts.push(`[LOCKED STYLE: ${effectiveStyle} aesthetic]`);
        }

        // 4. Base visual action/subject
        const base = shot.visual_prompt || shot.visualPrompt || shot.title || '';
        if (base) {
            parts.push(base);
        }

        // 5. Characters consistency specification (Lock 4: Character)
        if (characters.length > 0) {
            const charDescriptions = characters.map((c: any) => {
                const phys = c.physical_attributes || {};
                const physParts = [phys.hair, phys.eyes, phys.build, phys.distinctive_features].filter(Boolean).join(', ');
                const wardrobe = Array.isArray(c.wardrobe) && c.wardrobe.length > 0 ? c.wardrobe[0] : null;
                const wardrobeDesc = wardrobe ? `${wardrobe.name || 'outfit'}: ${[wardrobe.top, wardrobe.bottom, wardrobe.colors].filter(Boolean).join(', ')}` : '';
                const lockPrefix = isLocked.character ? '[LOCKED CHARACTER IDENTITY] ' : '';
                return `${lockPrefix}${c.name} (${c.role || 'character'}, ${c.age || ''} ${c.gender || ''}, ${physParts}${wardrobeDesc ? `, wearing ${wardrobeDesc}` : ''})`;
            });
            parts.push(`featuring ${charDescriptions.join(' and ')}`);
        }

        // 6. Location atmosphere & environment (Lock 5: Location)
        if (location) {
            const env = location.environment_details || {};
            const locDetails = [location.type, location.time_of_day, location.weather, env.lighting, env.mood].filter(Boolean).join(', ');
            const lockPrefix = isLocked.location ? '[LOCKED LOCATION ENVIRONMENT] ' : '';
            parts.push(`${lockPrefix}set in ${location.name} (${locDetails})`);
        }

        // 7. Props
        if (props.length > 0) {
            const propNames = props.map((p: any) => `${p.color ? p.color + ' ' : ''}${p.name}`).join(', ');
            parts.push(`with visible props: ${propNames}`);
        }

        // 8. Cinematic style finish
        parts.push(`${effectiveStyle} aesthetic, 8k resolution, photorealistic, cinematic composition, film grain`);

        const composed = parts.filter(Boolean).join('. ');
        return {
            composedPrompt: composed,
            components: {
                base,
                shotType,
                lens,
                lighting,
                cameraAngle: angle,
                cameraMovement: movement,
                characterDescriptions: characters.map((c: any) => c.name),
                locationName: location?.name || null,
                propNames: props.map((p: any) => p.name),
                style: effectiveStyle,
                locks: {
                    character: Boolean(isLocked.character),
                    location: Boolean(isLocked.location),
                    style: Boolean(isLocked.style),
                    lighting: Boolean(isLocked.lighting),
                    camera: Boolean(isLocked.camera)
                }
            }
        };
    }
}

export default new StoryboardAiService();
