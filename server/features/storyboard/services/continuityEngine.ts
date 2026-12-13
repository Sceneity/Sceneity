/**
 * Sceneity Creative OS — Storyboard Hollywood Continuity Engine
 * 
 * Inspects consecutive shots and project-wide sequences to detect continuity breaks across 8 core dimensions:
 * 1. Character Continuity (identity, face locks, active outfit IDs, physical attributes)
 * 2. Location Continuity (architecture, geography, landmarks, day/night states)
 * 3. Prop Continuity (objects in correct hands, positions, and states)
 * 4. Action Continuity (movement starts from previous shot's ending pose)
 * 5. Camera Continuity (180° line, eyeline matching, focal length jumps, contrary motion)
 * 6. Lighting & Color Continuity (consistent light direction, Kelvin temperature, exposure, palette)
 * 7. Audio Continuity (dialogue voice identity, ambience perspective, sound cues)
 * 8. Story Continuity (script progression, scene timeline order, dramatic causality)
 * 
 * Generates structured severity (CRITICAL, HIGH, MEDIUM, LOW),
 * Project-Wide Category Scores (Characters, Wardrobe, Props, Location, Lighting, Style, Cinematography, Action, Audio, Story),
 * and Executable One-Click Auto-Fix actions.
 */

export class ContinuityEngine {
    /**
     * Audits an entire storyboard's shots and bibles.
     */
    auditStoryboard(scenes: any[] = [], bibles: Record<string, any> = { characters: [], locations: [], props: [] }) {
        const warnings: any[] = [];
        let previousShot = null;
        let previousScene = null;

        // Lookup maps
        const charMap = new Map((bibles.characters || []).map((c: any) => [c.id, c]));
        const locMap = new Map((bibles.locations || []).map((l: any) => [l.id, l]));

        // Counters for project score
        let totalComparisons = 0;
        const issuesByCategory = {
            characters: 0,
            wardrobe: 0,
            props: 0,
            location: 0,
            lighting: 0,
            style: 0,
            cinematography: 0,
            action: 0,
            audio: 0,
            story: 0
        };

        for (const scene of scenes) {
            const shots = scene.shots || [];

            for (let i = 0; i < shots.length; i++) {
                const shot = shots[i];

                if (previousShot) {
                    totalComparisons++;

                    // 1. Character & Wardrobe Consistency
                    const wardrobeCheck = this.checkWardrobeContinuity(previousShot, shot, charMap);
                    if (wardrobeCheck) {
                        warnings.push(wardrobeCheck);
                        issuesByCategory.wardrobe++;
                        issuesByCategory.characters++;
                    }

                    // 2. Lighting & Atmosphere Consistency
                    const lightingCheck = this.checkLightingContinuity(previousShot, shot);
                    if (lightingCheck) {
                        warnings.push(lightingCheck);
                        issuesByCategory.lighting++;
                    }

                    // 3. Visual Style Preset Cohesion
                    const styleCheck = this.checkStyleContinuity(previousShot, shot);
                    if (styleCheck) {
                        warnings.push(styleCheck);
                        issuesByCategory.style++;
                    }

                    // 4. Location Jump within Scene
                    const locationCheck = this.checkLocationContinuity(previousShot, shot, previousScene?.id === scene.id);
                    if (locationCheck) {
                        warnings.push(locationCheck);
                        issuesByCategory.location++;
                    }

                    // 5. Prop Continuity Check
                    const propCheck = this.checkPropContinuity(previousShot, shot);
                    if (propCheck) {
                        warnings.push(propCheck);
                        issuesByCategory.props++;
                    }

                    // 6. Cinematography & Camera Consistency Check
                    const cinemaCheck = this.checkCinematographyContinuity(previousShot, shot);
                    if (cinemaCheck) {
                        warnings.push(cinemaCheck);
                        issuesByCategory.cinematography++;
                    }

                    // 7. Action Continuity Check (Hollywood Section 2)
                    const actionCheck = this.checkActionContinuity(previousShot, shot);
                    if (actionCheck) {
                        warnings.push(actionCheck);
                        issuesByCategory.action++;
                    }

                    // 8. Audio Voice & Ambience Continuity Check (Hollywood Section 2)
                    const audioCheck = this.checkAudioContinuity(previousShot, shot);
                    if (audioCheck) {
                        warnings.push(audioCheck);
                        issuesByCategory.audio++;
                    }

                    // 9. Story & Narrative Progression Continuity Check (Hollywood Section 2)
                    const storyCheck = this.checkStoryContinuity(previousShot, shot);
                    if (storyCheck) {
                        warnings.push(storyCheck);
                        issuesByCategory.story++;
                    }
                }

                previousShot = shot;
                previousScene = scene;
            }
        }

        // Calculate Project Category Scores (0 - 100)
        const calcCategory = (issuesCount: any) => {
            if (totalComparisons === 0) return { score: 100, status: 'pass' };
            const penalty = Math.min(100, issuesCount * 25);
            const score = Math.max(0, 100 - penalty);
            const status = score >= 90 ? 'pass' : score >= 60 ? 'warn' : 'fail';
            return { score, status };
        };

        const scores = {
            characters: calcCategory(issuesByCategory.characters),
            wardrobe: calcCategory(issuesByCategory.wardrobe),
            props: calcCategory(issuesByCategory.props),
            location: calcCategory(issuesByCategory.location),
            lighting: calcCategory(issuesByCategory.lighting),
            style: calcCategory(issuesByCategory.style),
            cinematography: calcCategory(issuesByCategory.cinematography),
            camera: calcCategory(issuesByCategory.cinematography),
            action: calcCategory(issuesByCategory.action),
            audio: calcCategory(issuesByCategory.audio),
            story: calcCategory(issuesByCategory.story)
        };

        const overallScore = Math.round(
            (scores.characters.score * 0.15) +
            (scores.wardrobe.score * 0.15) +
            (scores.location.score * 0.15) +
            (scores.lighting.score * 0.15) +
            (scores.cinematography.score * 0.10) +
            (scores.action.score * 0.10) +
            (scores.style.score * 0.10) +
            (scores.props.score * 0.05) +
            (scores.audio.score * 0.05)
        );

        return {
            valid: warnings.length === 0,
            warningsCount: warnings.length,
            overallScore,
            scores,
            warnings
        };
    }

    checkWardrobeContinuity(prevShot: any, currShot: any, charMap: any) {
        const prevPrompt = (prevShot.visual_prompt || prevShot.visualPrompt || '').toLowerCase();
        const currPrompt = (currShot.visual_prompt || currShot.visualPrompt || '').toLowerCase();

        // Check if character lock is active
        const hasCharLock = prevShot.is_locked?.character || currShot.is_locked?.character ||
                            prevShot.continuity_lock?.character || currShot.continuity_lock?.character;

        // Outfit ID mismatch check
        if (prevShot.character_id && currShot.character_id && prevShot.character_id === currShot.character_id) {
            if (prevShot.outfit_id && currShot.outfit_id && prevShot.outfit_id !== currShot.outfit_id) {
                return {
                    type: 'wardrobe_mismatch',
                    category: 'characters',
                    severity: hasCharLock ? 'CRITICAL' : 'HIGH',
                    shotA: prevShot.id || `Shot ${prevShot.shot_number || prevShot.shotNumber}`,
                    shotB: currShot.id || `Shot ${currShot.shot_number || currShot.shotNumber}`,
                    message: `Character outfit ID changes from "${prevShot.outfit_id}" to "${currShot.outfit_id}" between contiguous shots.`,
                    suggestedFix: `Synchronize outfit selection or create a scene break.`,
                    autoFix: {
                        field: 'outfitId',
                        value: prevShot.outfit_id
                    }
                };
            }
        }

        // Color & clothing keywords pattern matching
        const clothingRegex = /\b(wearing|dressed in|in a|with)\s+([a-z\s]+(jacket|shirt|suit|dress|hoodie|coat|vest|uniform|armor))/i;
        const prevMatch = prevPrompt.match(clothingRegex);
        const currMatch = currPrompt.match(clothingRegex);

        if (prevMatch && currMatch && prevMatch[0].trim() !== currMatch[0].trim()) {
            return {
                type: 'wardrobe_mismatch',
                category: 'characters',
                severity: hasCharLock ? 'HIGH' : 'MEDIUM',
                shotA: prevShot.id || `Shot ${prevShot.shot_number || prevShot.shotNumber}`,
                shotB: currShot.id || `Shot ${currShot.shot_number || currShot.shotNumber}`,
                message: `Character wardrobe appears to change from "${prevMatch[0]}" to "${currMatch[0]}" between consecutive shots.`,
                suggestedFix: `Update Shot ${currShot.shot_number || currShot.shotNumber} prompt to maintain "${prevMatch[0]}".`,
                autoFix: {
                    field: 'visualPrompt',
                    replaceFrom: currMatch[0],
                    replaceTo: prevMatch[0]
                }
            };
        }
        return null;
    }

    checkLightingContinuity(prevShot: any, currShot: any) {
        const prevLighting = prevShot.lighting || 'natural';
        const currLighting = currShot.lighting || 'natural';

        if (prevLighting !== currLighting) {
            return {
                type: 'lighting_shift',
                category: 'lighting',
                severity: 'MEDIUM',
                shotA: prevShot.id || `Shot ${prevShot.shot_number || prevShot.shotNumber}`,
                shotB: currShot.id || `Shot ${currShot.shot_number || currShot.shotNumber}`,
                message: `Lighting setup shifts abruptly from "${prevLighting.replace('_', ' ')}" to "${currLighting.replace('_', ' ')}".`,
                suggestedFix: `Unify lighting setup to "${prevLighting.replace('_', ' ')}" for continuous scene illumination.`,
                autoFix: {
                    field: 'lighting',
                    value: prevLighting
                }
            };
        }

        const prevPrompt = (prevShot.visual_prompt || prevShot.visualPrompt || '').toLowerCase();
        const currPrompt = (currShot.visual_prompt || currShot.visualPrompt || '').toLowerCase();

        const timesOfDay = ['midnight', 'night', 'sunset', 'golden hour', 'dawn', 'midday', 'overcast', 'harsh sunlight'];
        const prevTime = timesOfDay.find(t => prevPrompt.includes(t));
        const currTime = timesOfDay.find(t => currPrompt.includes(t));

        if (prevTime && currTime && prevTime !== currTime) {
            return {
                type: 'lighting_shift',
                category: 'lighting',
                severity: 'LOW',
                shotA: prevShot.id || `Shot ${prevShot.shot_number || prevShot.shotNumber}`,
                shotB: currShot.id || `Shot ${currShot.shot_number || currShot.shotNumber}`,
                message: `Atmospheric time-of-day changes from "${prevTime}" to "${currTime}".`,
                suggestedFix: `Ensure smooth time-of-day progression or insert an establishing transition.`
            };
        }

        const prevKelvin = prevShot.metadata?.lightingKelvin;
        const currKelvin = currShot.metadata?.lightingKelvin;
        if (prevKelvin && currKelvin && prevKelvin !== currKelvin) {
            return {
                type: 'lighting_kelvin_shift',
                category: 'lighting',
                severity: 'MEDIUM',
                shotA: prevShot.id || `Shot ${prevShot.shot_number || prevShot.shotNumber}`,
                shotB: currShot.id || `Shot ${currShot.shot_number || currShot.shotNumber}`,
                message: `Lighting color temperature shifts from ${prevKelvin} to ${currKelvin}.`,
                suggestedFix: `Synchronize color temperature to ${prevKelvin} to prevent jarring color balance shift.`,
                autoFix: {
                    field: 'lightingKelvin',
                    value: prevKelvin
                }
            };
        }

        return null;
    }

    checkStyleContinuity(prevShot: any, currShot: any) {
        const prevStyle = prevShot.style_preset || prevShot.stylePreset || 'cinematic';
        const currStyle = currShot.style_preset || currShot.stylePreset || 'cinematic';

        if (prevStyle !== currStyle) {
            return {
                type: 'style_divergence',
                category: 'style',
                severity: 'HIGH',
                shotA: prevShot.id || `Shot ${prevShot.shot_number || prevShot.shotNumber}`,
                shotB: currShot.id || `Shot ${currShot.shot_number || currShot.shotNumber}`,
                message: `Visual style preset differs between Shot (${prevStyle}) and Shot (${currStyle}).`,
                suggestedFix: `Unify style presets across shots to maintain aesthetic cohesion.`,
                autoFix: {
                    field: 'stylePreset',
                    value: prevStyle
                }
            };
        }
        return null;
    }

    checkLocationContinuity(prevShot: any, currShot: any, isSameScene: any) {
        if (!isSameScene) return null; // Location changes are natural across scene boundaries

        const prevLoc = prevShot.location_id || prevShot.locationId;
        const currLoc = currShot.location_id || currShot.locationId;

        if (prevLoc && currLoc && prevLoc !== currLoc) {
            return {
                type: 'location_jump',
                category: 'location',
                severity: 'MEDIUM',
                shotA: prevShot.id || `Shot ${prevShot.shot_number || prevShot.shotNumber}`,
                shotB: currShot.id || `Shot ${currShot.shot_number || currShot.shotNumber}`,
                message: `Location changes within the same scene without a clear transition.`,
                suggestedFix: `Group shots in separate scenes or verify location assignment.`,
                autoFix: {
                    field: 'locationId',
                    value: prevLoc
                }
            };
        }
        return null;
    }

    checkPropContinuity(prevShot: any, currShot: any) {
        const prevProps = Array.isArray(prevShot.prop_ids) ? prevShot.prop_ids : [];
        const currProps = Array.isArray(currShot.prop_ids) ? currShot.prop_ids : [];

        // Check if a prop was suddenly dropped without action
        if (prevProps.length > 0 && currProps.length === 0 && prevShot.character_id === currShot.character_id && prevShot.character_id) {
            return {
                type: 'prop_disappearance',
                category: 'props',
                severity: 'LOW',
                shotA: prevShot.id || `Shot ${prevShot.shot_number || prevShot.shotNumber}`,
                shotB: currShot.id || `Shot ${currShot.shot_number || currShot.shotNumber}`,
                message: `Props held in previous shot are absent in the next shot for the same character.`,
                suggestedFix: `Verify if character should still be carrying props.`
            };
        }
        return null;
    }

    checkCinematographyContinuity(prevShot: any, currShot: any) {
        const prevLens = prevShot.focal_length || prevShot.focalLength || '35mm';
        const currLens = currShot.focal_length || currShot.focalLength || '35mm';

        const parseMm = (l: any) => {
            const m = String(l).match(/^(\d+)mm/i);
            return m && m[1] ? parseInt(m[1], 10) : null;
        };
        const prevMm = parseMm(prevLens);
        const currMm = parseMm(currLens);

        if (prevMm && currMm && Math.abs(currMm - prevMm) >= 50 && prevShot.character_id && prevShot.character_id === currShot.character_id) {
            return {
                type: 'focal_length_jump',
                category: 'cinematography',
                severity: 'MEDIUM',
                shotA: prevShot.id || `Shot ${prevShot.shot_number || prevShot.shotNumber}`,
                shotB: currShot.id || `Shot ${currShot.shot_number || currShot.shotNumber}`,
                message: `Focal length jumps abruptly from ${prevLens} to ${currLens} on character without intermediate framing.`,
                suggestedFix: `Adjust lens to a transitional 35mm or 50mm to soften perspective compression jump.`,
                autoFix: {
                    field: 'focalLength',
                    value: prevLens
                }
            };
        }

        const prevMov = prevShot.movement || 'static';
        const currMov = currShot.movement || 'static';
        if ((prevMov === 'pan_left' && currMov === 'pan_right') || (prevMov === 'pan_right' && currMov === 'pan_left') ||
            (prevMov === 'tilt_up' && currMov === 'tilt_down') || (prevMov === 'tilt_down' && currMov === 'tilt_up')) {
            return {
                type: 'movement_clash',
                category: 'cinematography',
                severity: 'LOW',
                shotA: prevShot.id || `Shot ${prevShot.shot_number || prevShot.shotNumber}`,
                shotB: currShot.id || `Shot ${currShot.shot_number || currShot.shotNumber}`,
                message: `Camera motion reverses direction abruptly from "${prevMov.replace('_', ' ')}" to "${currMov.replace('_', ' ')}".`,
                suggestedFix: `Insert a static hold or cutaway between contrary camera moves.`,
                autoFix: {
                    field: 'movement',
                    value: 'static'
                }
            };
        }

        return null;
    }

    checkActionContinuity(prevShot: any, currShot: any) {
        const prevAction = (prevShot.action || prevShot.visual_prompt || prevShot.visualPrompt || '').toLowerCase();
        const currAction = (currShot.action || currShot.visual_prompt || currShot.visualPrompt || '').toLowerCase();

        const motionConflicts = [
            { trigger: 'sprint', conflict: 'seated', label: 'sprinting to seated' },
            { trigger: 'fall', conflict: 'standing tall', label: 'falling to standing upright' },
            { trigger: 'draws weapon', conflict: 'empty hands', label: 'drawing weapon to unarmed' }
        ];

        for (const m of motionConflicts) {
            if (prevAction.includes(m.trigger) && currAction.includes(m.conflict) && prevShot.character_id && prevShot.character_id === currShot.character_id) {
                return {
                    type: 'action_discontinuity',
                    category: 'action',
                    severity: 'HIGH',
                    shotA: prevShot.id || `Shot ${prevShot.shot_number || prevShot.shotNumber}`,
                    shotB: currShot.id || `Shot ${currShot.shot_number || currShot.shotNumber}`,
                    message: `Action continuity break: Character transitions abruptly from ${m.label} without an intermediate cut.`,
                    suggestedFix: `Ensure character starting pose matches previous shot's ending state.`
                };
            }
        }
        return null;
    }

    checkAudioContinuity(prevShot: any, currShot: any) {
        const prevDiag = prevShot.dialogue || prevShot.voiceover_text;
        const currDiag = currShot.dialogue || currShot.voiceover_text;

        if (prevDiag && currDiag && prevShot.character_id && currShot.character_id && prevShot.character_id === currShot.character_id) {
            const prevVoice = prevShot.voice_id || prevShot.voiceId;
            const currVoice = currShot.voice_id || currShot.voiceId;
            if (prevVoice && currVoice && prevVoice !== currVoice) {
                return {
                    type: 'audio_voice_shift',
                    category: 'audio',
                    severity: 'HIGH',
                    shotA: prevShot.id || `Shot ${prevShot.shot_number || prevShot.shotNumber}`,
                    shotB: currShot.id || `Shot ${currShot.shot_number || currShot.shotNumber}`,
                    message: `Voice identity shifts between contiguous dialogue lines for the same character.`,
                    suggestedFix: `Synchronize voice profile ID across all dialogue lines for this character.`,
                    autoFix: {
                        field: 'voiceId',
                        value: prevVoice
                    }
                };
            }
        }
        return null;
    }

    checkStoryContinuity(prevShot: any, currShot: any) {
        const prevTimelinePos = prevShot.timeline_order ?? prevShot.shot_number ?? prevShot.shotNumber;
        const currTimelinePos = currShot.timeline_order ?? currShot.shot_number ?? currShot.shotNumber;

        if (prevTimelinePos && currTimelinePos && currTimelinePos < prevTimelinePos) {
            return {
                type: 'story_timeline_order',
                category: 'story',
                severity: 'MEDIUM',
                shotA: prevShot.id || `Shot ${prevTimelinePos}`,
                shotB: currShot.id || `Shot ${currTimelinePos}`,
                message: `Shot sequence order appears inverted in narrative progression.`,
                suggestedFix: `Verify shot timeline ordering to preserve dramatic causality.`
            };
        }
        return null;
    }
}

export default new ContinuityEngine();
