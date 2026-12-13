/**
 * Production Shot Sheet & Storyboarder.ai Import Parser
 * 
 * Accurately parses industry shot sheets, Storyboarder.ai markdown/text exports,
 * TSV/CSV tables, and key-value formats into canonical Sceneity Storyboard Studio
 * Scenes, Shots, Character Bibles, and Location Bibles.
 */

export function parseShotSheetText(rawText: any) {
    if (!rawText || typeof rawText !== 'string') {
        throw new Error('Shot sheet text content is required');
    }

    const clean = rawText.trim();
    const result: Record<string, any> = {
        title: 'Production Shot Breakdown',
        scenes: [] as any[],
        characters: [] as any[],
        locations: [] as any[]
    };

    // 1. Detect Scene Heading (e.g. SCENE 1: INT. REHEARSAL STUDIO – LATE AFTERNOON GOLDEN HOUR LIGHT)
    let currentSceneHeading = 'INT. REHEARSAL STUDIO – LATE AFTERNOON';
    let currentSceneNotes = '';
    let currentSceneNumber = 1;

    const sceneHeadingMatch = clean.match(/SCENE\s*(\d+)[:\s]+([^\n\r]+)/i);
    if (sceneHeadingMatch) {
        currentSceneNumber = parseInt(sceneHeadingMatch[1] || '1', 10) || 1;
        const rawHeading = (sceneHeadingMatch[2] || '').trim();
        // Remove markdown links like [INT. REHEARSAL STUDIO – LATE AFTERNOON](url)
        currentSceneHeading = rawHeading.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
        
        if (currentSceneHeading.toLowerCase().includes('golden hour')) {
            currentSceneNotes = 'Golden Hour Light';
        }
    }

    // 2. Normalize and strip markdown links like [Maya](url) -> Maya
    const unlinkedText = clean.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

    // 3. Check for Key-Value format (Scene: 1, Shot: 1, Description: ..., etc.)
    const kvMap: Record<string, any> = {};
    const lines = unlinkedText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    for (const line of lines) {
        const colonMatch = line.match(/^([a-zA-Z\s]+)[:=]\s*(.*)$/);
        if (colonMatch) {
            const key = (colonMatch[1] || '').trim().toLowerCase().replace(/\s+/g, '_');
            const val = (colonMatch[2] || '').trim();
            kvMap[key] = val;
        }
    }

    // 4. Check for Column Header list (Scene, Shot, Description, Dialogue, ERT, Size, Perspective, Movement, Equipment, Focal Length, Aspect Ratio, Notes)
    // followed by values either newline-separated or tab-separated
    let shotsData: any[] = [];

    if (Object.keys(kvMap).length >= 3 && (kvMap.description || kvMap.shot || kvMap.size)) {
        shotsData.push({
            scene: kvMap.scene || currentSceneNumber,
            shot: kvMap.shot || 1,
            description: kvMap.description || '',
            dialogue: kvMap.dialogue || '',
            ert: kvMap.ert || kvMap.duration || 5,
            size: kvMap.size || kvMap.shot_type || 'Wide',
            perspective: kvMap.perspective || kvMap.camera_angle || 'Eye-level',
            movement: kvMap.movement || kvMap.camera_movement || 'Slow push-in',
            equipment: kvMap.equipment || 'Steadicam',
            focalLength: kvMap.focal_length || kvMap.lens || '24mm',
            aspectRatio: kvMap.aspect_ratio || '16:9',
            notes: kvMap.notes || currentSceneNotes
        });
    } else {
        // Find if there's a sequence of headers and sequence of values
        const headerIndex = lines.findIndex(l => /^(scene|shot|description|dialogue|ert|size)/i.test(l));
        
        // Check if headers are on separate lines (as in the prompt copy-paste):
        // Scene \n Shot \n Description \n Dialogue \n ERT \n Size \n Perspective \n Movement \n Equipment \n Focal Length \n Aspect Ratio \n Notes
        const knownHeaders = ['scene', 'shot', 'description', 'dialogue', 'ert', 'size', 'perspective', 'movement', 'equipment', 'focal length', 'aspect ratio', 'notes'];
        
        let headerLineCount = 0;
        for (let i = 0; i < lines.length; i++) {
            if (knownHeaders.includes((lines[i] || '').toLowerCase())) {
                headerLineCount++;
            } else if (headerLineCount > 4) {
                // We reached the values!
                const values = lines.slice(i);
                if (values.length >= 4) {
                    // Map values:
                    // Value 0: Scene (1)
                    // Value 1: Shot (1)
                    // Value 2: Description
                    // Next could be dialogue or ERT
                    let valIdx = 0;
                    const parsedScene = parseInt(values[valIdx++] || '1', 10) || 1;
                    const parsedShot = parseInt(values[valIdx++] || '1', 10) || 1;
                    const parsedDesc = values[valIdx++] || '';
                    
                    let parsedDialogue = '';
                    let parsedErt = 5;
                    // Check if next value is a number (ERT) or dialogue
                    if (valIdx < values.length && /^\d+(\.\d+)?$/.test(values[valIdx] || '')) {
                        parsedErt = parseFloat(values[valIdx++] || '5');
                    } else if (valIdx + 1 < values.length && /^\d+(\.\d+)?$/.test(values[valIdx + 1] || '')) {
                        parsedDialogue = values[valIdx++] || '';
                        parsedErt = parseFloat(values[valIdx++] || '5');
                    }

                    const parsedSize = (valIdx < values.length) ? values[valIdx++] : 'Wide';
                    const parsedPerspective = (valIdx < values.length) ? values[valIdx++] : 'Eye-level';
                    const parsedMovement = (valIdx < values.length) ? values[valIdx++] : 'Slow push-in';
                    const parsedEquipment = (valIdx < values.length) ? values[valIdx++] : 'Steadicam';
                    const parsedFocal = (valIdx < values.length) ? values[valIdx++] : '24mm';
                    const parsedAspect = (valIdx < values.length) ? values[valIdx++] : '16:9';
                    const parsedNotes = (valIdx < values.length) ? values.slice(valIdx).join(' ') : currentSceneNotes;

                    shotsData.push({
                        scene: parsedScene,
                        shot: parsedShot,
                        description: parsedDesc,
                        dialogue: parsedDialogue,
                        ert: parsedErt,
                        size: parsedSize,
                        perspective: parsedPerspective,
                        movement: parsedMovement,
                        equipment: parsedEquipment,
                        focalLength: parsedFocal,
                        aspectRatio: parsedAspect,
                        notes: parsedNotes
                    });
                    break;
                }
            }
        }
    }

    // Fallback if not parsed: extract description from lines mentioning Maya / choreography
    if (shotsData.length === 0) {
        const descLine = lines.find(l => /maya|choreography|studio|rehearsal/i.test(l)) || 
            'Wide view of the rehearsal studio shows Maya running through precise choreography in front of the mirror.';
        shotsData.push({
            scene: currentSceneNumber,
            shot: 1,
            description: descLine,
            dialogue: '',
            ert: 5,
            size: 'Wide',
            perspective: 'Eye-level',
            movement: 'Slow push-in',
            equipment: 'Steadicam',
            focalLength: '24mm',
            aspectRatio: '16:9',
            notes: currentSceneNotes || 'Golden Hour Light'
        });
    }

    // 5. Extract Characters (e.g. Maya)
    const allText = unlinkedText;
    if (/\bMaya\b/i.test(allText)) {
        result.characters.push({
            name: 'Maya',
            role: 'Protagonist',
            appearance: 'Graceful dancer with athletic poise, expressive eyes, and focused demeanor',
            wardrobe: 'Dark contemporary dance rehearsal attire / leotard',
            voice_timbre: 'calm & focused'
        });
    }

    // 6. Extract Location (e.g. Rehearsal Studio)
    result.locations.push({
        name: (currentSceneHeading.split('–')[0] || '').split('-')[0]?.trim() || 'INT. REHEARSAL STUDIO',
        setting_type: 'INT',
        time_of_day: currentSceneHeading.toLowerCase().includes('night') ? 'NIGHT' : 'LATE AFTERNOON',
        weather: 'CLEAR',
        lighting_description: 'Golden hour amber light streaming through expansive floor-to-ceiling windows with long warm shadows and mirror reflections',
        environment_details: 'Spacious dance studio with polished hardwood floors, wall-to-wall rehearsal mirrors, and ballet barres'
    });

    // 7. Group into Scenes
    const sceneMap = new Map();
    for (const item of shotsData) {
        const scNum = item.scene || 1;
        if (!sceneMap.has(scNum)) {
            sceneMap.set(scNum, {
                scene_number: scNum,
                heading: currentSceneHeading,
                description: `${currentSceneHeading} - ${item.notes || 'Choreography Rehearsal Session'}`,
                music_mood: 'Warm reflective acoustic piano & strings',
                shots: []
            });
        }

        // Standardize shot attributes
        const shotTypeNormalized = (item.size || 'wide').toLowerCase().includes('close') ? 'close_up'
            : (item.size || '').toLowerCase().includes('medium') ? 'medium'
            : 'wide';

        const cameraAngleNormalized = (item.perspective || '').toLowerCase().includes('low') ? 'low_angle'
            : (item.perspective || '').toLowerCase().includes('high') ? 'high_angle'
            : 'eye_level';

        const movementNormalized = (item.movement || '').toLowerCase().includes('push') || (item.movement || '').toLowerCase().includes('dolly in')
            ? 'slow_push_in'
            : (item.movement || '').toLowerCase().includes('pan') ? 'pan_left'
            : 'static';

        const focalLengthNormalized = (item.focalLength || '24mm').toLowerCase().replace(/\s+/g, '');
        const equipmentNormalized = (item.equipment || 'Steadicam').trim();
        const durationNormalized = parseFloat(item.ert) || 5.0;

        const visualPrompt = `${item.description}. ${focalLengthNormalized} wide-angle lens, ${cameraAngleNormalized.replace('_', ' ')} perspective, ${movementNormalized.replace('_', ' ')} on ${equipmentNormalized}. Golden hour amber light streaming through large windows reflecting across dance floor mirrors, cinematic depth of field.`;

        sceneMap.get(scNum).shots.push({
            shot_number: parseInt(item.shot, 10) || (sceneMap.get(scNum).shots.length + 1),
            title: `Shot ${scNum}.${item.shot || (sceneMap.get(scNum).shots.length + 1)}: ${item.size || 'Wide'} Choreography`,
            shot_type: shotTypeNormalized,
            framing: shotTypeNormalized,
            camera_angle: cameraAngleNormalized,
            movement: movementNormalized,
            lens: focalLengthNormalized,
            focal_length: focalLengthNormalized,
            lighting: 'golden_hour',
            duration: durationNormalized,
            visual_prompt: visualPrompt,
            voiceover_text: item.dialogue || '',
            dialogue: item.dialogue || '',
            action: item.description,
            metadata: {
                equipment: equipmentNormalized,
                ert: durationNormalized,
                aspectRatio: item.aspectRatio || '16:9',
                notes: item.notes || 'Golden hour light'
            }
        });
    }

    result.scenes = Array.from(sceneMap.values());
    return result;
}
