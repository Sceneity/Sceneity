/**
 * vfxHandoffService.js
 * 
 * 3D and VFX Handoff Service for Blockbuster Productions.
 * Provides VFX breakdowns, simulation classifications, CG asset checklists,
 * and 3D Previs export metadata (JSON/USD/FBX schemas) for Blender, Unreal Engine,
 * Maya, Houdini, and Nuke pipelines.
 */

import pool from '../../../config/db.js';
import storyboardRepository from '../repositories/storyboardRepository.js';

export class VfxHandoffService {
    /**
     * Simulation types standard in Hollywood / Blockbuster VFX
     */
    static SIMULATION_TYPES = [
        'fire',
        'smoke',
        'destruction',
        'particles',
        'energy_effects',
        'water_fluid',
        'crowd_sim',
        'digital_double'
    ];

    /**
     * Compute comprehensive VFX breakdown for a storyboard project
     */
    async getVfxBreakdown(storyboardId: any) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId);
        if (!sb) throw new Error('Storyboard not found');

        const scenes = sb.scenes || [];
        const vfxShots: any[] = [];
        const simulationStats: Record<string, any> = {};
        const complexityStats = { Simple_A: 0, Moderate_B: 0, Complex_C: 0, Hero_D: 0 };
        const assetChecklist = new Set();
        let totalVfxShots = 0;

        for (const scene of scenes) {
            for (const shot of scene.shots || []) {
                const actionText = (shot.action?.description || shot.action || '').toLowerCase();
                const promptText = (shot.visual_prompt || '').toLowerCase();
                const notes = (shot.notes || '').toLowerCase();
                const combinedText = `${actionText} ${promptText} ${notes}`;

                // Determine if shot has VFX
                const isExplicitVfx = shot.vfx_flag || shot.is_vfx || shot.vfx_notes?.length > 0;
                const detectedSimulations: any[] = [];

                if (combinedText.includes('fire') || combinedText.includes('flame') || combinedText.includes('burning') || combinedText.includes('pyro')) {
                    detectedSimulations.push('fire');
                }
                if (combinedText.includes('smoke') || combinedText.includes('fog') || combinedText.includes('haze') || combinedText.includes('steam')) {
                    detectedSimulations.push('smoke');
                }
                if (combinedText.includes('blast') || combinedText.includes('explod') || combinedText.includes('debris') || combinedText.includes('shatter') || combinedText.includes('collaps') || combinedText.includes('destruct')) {
                    detectedSimulations.push('destruction');
                }
                if (combinedText.includes('spark') || combinedText.includes('particle') || combinedText.includes('dust') || combinedText.includes('ember') || combinedText.includes('rain') || combinedText.includes('snow')) {
                    detectedSimulations.push('particles');
                }
                if (combinedText.includes('energy') || combinedText.includes('laser') || combinedText.includes('beam') || combinedText.includes('glow') || combinedText.includes('plasma') || combinedText.includes('shield') || combinedText.includes('magic')) {
                    detectedSimulations.push('energy_effects');
                }
                if (combinedText.includes('water') || combinedText.includes('ocean') || combinedText.includes('splash') || combinedText.includes('flood') || combinedText.includes('fluid')) {
                    detectedSimulations.push('water_fluid');
                }
                if (combinedText.includes('crowd') || combinedText.includes('army') || combinedText.includes('swarm') || combinedText.includes('mob')) {
                    detectedSimulations.push('crowd_sim');
                }
                if (combinedText.includes('stunt') || combinedText.includes('flying') || combinedText.includes('superhero') || combinedText.includes('cg double') || combinedText.includes('morph')) {
                    detectedSimulations.push('digital_double');
                }

                // If explicit VFX flag or simulations detected
                if (isExplicitVfx || detectedSimulations.length > 0) {
                    totalVfxShots++;

                    // Determine complexity
                    let complexity = 'Moderate_B';
                    if (detectedSimulations.length >= 3 || detectedSimulations.includes('destruction') && detectedSimulations.includes('digital_double')) {
                        complexity = 'Hero_D';
                    } else if (detectedSimulations.length === 2 || detectedSimulations.includes('destruction') || detectedSimulations.includes('crowd_sim')) {
                        complexity = 'Complex_C';
                    } else if (detectedSimulations.length === 1 && (detectedSimulations.includes('particles') || detectedSimulations.includes('smoke'))) {
                        complexity = 'Simple_A';
                    }

                    (complexityStats as Record<string, number>)[complexity] = ((complexityStats as Record<string, number>)[complexity] || 0) + 1;

                    detectedSimulations.forEach(sim => {
                        simulationStats[sim] = (simulationStats[sim] || 0) + 1;
                    });

                    // Collect assets
                    const cgAssetsNeeded: any[] = [];
                    if (detectedSimulations.includes('digital_double')) cgAssetsNeeded.push('Hero Character High-Res Digidouble Rig');
                    if (detectedSimulations.includes('destruction')) cgAssetsNeeded.push('Destructible Environment Voronoi Mesh');
                    if (detectedSimulations.includes('energy_effects')) cgAssetsNeeded.push('Custom Energy Particle Shader / Niagara System');
                    if (detectedSimulations.includes('water_fluid')) cgAssetsNeeded.push('FLIP Fluid Domain & Splash Meshes');
                    if (detectedSimulations.includes('crowd_sim')) cgAssetsNeeded.push('Crowd Agent Skeletal Meshes & Motion Cycles');

                    cgAssetsNeeded.forEach(a => assetChecklist.add(a));

                    const primaryAsset = shot.linked_assets?.find((a: any) => a.is_primary) || shot.linked_assets?.[0];

                    vfxShots.push({
                        shotId: shot.id,
                        sceneId: scene.id,
                        sceneNumber: scene.scene_number || scene.sceneNumber,
                        shotNumber: shot.shot_number || shot.shotNumber,
                        title: shot.title || `Shot ${shot.shot_number}`,
                        duration: parseFloat(shot.duration) || 3.0,
                        framing: shot.framing || shot.camera_angle || 'Wide',
                        focalLength: shot.focal_length || shot.focalLength || '35mm',
                        movement: shot.movement || 'Static',
                        simulations: detectedSimulations,
                        complexity,
                        cgAssetsNeeded,
                        platesNeeded: ['Clean Background Plate', 'Lighting HDR 360 Probe', 'Chrome/Grey Ball Reference'],
                        status: shot.vfx_status || 'planned',
                        vendorAssignment: shot.vfx_vendor || 'In-House VFX Core',
                        estimatedDays: complexity === 'Hero_D' ? 14 : complexity === 'Complex_C' ? 8 : complexity === 'Moderate_B' ? 4 : 2,
                        description: shot.action?.description || shot.action || shot.visual_prompt || '',
                        imageUrl: primaryAsset?.url || shot.image_url || shot.media_url || null
                    });
                }
            }
        }

        return {
            storyboardId,
            title: sb.title,
            totalScenes: scenes.length,
            totalShots: scenes.reduce((sum: any, s: any) => sum + (s.shots?.length || 0), 0),
            totalVfxShots,
            vfxRatio: totalVfxShots > 0 ? ((totalVfxShots / Math.max(1, scenes.reduce((sum: any, s: any) => sum + (s.shots?.length || 0), 0))) * 100).toFixed(1) + '%' : '0%',
            simulationStats,
            complexityStats,
            assetChecklist: Array.from(assetChecklist),
            vfxShots
        };
    }

    /**
     * Generate Previs 3D camera and scene metadata schema compatible with
     * Blender, Unreal Engine, Maya, Houdini, and Nuke.
     */
    async exportPrevisData(storyboardId: any, format = 'json') {
        const sb = await storyboardRepository.getStoryboardById(storyboardId);
        if (!sb) throw new Error('Storyboard not found');

        const fps = parseFloat(sb.fps) || 24.0;
        let currentFrame = 1;
        const previsShots: any[] = [];

        for (const scene of sb.scenes || []) {
            for (const shot of scene.shots || []) {
                const durationSeconds = parseFloat(shot.duration) || 3.0;
                const frameCount = Math.round(durationSeconds * fps);
                const startFrame = currentFrame;
                const endFrame = startFrame + frameCount - 1;
                currentFrame = endFrame + 1;

                // Parse focal length (default 35mm)
                const focalLengthStr = shot.focal_length || shot.focalLength || '35mm';
                const focalLengthNum = parseFloat(focalLengthStr.replace(/[^0-9.]/g, '')) || 35.0;

                // Compute horizontal and vertical Field of View (Full Frame 36x24mm sensor standard)
                const sensorWidth = 36.0;
                const sensorHeight = 24.0;
                const hFov = 2 * Math.atan(sensorWidth / (2 * focalLengthNum)) * (180 / Math.PI);
                const vFov = 2 * Math.atan(sensorHeight / (2 * focalLengthNum)) * (180 / Math.PI);

                // Map movement to camera vector
                const movement = (shot.movement || 'static').toLowerCase();
                let cameraTransform = {
                    position_start: { x: 0, y: 1.6, z: -5.0 }, // 1.6m eye level, 5m away
                    position_end: { x: 0, y: 1.6, z: -5.0 },
                    rotation_start: { pitch: 0, yaw: 0, roll: 0 },
                    rotation_end: { pitch: 0, yaw: 0, roll: 0 }
                };

                if (movement.includes('push') || movement.includes('dolly in')) {
                    cameraTransform.position_end = { x: 0, y: 1.6, z: -2.5 };
                } else if (movement.includes('pull') || movement.includes('dolly out')) {
                    cameraTransform.position_end = { x: 0, y: 1.6, z: -8.0 };
                } else if (movement.includes('pan left')) {
                    cameraTransform.rotation_end = { pitch: 0, yaw: -25, roll: 0 };
                } else if (movement.includes('pan right')) {
                    cameraTransform.rotation_end = { pitch: 0, yaw: 25, roll: 0 };
                } else if (movement.includes('crane up') || movement.includes('pedestal up')) {
                    cameraTransform.position_end = { x: 0, y: 4.5, z: -4.0 };
                    cameraTransform.rotation_end = { pitch: -15, yaw: 0, roll: 0 };
                } else if (movement.includes('orbit')) {
                    cameraTransform.position_end = { x: 4.0, y: 1.6, z: -3.0 };
                    cameraTransform.rotation_end = { pitch: 0, yaw: 45, roll: 0 };
                } else if (movement.includes('handheld')) {
                    (cameraTransform as Record<string, any>).shake_profile = 'organic_handheld_microjitter';
                }

                previsShots.push({
                    shot_id: shot.id,
                    scene_number: scene.scene_number || scene.sceneNumber,
                    shot_number: shot.shot_number || shot.shotNumber,
                    title: shot.title || `Shot ${shot.shot_number}`,
                    timing: {
                        duration_seconds: durationSeconds,
                        frame_count: frameCount,
                        start_frame: startFrame,
                        end_frame: endFrame,
                        timecode_in: this.formatTimecode(startFrame, fps),
                        timecode_out: this.formatTimecode(endFrame, fps)
                    },
                    camera: {
                        name: `CAM_SC${scene.scene_number || 1}_SH${shot.shot_number || 1}`,
                        sensor: {
                            standard: 'Full Frame 35mm (Arri LF / Venice)',
                            width_mm: sensorWidth,
                            height_mm: sensorHeight,
                            aspect_ratio: sb.aspect_ratio || '16:9'
                        },
                        optics: {
                            focal_length_mm: focalLengthNum,
                            aperture_fstop: shot.aperture || 'f/2.8',
                            focus_distance_m: 3.5,
                            horizontal_fov_degrees: parseFloat(hFov.toFixed(2)),
                            vertical_fov_degrees: parseFloat(vFov.toFixed(2))
                        },
                        movement_type: shot.movement || 'Static',
                        transforms: cameraTransform
                    },
                    virtual_set_unreal: {
                        ndisplay_stage: 'Standard 270-degree LED Volume',
                        inner_frustum_overscan_pct: 15,
                        latency_frames_compensation: 2,
                        level_sequence_name: `LS_SC${scene.scene_number || 1}_SH${shot.shot_number || 1}`
                    },
                    action_summary: shot.action?.description || shot.action || '',
                    dialogue_summary: shot.dialogue || ''
                });
            }
        }

        const previsPackage = {
            schema_version: '1.2.0',
            spec: 'Sceneity-3D-Previs-Interchange',
            project: {
                id: sb.id,
                title: sb.title,
                fps,
                aspect_ratio: sb.aspect_ratio || '16:9',
                total_frames: currentFrame - 1,
                total_duration_seconds: (currentFrame - 1) / fps,
                master_timecode_start: '01:00:00:00'
            },
            pipeline_targets: [
                'Unreal Engine 5.4+ (nDisplay / Movie Render Queue)',
                'Blender 4.0+ (Camera Sequences / Greasemonkey)',
                'Autodesk Maya 2024 (USD Camera Caches)',
                'SideFX Houdini (Solaris / Karma Previs)',
                'The Foundry Nuke (Camera Tracker 3D Nodes)'
            ],
            shots: previsShots
        };

        if (format === 'usd') {
            // Render USD ASCII (USDA) camera definitions
            return this.generateUsdAscii(previsPackage);
        }

        return previsPackage;
    }

    /**
     * Generate USD ASCII (USDA) file format representation for Houdini/Unreal/Maya
     */
    generateUsdAscii(pkg: any) {
        let usda = `#usda 1.0\n`;
        usda += `(\n`;
        usda += `    doc = "Sceneity AI Storyboard Previs USD Cameras - ${pkg.project.title}"\n`;
        usda += `    metersPerUnit = 1.0\n`;
        usda += `    upAxis = "Y"\n`;
        usda += `    timeCodesPerSecond = ${pkg.project.fps}\n`;
        usda += `    startTimeCode = 1\n`;
        usda += `    endTimeCode = ${pkg.project.total_frames}\n`;
        usda += `)\n\n`;

        usda += `def Scope "PrevisCameras"\n{\n`;
        for (const sh of pkg.shots) {
            const cam = sh.camera;
            usda += `    def Camera "${cam.name}"\n    {\n`;
            usda += `        float focalLength = ${cam.optics.focal_length_mm}\n`;
            usda += `        float horizontalAperture = ${cam.sensor.width_mm}\n`;
            usda += `        float verticalAperture = ${cam.sensor.height_mm}\n`;
            usda += `        float fStop = 2.8\n`;
            usda += `        float focusDistance = ${cam.optics.focus_distance_m}\n`;
            usda += `        double3 xformOp:translate = (${cam.transforms.position_start.x}, ${cam.transforms.position_start.y}, ${cam.transforms.position_start.z})\n`;
            usda += `        uniform token[] xformOpOrder = ["xformOp:translate"]\n`;
            usda += `    }\n\n`;
        }
        usda += `}\n`;
        return usda;
    }

    formatTimecode(frameNumber: any, fps = 24) {
        const totalSeconds = Math.floor(frameNumber / fps);
        const frames = Math.floor(frameNumber % fps);
        const hours = 1 + Math.floor(totalSeconds / 3600); // Hollywood standard starts at 01:00:00:00
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = Math.floor(totalSeconds % 60);

        const pad = (n: any) => (n < 10 ? '0' + n : '' + n);
        return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}:${pad(frames)}`;
    }
}

export default new VfxHandoffService();
