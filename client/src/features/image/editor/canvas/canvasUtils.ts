import type { EditorAdjustments } from '../store/editorStore';

export type ImageFilterAdjustments = Partial<EditorAdjustments> & {
  useSvgFilter?: boolean;
};

export const getImageFilter = (adjustments: ImageFilterAdjustments = {}): string => {
  const dehaze = adjustments.dehaze ?? 0;
  const clarity = adjustments.clarity ?? 0;

  const dContrast = dehaze > 0 ? dehaze * 0.5 : dehaze * 0.2;
  const dBright = dehaze > 0 ? dehaze * -0.2 : dehaze * 0.5;
  const cContrast = clarity * 0.3;

  const exposure = (adjustments.exposure ?? 0) + 100;
  const brightness = Math.max(0, (adjustments.brightness ?? 0) + 100 + dBright);
  
  const finalBrightness = (exposure / 100) * (brightness / 100) * 100;

  const contrast = Math.min(
    300,
    Math.max(0, (adjustments.contrast ?? 0) + 100 + dContrast + cContrast)
  );

  const saturation = Math.min(
    300,
    Math.max(0, (adjustments.saturation ?? 0) + 100 + (adjustments.vibrance ?? 0) * 0.5)
  );

  const hueDeg = (adjustments.hue ?? 0) * 1.8;

  const svgFilter = adjustments.useSvgFilter ? ' url(#advanced-adjustments)' : '';

  return `brightness(${finalBrightness}%) contrast(${contrast}%) saturate(${saturation}%) hue-rotate(${hueDeg}deg)${svgFilter}`.trim();
};
