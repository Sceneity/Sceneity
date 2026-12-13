import storyboardRepository from '../repositories/storyboardRepository.js';
import shotRepository from '../repositories/shotRepository.js';
import { MayaExporter } from '../exporters/mayaExporter.js';
import { NleTimelineExporter } from '../exporters/nleTimelineExporter.js';
import { EdlExporter } from '../exporters/edlExporter.js';
import { MarvelVfxPipeline, MARVEL_VFX_PRESETS } from '../exporters/marvelVfxPipeline.js';

export class StoryboardFilmSoftwareService {
    /**
     * Export full storyboard into Autodesk Maya (.ma) ASCII Scene file.
     */
    async exportMayaScene(storyboardId: any, userId: any) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId, userId);
        if (!sb) throw new Error('Storyboard not found');
        return MayaExporter.generateMayaScene(sb, sb.scenes || []);
    }

    /**
     * Export executable Maya Python Script (.py) for Camera Sequencer setup.
     */
    async exportMayaScript(storyboardId: any, userId: any) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId, userId);
        if (!sb) throw new Error('Storyboard not found');
        return MayaExporter.generateMayaPythonScript(sb, sb.scenes || []);
    }

    /**
     * Export Final Cut Pro XML (FCPXML) compatible with Apple Final Cut Pro,
     * Adobe Premiere Pro, and DaVinci Resolve.
     */
    async exportFcpxml(storyboardId: any, userId: any) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId, userId);
        if (!sb) throw new Error('Storyboard not found');
        return NleTimelineExporter.generateFcpxml(sb, sb.scenes || []);
    }

    /**
     * Export CMX 3600 EDL for DaVinci Resolve, Avid Media Composer, Premiere.
     */
    async exportEdl(storyboardId: any, userId: any) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId, userId);
        if (!sb) throw new Error('Storyboard not found');
        return EdlExporter.generateEdl(sb, sb.scenes || []);
    }

    /**
     * List all Marvel and blockbuster VFX presets.
     */
    getMarvelVfxPresets() {
        return MARVEL_VFX_PRESETS;
    }

    /**
     * Apply Marvel VFX style preset and visual layer decomposition to shots in a storyboard.
     */
    async applyMarvelVfxGrade(storyboardId: any, { presetId = 'marvel_blockbuster', shotId = null, applyToAll = false }: Record<string, any>, user: any) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId, user?.id);
        if (!sb) throw new Error('Storyboard not found');

        const preset = MARVEL_VFX_PRESETS.find((p: any) => p.id === presetId) ?? MARVEL_VFX_PRESETS[0]!;
        const updatedShots: any[] = [];

        for (const scene of sb.scenes || []) {
            for (const shot of scene.shots || []) {
                if (applyToAll || (shotId && shot.id === shotId) || (!shotId && !applyToAll && updatedShots.length === 0)) {
                    const enhanced = MarvelVfxPipeline.applyVfxPresetToShot(shot, presetId);
                    await shotRepository.updateShot(shot.id, {
                        visualPrompt: enhanced.visual_prompt,
                        visual_prompt: enhanced.visual_prompt,
                        lighting: enhanced.lighting_style,
                        metadata: {
                            ...(shot.metadata || {}),
                            vfx_preset_id: preset.id,
                            vfx_preset_name: preset.name,
                            vfx_layers: enhanced.vfx_layers,
                            color_grade_lut: preset.lut,
                            marvel_master_prompt: enhanced.master_prompt
                        }
                    });
                    updatedShots.push({ shotId: shot.id, title: shot.title, preset: preset.name });
                }
            }
        }

        return {
            success: true,
            presetApplied: preset.name,
            totalShotsUpdated: updatedShots.length,
            updatedShots
        };
    }
}

export default new StoryboardFilmSoftwareService();
