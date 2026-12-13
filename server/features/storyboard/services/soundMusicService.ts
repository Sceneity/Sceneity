/**
 * soundMusicService.js
 * 
 * Sound and Music Planning Service.
 * Manages per-shot dialogue, Foley, SFX, ambience, and music cue notes.
 * Generates Hollywood temp score cue sheets and dynamic emotional-intensity curves.
 */

import storyboardRepository from '../repositories/storyboardRepository.js';

export class SoundMusicService {
    /**
     * Get complete sound and music breakdown across all shots
     */
    async getSoundMusicPlan(storyboardId: any) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId);
        if (!sb) throw new Error('Storyboard not found');

        const scenes = sb.scenes || [];
        const soundCues: any[] = [];
        const musicCues: any[] = [];
        let accumulatedSeconds = 0;
        const fps = parseFloat(sb.fps) || 24.0;

        // Build emotional intensity curve points
        const intensityCurve: any[] = [];

        scenes.forEach((scene: any, scIdx: any) => {
            const sceneNumber = scene.scene_number || scene.sceneNumber || scIdx + 1;
            const shots = scene.shots || [];

            shots.forEach((shot: any, shIdx: any) => {
                const shotNumber = shot.shot_number || shot.shotNumber || shIdx + 1;
                const duration = parseFloat(shot.duration) || 3.0;
                const startTime = accumulatedSeconds;
                const endTime = startTime + duration;
                accumulatedSeconds = endTime;

                const action = (shot.action?.description || shot.action || '').toLowerCase();
                const dialogue = shot.dialogue || '';
                const prompt = (shot.visual_prompt || '').toLowerCase();

                // Detect sound cues
                const foleyList: any[] = [];
                const sfxList: any[] = [];
                let ambience = 'Interior Ambient Room Tone';

                if (action.includes('footstep') || action.includes('walk') || action.includes('run') || action.includes('sprint')) {
                    foleyList.push('Footsteps on textured surface');
                }
                if (action.includes('punch') || action.includes('hit') || action.includes('strike') || action.includes('impact')) {
                    foleyList.push('Body impact / fist strike Foley');
                }
                if (action.includes('cloth') || action.includes('coat') || action.includes('grab')) {
                    foleyList.push('Fabric movement / rustle Foley');
                }

                if (action.includes('explod') || action.includes('blast')) {
                    sfxList.push('Heavy Sub-bass Explosion & Debris Clatter');
                }
                if (action.includes('gun') || action.includes('shot') || action.includes('fire')) {
                    sfxList.push('Gunfire crack & mechanical shell casing drop');
                }
                if (action.includes('engine') || action.includes('car') || action.includes('vehicle')) {
                    sfxList.push('Engine rev and tire screech on asphalt');
                }
                if (action.includes('energy') || action.includes('laser') || action.includes('beam')) {
                    sfxList.push('Futuristic plasma charge & energy discharge beam');
                }

                if (prompt.includes('rain') || action.includes('rain')) {
                    ambience = 'Heavy Rain on Concrete & Distant Thunder';
                } else if (prompt.includes('wind') || action.includes('wind')) {
                    ambience = 'Eerie Desert Wind & Dust Whistle';
                } else if (prompt.includes('city') || action.includes('street')) {
                    ambience = 'Busy Urban Traffic & Distant Sirens';
                }

                // Calculate emotional intensity (1-100)
                let intensity = 40; // baseline neutral
                if (shot.framing?.toLowerCase().includes('close') || shot.camera_angle?.toLowerCase().includes('close')) {
                    intensity += 15; // close-ups amplify intimacy or dread
                }
                if (sfxList.length > 0) intensity += 25;
                if (foleyList.length > 1) intensity += 10;
                if (action.includes('fight') || action.includes('chase') || action.includes('confront')) intensity += 30;
                if (action.includes('death') || action.includes('crying') || action.includes('scream')) intensity += 35;
                intensity = Math.min(100, Math.max(10, intensity));

                intensityCurve.push({
                    shotId: shot.id,
                    sceneNumber,
                    shotNumber,
                    label: `Sc ${sceneNumber} Sh ${shotNumber}`,
                    startTime: parseFloat(startTime.toFixed(2)),
                    duration: parseFloat(duration.toFixed(2)),
                    intensity
                });

                soundCues.push({
                    shotId: shot.id,
                    sceneNumber,
                    shotNumber,
                    title: shot.title || `Shot ${shotNumber}`,
                    startTime: parseFloat(startTime.toFixed(2)),
                    endTime: parseFloat(endTime.toFixed(2)),
                    duration,
                    dialogue,
                    foley: foleyList.length > 0 ? foleyList : ['Standard room foley'],
                    sfx: sfxList.length > 0 ? sfxList : ['Subtle atmospheric tone'],
                    ambience,
                    audioUrl: shot.audio_url || null
                });
            });

            // Group scene into a music cue
            const sceneDuration = shots.reduce((acc: any, s: any) => acc + (parseFloat(s.duration) || 3.0), 0);
            const cueNumber = `1M${scIdx + 1}`;
            let cueMood = 'Suspense & Cinematic Tension';
            let bpm = 90;
            let instrumentation = 'Low Brass, Sub Pings, Ostinato Strings';

            const sceneDesc = (scene.description || scene.title || '').toLowerCase();
            if (sceneDesc.includes('action') || sceneDesc.includes('fight') || sceneDesc.includes('chase')) {
                cueMood = 'High-Octane Percussive Drive';
                bpm = 135;
                instrumentation = 'Heavy Taiko Drums, Synthesizers, Staccato Strings, Screaming Horns';
            } else if (sceneDesc.includes('emotional') || sceneDesc.includes('loss') || sceneDesc.includes('grief')) {
                cueMood = 'Heartfelt & Melancholy';
                bpm = 65;
                instrumentation = 'Solo Cello, Piano, Lush Ambient Reverb Pads';
            } else if (sceneDesc.includes('hero') || sceneDesc.includes('triumph') || sceneDesc.includes('arrival')) {
                cueMood = 'Triumphant Heroic Fanfare';
                bpm = 110;
                instrumentation = 'Full French Horn Section, Cymbal Crashes, Galloping Strings';
            }

            musicCues.push({
                cueNumber,
                sceneNumber,
                title: scene.title || `Scene ${sceneNumber} Theme`,
                duration: parseFloat(sceneDuration.toFixed(2)),
                mood: cueMood,
                bpm,
                instrumentation,
                keySignature: scIdx % 2 === 0 ? 'D Minor' : 'C Minor'
            });
        });

        return {
            storyboardId,
            totalDuration: accumulatedSeconds,
            totalShots: soundCues.length,
            fps,
            musicCues,
            soundCues,
            intensityCurve
        };
    }
}

export default new SoundMusicService();
