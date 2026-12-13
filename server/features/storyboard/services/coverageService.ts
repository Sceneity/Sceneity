import storyboardRepository from '../repositories/storyboardRepository.js';
import continuityService from '../continuity/continuityService.js';

export class CoverageService {
    /**
     * Comprehensive Production Readiness & Script Coverage Audit
     */
    async auditProjectCoverage(storyboardId: any) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId);
        if (!sb) throw new Error('Storyboard not found');

        const scenes = sb.scenes || [];
        const allShots: any[] = [];
        for (const sc of scenes) {
            for (const sh of sc.shots || []) {
                allShots.push({ ...sh, sceneNumber: sc.scene_number });
            }
        }

        const totalScenes = scenes.length;
        const totalShots = allShots.length;

        // 1. Asset coverage metrics
        const shotsWithVisuals = allShots.filter(sh => 
            sh.image_url || sh.video_url || sh.metadata?.imageUrl || sh.metadata?.videoUrl || (sh.linked_assets && sh.linked_assets.length > 0)
        );
        const missingVisualShots = allShots.filter(sh => !shotsWithVisuals.includes(sh));

        const dialogueShots = allShots.filter(sh => (sh.dialogue && sh.dialogue.trim().length > 0) || (sh.voiceover_text && sh.voiceover_text.trim().length > 0));
        const audioTakesShots = allShots.filter(sh => sh.audio_asset_id || (sh.linked_assets && sh.linked_assets.some((a: any) => a.role === 'voiceover' || a.role === 'dialogue')));
        const missingAudioShots = dialogueShots.filter(sh => !audioTakesShots.includes(sh));

        // 2. Runtime metrics
        let totalRuntimeSeconds = 0;
        allShots.forEach(sh => {
            totalRuntimeSeconds += parseFloat(sh.duration) || 3.0;
        });
        const targetRuntimeSeconds = parseFloat(sb.target_runtime) || 60.0;

        // 3. Continuity check
        let continuityAudit = { score: 100, issues: [] };
        try {
            continuityAudit = await (continuityService as any).runFullAudit(storyboardId);
        } catch (e: any) {
            console.warn('[CoverageService] Continuity check skipped or failed:', e.message);
        }

        // 4. Calculate Production Readiness Score (0-100%)
        let score = 0;
        if (totalScenes > 0) score += 20;
        if (totalShots > 0) score += 20;
        if (totalShots > 0) {
            const visualRatio = shotsWithVisuals.length / totalShots;
            score += Math.round(visualRatio * 35);
        }
        if (continuityAudit.score) {
            score += Math.round((continuityAudit.score / 100) * 15);
        }
        if (dialogueShots.length === 0 || audioTakesShots.length > 0) {
            score += 10;
        }

        score = Math.min(100, Math.max(0, score));

        // 5. Actionable Director Suggestions
        const suggestions: any[] = [];
        if (totalScenes === 0) {
            suggestions.push({
                type: 'critical',
                message: 'No scenes created. Write or import a screenplay in Script Studio to generate your initial scenes.'
            });
        }
        if (totalShots === 0 && totalScenes > 0) {
            suggestions.push({
                type: 'critical',
                message: 'Scenes have no shot plans. Use "Generate Shot Plan" on each scene to create camera coverage.'
            });
        }
        if (missingVisualShots.length > 0) {
            suggestions.push({
                type: 'warning',
                message: `${missingVisualShots.length} shot${missingVisualShots.length === 1 ? '' : 's'} lack visual storyboard frames. Launch Batch Generation to render visuals.`
            });
        }
        if (missingAudioShots.length > 0) {
            suggestions.push({
                type: 'info',
                message: `${missingAudioShots.length} dialogue line${missingAudioShots.length === 1 ? '' : 's'} lack voiceover takes. Generate synthesized speech via ElevenLabs.`
            });
        }
        if (continuityAudit.issues && continuityAudit.issues.length > 0) {
            suggestions.push({
                type: 'warning',
                message: `${continuityAudit.issues.length} continuity break${continuityAudit.issues.length === 1 ? '' : 's'} detected across scenes. Run 1-click Auto-Fix to calibrate.`
            });
        }
        if (suggestions.length === 0) {
            suggestions.push({
                type: 'success',
                message: 'All scenes, shots, and media assets are in sync. Ready for animatic export and timeline assembly.'
            });
        }

        // 6. Production Status Assessment
        let recommendedStatus = 'DRAFT';
        if (totalScenes > 0 && sb.logline) recommendedStatus = 'SCRIPT_READY';
        if (totalShots > 0) recommendedStatus = 'SHOT_PLAN_READY';
        if (shotsWithVisuals.length === totalShots && totalShots > 0) recommendedStatus = 'STORYBOARD_READY';
        if (shotsWithVisuals.length === totalShots && continuityAudit.issues.length === 0 && totalShots > 0) recommendedStatus = 'CONTINUITY_APPROVED';
        if (score >= 90) recommendedStatus = 'ANIMATIC_READY';

        return {
            storyboardId,
            productionStatus: sb.production_status || 'DRAFT',
            recommendedStatus,
            readinessScore: score,
            metrics: {
                totalScenes,
                totalShots,
                shotsWithVisuals: shotsWithVisuals.length,
                missingVisualShots: missingVisualShots.length,
                dialogueShots: dialogueShots.length,
                audioTakesShots: audioTakesShots.length,
                missingAudioShots: missingAudioShots.length,
                totalRuntimeSeconds,
                targetRuntimeSeconds,
                continuityScore: continuityAudit.score ?? 100,
                continuityIssuesCount: continuityAudit.issues?.length || 0
            },
            suggestions
        };
    }
}

export default new CoverageService();
