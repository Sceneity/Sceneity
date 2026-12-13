export const MARVEL_VFX_PRESETS = [
  { id: 'marvel_blockbuster', name: 'Marvel Blockbuster', lut: 'blockbuster_teal_orange.cube' },
  { id: 'cosmic_imax', name: 'Cosmic IMAX', lut: 'cosmic_anamorphic.cube' },
];

export class MarvelVfxPipeline {
  static applyVfxPresetToShot(shot: Record<string, any>, presetId: string): Record<string, any> {
    const basePrompt = shot.visual_prompt || shot.action || '';
    return {
      visual_prompt: `${basePrompt}, ${presetId} cinematic VFX`,
      lighting_style: shot.lighting || 'cinematic',
      vfx_layers: ['beauty', 'depth', 'atmosphere'],
      master_prompt: `${basePrompt} [Preset: ${presetId}]`,
    };
  }
}
