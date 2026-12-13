import { STYLE_REFERENCE_PROMPT_INSTRUCTION } from './styleReference.js';

export const STYLE_MAP = {
    'photorealistic': 'hyper-realistic photograph, 8K, ultra detailed, cinematic lighting',
    'digital-art': 'digital artwork, vibrant colors, clean lines, artstation trending',
    'oil-painting': 'oil painting on canvas, visible brushstrokes, rich textures, museum quality',
    'watercolor': 'watercolor painting, soft edges, flowing pigments, paper texture',
    'anime': 'anime illustration, cel-shaded, vibrant anime style, high quality anime',
    'sketch': 'pencil sketch, detailed line work, artistic graphite drawing',
    'cyberpunk': 'cyberpunk aesthetic, neon lights, futuristic, dark atmosphere, rain reflections',
    '3d-render': '3D render, volumetric lighting, octane render, realistic materials, C4D',
    'pixel-art': 'pixel art style, retro 16-bit graphics, clean pixels',
    'minimalist': 'minimalist design, clean, simple shapes, negative space, modern',
    'fantasy': 'fantasy art, magical, ethereal lighting, epic scene, detailed',
    'vintage': 'vintage photograph, film grain, faded colors, retro 1970s',
    'pop-art': 'pop art style, bold colors, halftone pattern, Roy Lichtenstein',
    'surreal': 'surrealist art, dreamlike, impossible geometry, Salvador Dali inspired',
    'isometric': 'isometric illustration, flat design, geometric, clean vector',
    'cinematic': 'cinematic photography, dramatic lighting, 35mm film, bokeh',
};

export const buildEnhancedPrompt = ({
    prompt, style, character, element, colour, effect, tune, numericStrength, styleReference, negativePrompt
}: any) => {
    let enhancedPrompt = prompt;
    if (style && style !== 'none') {
        const styles = STYLE_MAP as Record<string, string>;
        if (styles[style]) {
            enhancedPrompt += `, ${styles[style]}`;
        } else {
            enhancedPrompt += `, in ${style.replaceAll('-', ' ')} style`;
        }
    }

    if (character && character !== 'none') {
        enhancedPrompt += `, featuring a ${character.replaceAll('-', ' ')}`;
    }

    if (element && element !== 'none') {
        enhancedPrompt += `, with ${element.replaceAll('-', ' ')} elements`;
    }

    if (colour && colour !== 'none') {
        enhancedPrompt += `, color palette: ${colour.replaceAll('-', ' ')}`;
    }

    if (effect && effect !== 'none') {
        enhancedPrompt += `, with ${effect.replaceAll('-', ' ')} effect`;
    }

    if (tune) {
        const tuneList = Array.isArray(tune) ? tune : String(tune).split(',').map(t => t.trim()).filter(Boolean);
        if (tuneList.length > 0) {
            enhancedPrompt += `, tune accents: ${tuneList.join(', ')}`;
        }
    }

    if (numericStrength >= 0.85) {
        enhancedPrompt += ` (high precision detail adherence, exact style execution)`;
    }
    
    if (styleReference) {
        enhancedPrompt += STYLE_REFERENCE_PROMPT_INSTRUCTION;
    }

    if (negativePrompt) {
        enhancedPrompt += `. Avoid: ${negativePrompt}`;
    }

    return enhancedPrompt;
};
