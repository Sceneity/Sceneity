import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import axios from 'axios';
import sharp from 'sharp';
import { callAI, callUpscale, callRelightImage, callEditImage, callInpaintImage, callSegmentImage, providers } from '../../../../providers/router.js';
import pool from '../../../../config/db.js';
import crypto from 'crypto';
import { materializeImageUrl } from '../../services/imageUrlStorage.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECTS_DIR = path.resolve(__dirname, '../../../../uploads/image-editor/projects');
const EXPORTS_DIR = path.resolve(__dirname, '../../../../uploads/image-editor/exports');

const getSafeProjectId = (id: any) => String(id || '').replace(/[^a-zA-Z0-9_-]/g, '-');

const extractImageUrl = (value: any) => {
    if (!value) return '';
    if (typeof value === 'string') return value;
    return extractImageUrl(value.url || value.image_url || value.image || value.src || value.output?.[0]);
};

const normalizeImageUrl = (req: any, value: any) => {
    const url = extractImageUrl(value);
    if (!url) return '';
    if (/^(data:|blob:|https?:\/\/)/i.test(url)) return url;

    const origin = process.env.PUBLIC_SERVER_URL || `${req.protocol}://${req.get('host')}`;
    if (url.startsWith('/')) return `${origin}${url}`;
    if (url.startsWith('uploads/')) return `${origin}/${url}`;

    return url;
};

const getImageBuffer = async (req: any, image: any) => {
    const imageUrl = normalizeImageUrl(req, image);

    if (!imageUrl) throw new Error('Image data is required');

    if (imageUrl.startsWith('data:')) {
        const match = imageUrl.match(/^data:image\/[a-zA-Z0-9.+-]+;base64,(.+)$/);
        if (!match || !match[1]) throw new Error('Unsupported image data URL');
        return Buffer.from(match[1], 'base64');
    }


    const response = await axios.get(imageUrl, { responseType: 'arraybuffer', proxy: false });
    return Buffer.from(response.data);
};

const toDataUrl = (buffer: any, mimeType = 'image/png') => `data:${mimeType};base64,${buffer.toString('base64')}`;

const normalizeUpscaleScale = (scale: any) => {
    const numericScale = Number(scale) || 2;
    return Math.max(1, Math.min(4, Math.round(numericScale)));
};

const getConfiguredUpscaleProvider = (requestedProvider: any) => {
    const requested = String(requestedProvider || 'fal').toLowerCase();
    const provider = (providers as Record<string, any>)[requested];

    if (provider?.apiKey && typeof provider.upscaleImage === 'function') {
        return requested;
    }

    return 'sharp';
};

const upscaleWithSharp = async (imageBuffer: any, scale = 2) => {
    const normalizedScale = normalizeUpscaleScale(scale);
    const image = sharp(imageBuffer).rotate();
    const metadata = await image.metadata();
    const width = metadata.width || 1024;
    const height = metadata.height || 1024;
    const maxDimension = 8192;
    const boundedScale = Math.min(normalizedScale, maxDimension / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * boundedScale));
    const targetHeight = Math.max(1, Math.round(height * boundedScale));

    const upscaledBuffer = await image
        .resize(targetWidth, targetHeight, {
            kernel: sharp.kernel.lanczos3,
            fit: 'fill',
        })
        .sharpen()
        .png()
        .toBuffer();

    return toDataUrl(upscaledBuffer, 'image/png');
};

export const editImage = async (req: any, { image, instruction, provider = 'fal' }: any) => {
    if (!instruction) throw new Error('Instruction is required');

    const imageBuffer = await getImageBuffer(req, image);
    const dataUrl = toDataUrl(imageBuffer, image?.mimeType || 'image/png');

    const rawReply = await callEditImage(provider, dataUrl, instruction);
    
    let imageUrl = null;
    if (typeof rawReply === 'string') {
        imageUrl = normalizeImageUrl(req, rawReply);
    } else if (rawReply && rawReply.image) {
        imageUrl = normalizeImageUrl(req, rawReply.image);
    }

    if (!imageUrl) throw new Error('No image was produced. Try rephrasing your instruction.');

    return {
        success: true,
        image: imageUrl,
        provider,
        rawReply: typeof rawReply === 'string' ? rawReply : null,
    };
};

export const inpaintImage = async (req: any, { image, mask, instruction, quality = 'premium', provider = 'fal' }: any) => {
    if (!instruction) throw new Error('Instruction is required');
    if (!mask) throw new Error('Mask image is required');

    const imageBuffer = await getImageBuffer(req, image);
    const dataUrl = toDataUrl(imageBuffer, image?.mimeType || 'image/png');

    const maskBuffer = await getImageBuffer(req, mask);
    const maskDataUrl = toDataUrl(maskBuffer, mask?.mimeType || 'image/png');

    const rawReply = await callInpaintImage(provider, dataUrl, maskDataUrl, instruction, { quality });
    
    let imageUrl = null;
    if (typeof rawReply === 'string') {
        imageUrl = normalizeImageUrl(req, rawReply);
    } else if (rawReply && rawReply.image) {
        imageUrl = normalizeImageUrl(req, rawReply.image);
    }

    if (!imageUrl) throw new Error('No image was produced. Try rephrasing your instruction.');

    return {
        success: true,
        image: imageUrl,
        provider,
        rawReply: typeof rawReply === 'string' ? rawReply : null,
    };
};

export const precisionImage = async (req: any, { image, prompt, strength, provider = 'fal' }: any) => {
    const normalizedPrompt = String(prompt || '').replace(/\s+/g, ' ').trim();
    if (!normalizedPrompt) throw new Error('Prompt is required');
    const numericStrength = Number(strength);
    const normalizedStrength = Math.max(0, Math.min(1, Number.isFinite(numericStrength) ? numericStrength : 0.5));

    const imageBuffer = await getImageBuffer(req, image);
    const dataUrl = toDataUrl(imageBuffer, image?.mimeType || 'image/png');

    const precisionPrompt = [
        normalizedPrompt,
        'Use the source image as the base composition and apply the requested change according to the precision strength.',
    ].join('. ');

    const rawReply = await callEditImage(provider, dataUrl, precisionPrompt, { strength: normalizedStrength });
    
    let imageUrl = null;
    if (typeof rawReply === 'string') {
        imageUrl = normalizeImageUrl(req, rawReply);
    } else if (rawReply && rawReply.image) {
        imageUrl = normalizeImageUrl(req, rawReply.image);
    }

    if (!imageUrl) throw new Error('No image was produced. Try adjusting the prompt or strength.');

    return {
        success: true,
        image: imageUrl,
        provider,
        precision: {
            prompt: normalizedPrompt,
            strength: normalizedStrength,
            provider,
        },
        rawReply: typeof rawReply === 'string' ? rawReply : null,
    };
};

export const upscaleImage = async (req: any, {
    image,
    scale = 2,
    prompt = '',
    creativity = 40,
    resemblance = 80,
    engine = 'automatic',
    hdr = 0,
    fractality = 50,
    provider = 'fal',
}: any) => {
    const imageBuffer = await getImageBuffer(req, image);
    const normalizedScale = normalizeUpscaleScale(scale);
    const dataUrl = toDataUrl(imageBuffer, image?.mimeType || 'image/png');
    const effectiveProvider = getConfiguredUpscaleProvider(provider);

    const upscaleOptions = {
        prompt: String(prompt || '').trim(),
        creativity: Number(creativity) || 40,
        resemblance: Number(resemblance) || 80,
        engine: String(engine || 'automatic'),
        hdr: Number(hdr) || 0,
        fractality: Number(fractality) || 50,
    };

    if (effectiveProvider === 'sharp') {
        return {
            success: true,
            image: await upscaleWithSharp(imageBuffer, normalizedScale),
            scale: normalizedScale,
            provider: 'sharp',
            fallback: true,
        };
    }

    try {
        const rawOutput = await (callUpscale as any)(effectiveProvider, dataUrl, normalizedScale, upscaleOptions);
        const upscaledImage = normalizeImageUrl(req, rawOutput);

        return {
            success: true,
            image: upscaledImage,
            scale: normalizedScale,
            provider: effectiveProvider,
            upscale: upscaleOptions,
        };
    } catch (err: any) {
        console.warn(`[ImageEditor] ${effectiveProvider} upscale failed, falling back to Sharp: ${err.message}`);
        return {
            success: true,
            image: await upscaleWithSharp(imageBuffer, normalizedScale),
            scale: normalizedScale,
            provider: 'sharp',
            fallback: true,
            fallbackReason: err.message,
        };
    }
};

export const relightImage = async (req: any, {
    image,
    angle = 45,
    preset = 'golden_hour',
    intensity = 70,
    color = '#ffa94d',
    prompt = '',
    provider = 'fal',
}: any) => {
    const imageBuffer = await getImageBuffer(req, image);
    const dataUrl = toDataUrl(imageBuffer, image?.mimeType || 'image/png');
    const effectiveProvider = String(provider || 'fal').toLowerCase();

    const relightOptions = {
        angle: Number(angle) || 45,
        preset: String(preset || 'golden_hour'),
        intensity: Number(intensity) || 70,
        color: String(color || '#ffa94d'),
        prompt: String(prompt || '').trim(),
    };

    const rawReply = await callRelightImage(effectiveProvider, dataUrl, relightOptions);

    let imageUrl = null;
    if (typeof rawReply === 'string') {
        imageUrl = rawReply;
    } else if (rawReply && typeof rawReply === 'object') {
        imageUrl = extractImageUrl(rawReply);
    }

    if (!imageUrl) {
        throw new Error('AI provider failed to generate relit image');
    }

    imageUrl = await (materializeImageUrl as any)(req, imageUrl, 'editor-relight');

    return {
        success: true,
        image: imageUrl,
        provider: effectiveProvider,
        relight: relightOptions,
    };
};

const normalizeExpandPadding = (value: any) => Math.max(0, Math.min(2048, Math.round(Number(value) || 0)));

export const expandImage = async (req: any, { image, prompt = '', left = 0, right = 0, top = 0, bottom = 0, provider = 'fal' }: any) => {
    const selectedProvider = String(provider || 'fal').toLowerCase();
    if (selectedProvider !== 'fal') {
        throw new Error('Image expansion is configured to use fal.ai only.');
    }

    const imageBuffer = await getImageBuffer(req, image);
    const source = sharp(imageBuffer).rotate();
    const metadata = await source.metadata();
    const width = metadata.width || 1024;
    const height = metadata.height || 1024;
    const padding = {
        left: normalizeExpandPadding(left),
        right: normalizeExpandPadding(right),
        top: normalizeExpandPadding(top),
        bottom: normalizeExpandPadding(bottom),
    };

    if (!padding.left && !padding.right && !padding.top && !padding.bottom) {
        throw new Error('Expansion padding is required.');
    }

    const sourcePng = await source.png().toBuffer();
    const expandedWidth = width + padding.left + padding.right;
    const expandedHeight = height + padding.top + padding.bottom;

    const expandedBuffer = await sharp({
        create: {
            width: expandedWidth,
            height: expandedHeight,
            channels: 4,
            background: { r: 255, g: 255, b: 255, alpha: 1 },
        },
    })
        .composite([{ input: sourcePng, left: padding.left, top: padding.top }])
        .png()
        .toBuffer();

    const maskSvg = `
        <svg width="${expandedWidth}" height="${expandedHeight}" xmlns="http://www.w3.org/2000/svg">
            <rect width="100%" height="100%" fill="white" />
            <rect x="${padding.left}" y="${padding.top}" width="${width}" height="${height}" fill="black" />
        </svg>`;
    const maskBuffer = await sharp(Buffer.from(maskSvg)).png().toBuffer();
    const instruction = String(prompt || '').trim() || 'extend the image naturally with consistent lighting and perspective';
    const imageUrl = await callInpaintImage('fal', toDataUrl(expandedBuffer), toDataUrl(maskBuffer), instruction);

    return {
        success: true,
        image: normalizeImageUrl(req, imageUrl),
        provider: 'fal',
        padding,
    };
};
export const adjustImage = async (req: any, { image, adjustments = {} }: any) => {
    const imgBuffer = await getImageBuffer(req, image);
    const input = sharp(imgBuffer).rotate();
    const metadata = await input.metadata();
    const width = metadata.width || 1024;
    const height = metadata.height || 1024;
    
    const exposureVal = Number(adjustments.exposure || 0);
    const exposure = (exposureVal + 100) / 100;

    const brightnessVal = Number(adjustments.brightness || 0);
    let brightness = (brightnessVal + 100) / 100;

    const dehaze = Number(adjustments.dehaze || 0);
    const clarity = Number(adjustments.clarity || 0);
    const dContrast = dehaze > 0 ? dehaze * 0.5 : dehaze * 0.2;
    const dBright = dehaze > 0 ? dehaze * -0.2 : dehaze * 0.5;
    const cContrast = clarity * 0.3;

    brightness += (dBright / 100);
    const contrastVal = Number(adjustments.contrast || 0) + dContrast + cContrast;

    const baseSat = Number(adjustments.saturation || 0);
    const vibSat = Number(adjustments.vibrance || 0) * 0.5;
    const saturation = Math.max(0, baseSat + vibSat + 100) / 100;
    
    const w = Number(adjustments.warmth || 0) / 100;
    const t = Number(adjustments.tint || 0) / 100;

    const rScale = 1 + w * 0.2 + t * 0.1;
    const gScale = 1 - t * 0.2;
    const bScale = 1 - w * 0.2 + t * 0.1;
    
    const recombMatrix = [
       [rScale, 0, 0],
       [0, gScale, 0],
       [0, 0, bScale]
    ];

    const hue = Number(adjustments.hue || 0) * 1.8;

    let pipeline = input.recomb(recombMatrix as any).modulate({ 
        brightness: exposure * brightness, 
        saturation,
        hue
    });

    if (contrastVal !== 0) {
        const slope = (contrastVal + 100) / 100;
        pipeline = pipeline.linear(slope, -(128 * slope) + 128);
    }

    const shadowsVal = Number(adjustments.shadows || 0);
    if (shadowsVal !== 0) {
        const gamma = Math.max(0.1, 1 - (shadowsVal / 150));
        pipeline = pipeline.gamma(gamma);
    }

    const highlightsVal = Number(adjustments.highlights || 0);
    const whitesVal = Number(adjustments.whites || 0);
    const blacksVal = Number(adjustments.blacks || 0);
    const fadeVal = Number(adjustments.fade || 0);

    let hIntercept = highlightsVal > 0 ? (highlightsVal / 100) * -50 : 0;
    let hSlope = highlightsVal > 0 ? 1 : 1 + ((highlightsVal / 100) * 0.5);

    hSlope += (whitesVal / 100) * 0.5;
    hIntercept += (blacksVal / 100) * 50;

    hIntercept += (fadeVal / 100) * 75;
    hSlope *= (1 - (fadeVal / 100) * 0.2);

    if (hSlope !== 1 || hIntercept !== 0) {
        pipeline = pipeline.linear(hSlope, hIntercept);
    }

    const sharpnessVal = Number(adjustments.sharpness || 0);
    if (sharpnessVal > 0) {
        pipeline = pipeline.sharpen(sharpnessVal / 20, 1, 2);
    }

    const vignetteVal = Number(adjustments.vignette || 0);
    const grainVal = Number(adjustments.grain || 0);

    if (vignetteVal > 0 || grainVal > 0) {
        const composites: any[] = [];

        if (vignetteVal > 0) {
            const vignetteOpacity = vignetteVal / 120;
            const vignetteSvg = `
            <svg width="${width}" height="${height}">
                <defs>
                    <radialGradient id="grad" cx="50%" cy="50%" r="75%">
                        <stop offset="50%" stop-color="black" stop-opacity="0" />
                        <stop offset="100%" stop-color="black" stop-opacity="${vignetteOpacity}" />
                    </radialGradient>
                </defs>
                <rect width="100%" height="100%" fill="url(#grad)" />
            </svg>`;
            composites.push({
                input: Buffer.from(vignetteSvg),
                blend: 'multiply'
            });
        }

        if (grainVal > 0) {
            const grainOpacity = grainVal / 200;
            const grainSvg = `
            <svg width="${width}" height="${height}">
                <filter id="noise">
                    <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" />
                    <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${grainOpacity} 0" />
                </filter>
                <rect width="100%" height="100%" filter="url(#noise)" />
            </svg>`;
            composites.push({
                input: Buffer.from(grainSvg),
                blend: 'overlay'
            });
        }

        pipeline = pipeline.composite(composites);
    }

    const buffer = await pipeline.png().toBuffer();

    return {
        success: true,
        image: toDataUrl(buffer),
        adjustments,
    };
};

export const autoAdjustImage = async (req: any, { image, provider = 'gemini-2.0-flash-exp' }: any) => {
    const imageBuffer = await getImageBuffer(req, image);
    const images = [{
        data: imageBuffer.toString('base64'),
        mimeType: image?.mimeType || 'image/png',
    }];

    const prompt = `Analyze this image and return a JSON object with optimal values for exposure, brightness, contrast, highlights, shadows, whites, blacks, saturation, vibrance, warmth, tint, hue, clarity, sharpness, dehaze, vignette, grain, and fade to make it look professional. 
Constraints:
- exposure, brightness, contrast, highlights, shadows, whites, blacks, saturation, vibrance, warmth, tint, hue, clarity, dehaze: -100 to 100 (default 0)
- sharpness, vignette, grain, fade: 0 to 100 (default 0)

Return ONLY valid JSON. Do not include markdown formatting, backticks, or any other text.
Example: {"exposure": 2, "brightness": 5, "contrast": 10, "highlights": -10, "shadows": 15, "whites": 5, "blacks": -5, "saturation": 15, "vibrance": 10, "warmth": -10, "tint": 0, "hue": 0, "clarity": 15, "sharpness": 10, "dehaze": 5, "vignette": 10, "grain": 5, "fade": 0}`;

    const rawReply = await callAI(provider, prompt, {}, images);
    
    let parsedAdjustments = null;
    try {
        let jsonStr = '';
        const match = typeof rawReply === 'string' ? rawReply.match(/\{[\s\S]*\}/) : null;
        if (match) {
            jsonStr = match[0];
        } else {
            jsonStr = typeof rawReply === 'string' ? rawReply.replace(/```json/gi, '').replace(/```/g, '').trim() : '';
        }
        parsedAdjustments = JSON.parse(jsonStr);
    } catch (err) {
        console.error('Failed to parse AI response for adjustments:', rawReply);
        throw new Error('AI returned an invalid format for auto adjustments.');
    }

    return {
        success: true,
        adjustments: {
            exposure: Math.max(-100, Math.min(100, parsedAdjustments.exposure ?? 0)),
            brightness: Math.max(-100, Math.min(100, parsedAdjustments.brightness ?? 0)),
            contrast: Math.max(-100, Math.min(100, parsedAdjustments.contrast ?? 0)),
            highlights: Math.max(-100, Math.min(100, parsedAdjustments.highlights ?? 0)),
            shadows: Math.max(-100, Math.min(100, parsedAdjustments.shadows ?? 0)),
            whites: Math.max(-100, Math.min(100, parsedAdjustments.whites ?? 0)),
            blacks: Math.max(-100, Math.min(100, parsedAdjustments.blacks ?? 0)),
            saturation: Math.max(-100, Math.min(100, parsedAdjustments.saturation ?? 0)),
            vibrance: Math.max(-100, Math.min(100, parsedAdjustments.vibrance ?? 0)),
            warmth: Math.max(-100, Math.min(100, parsedAdjustments.warmth ?? 0)),
            tint: Math.max(-100, Math.min(100, parsedAdjustments.tint ?? 0)),
            hue: Math.max(-100, Math.min(100, parsedAdjustments.hue ?? 0)),
            clarity: Math.max(-100, Math.min(100, parsedAdjustments.clarity ?? 0)),
            sharpness: Math.max(0, Math.min(100, parsedAdjustments.sharpness ?? 0)),
            dehaze: Math.max(-100, Math.min(100, parsedAdjustments.dehaze ?? 0)),
            vignette: Math.max(0, Math.min(100, parsedAdjustments.vignette ?? 0)),
            grain: Math.max(0, Math.min(100, parsedAdjustments.grain ?? 0)),
            fade: Math.max(0, Math.min(100, parsedAdjustments.fade ?? 0)),
        },
        provider,
    };
};

export const removeBackground = async (req: any, { image, provider = 'fal' }: any) => {
    const selectedProvider = String(provider || 'fal').toLowerCase();
    if (selectedProvider !== 'fal') {
        throw new Error('Background removal is configured to use fal.ai only.');
    }

    if (!providers.fal?.apiKey || typeof providers.fal.removeBackground !== 'function') {
        throw new Error('Fal.ai background removal provider is not configured.');
    }

    const imageBuffer = await getImageBuffer(req, image);
    const dataUrl = toDataUrl(imageBuffer, image?.mimeType || 'image/png');
    const imageUrl = await providers.fal.removeBackground(dataUrl);

    return {
        success: true,
        image: normalizeImageUrl(req, imageUrl),
        provider: 'fal',
    };
};

const generateHeuristicMask = async (imageBuffer: any, target = 'subject', points: any = null) => {
    const meta = await sharp(imageBuffer).metadata();
    const width = meta.width || 1024;
    const height = meta.height || 1024;

    let svgShapes = '';

    if (points && Array.isArray(points) && points.length > 0) {
        const p = points[0];
        const px = p.x <= 1 ? p.x * width : p.x;
        const py = p.y <= 1 ? p.y * height : p.y;
        const radius = Math.min(width, height) * 0.18;
        svgShapes = `<circle cx="${px}" cy="${py}" r="${radius}" fill="white" filter="url(#blur)" />`;
    } else {
        switch (String(target).toLowerCase()) {
            case 'face': {
                const cx = width * 0.5;
                const cy = height * 0.35;
                const rx = width * 0.18;
                const ry = height * 0.20;
                svgShapes = `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="white" filter="url(#blur)" />`;
                break;
            }
            case 'hair': {
                const cx = width * 0.5;
                const cy = height * 0.22;
                const rx = width * 0.24;
                const ry = height * 0.15;
                svgShapes = `
                    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="white" filter="url(#blur)" />
                    <rect x="${width * 0.28}" y="${height * 0.18}" width="${width * 0.44}" height="${height * 0.22}" rx="${width * 0.1}" fill="white" filter="url(#blur)" />
                `;
                break;
            }
            case 'clothing': {
                const top = height * 0.46;
                const bodyW = width * 0.55;
                const bodyH = height * 0.45;
                const x = (width - bodyW) / 2;
                svgShapes = `
                    <path d="M ${x + bodyW * 0.2} ${top} L ${x + bodyW * 0.8} ${top} L ${x + bodyW} ${top + bodyH} L ${x} ${top + bodyH} Z" fill="white" filter="url(#blur)" />
                    <rect x="${x}" y="${top + height * 0.05}" width="${bodyW}" height="${bodyH * 0.9}" rx="20" fill="white" filter="url(#blur)" />
                `;
                break;
            }
            case 'background': {
                const cx = width * 0.5;
                const cy = height * 0.52;
                const rx = width * 0.32;
                const ry = height * 0.42;
                svgShapes = `
                    <mask id="bg-cutout">
                        <rect width="100%" height="100%" fill="white" />
                        <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="black" filter="url(#blur)" />
                    </mask>
                    <rect width="100%" height="100%" fill="white" mask="url(#bg-cutout)" />
                `;
                break;
            }
            case 'subject':
            default: {
                const cx = width * 0.5;
                const headCy = height * 0.32;
                const headRx = width * 0.20;
                const headRy = height * 0.20;
                const torsoTop = height * 0.46;
                const torsoW = width * 0.52;
                const torsoH = height * 0.48;
                svgShapes = `
                    <ellipse cx="${cx}" cy="${headCy}" rx="${headRx}" ry="${headRy}" fill="white" filter="url(#blur)" />
                    <rect x="${(width - torsoW) / 2}" y="${torsoTop}" width="${torsoW}" height="${torsoH}" rx="${width * 0.08}" fill="white" filter="url(#blur)" />
                `;
                break;
            }
        }
    }

    const svg = `
        <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <filter id="blur" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="${Math.max(4, Math.round(width * 0.012))}" />
                </filter>
            </defs>
            <rect width="100%" height="100%" fill="black" />
            ${svgShapes}
        </svg>
    `;

    const maskBuffer = await sharp(Buffer.from(svg))
        .resize(width, height)
        .png()
        .toBuffer();

    return toDataUrl(maskBuffer, 'image/png');
};

export const segmentImage = async (req: any, { image, target = 'subject', prompt = '', points = null, box = null, provider = 'fal' }: any) => {
    const imageBuffer = await getImageBuffer(req, image);
    const dataUrl = toDataUrl(imageBuffer, image?.mimeType || 'image/png');

    let maskUrl = null;
    let usedProvider = 'heuristic';

    if (providers.fal?.apiKey && typeof providers.fal.segmentImage === 'function') {
        try {
            const resultUrl = await providers.fal.segmentImage(dataUrl, { target, prompt, points, box });
            if (resultUrl) {
                maskUrl = normalizeImageUrl(req, resultUrl);
                usedProvider = 'fal';
            }
        } catch (apiErr: any) {
            console.warn('[imageEditorService] Fal segmentation failed, using high-quality local fallback:', apiErr.message);
        }
    }

    if (!maskUrl) {
        maskUrl = await generateHeuristicMask(imageBuffer, target, points);
    }

    return {
        success: true,
        mask: maskUrl,
        target,
        provider: usedProvider,
    };
};

export const styleTransferImage = async (req: any, { image, prompt, strength, provider = 'fal' }: any) => {
    const selectedProvider = String(provider || 'fal').toLowerCase();
    if (selectedProvider !== 'fal') {
        throw new Error('Style transfer is configured to use fal.ai only.');
    }

    if (!providers.fal?.apiKey || typeof providers.fal.styleTransfer !== 'function') {
        throw new Error('Fal.ai style transfer provider is not configured.');
    }

    const normalizedPrompt = String(prompt || '').trim();
    if (!normalizedPrompt) throw new Error('Style prompt is required');

    const imageBuffer = await getImageBuffer(req, image);
    const dataUrl = toDataUrl(imageBuffer, image?.mimeType || 'image/png');
    const imageUrl = await providers.fal.styleTransfer(dataUrl, normalizedPrompt, { strength });

    return {
        success: true,
        image: normalizeImageUrl(req, imageUrl),
        provider: 'fal',
    };
};

export const faceEnhanceImage = async (req: any, { image, provider = 'fal' }: any) => {
    const selectedProvider = String(provider || 'fal').toLowerCase();
    if (selectedProvider !== 'fal') {
        throw new Error('Face enhancement is configured to use fal.ai only.');
    }

    if (!providers.fal?.apiKey || typeof providers.fal.faceEnhance !== 'function') {
        throw new Error('Fal.ai face enhancement provider is not configured.');
    }

    const imageBuffer = await getImageBuffer(req, image);
    const dataUrl = toDataUrl(imageBuffer, image?.mimeType || 'image/png');
    const imageUrl = await providers.fal.faceEnhance(dataUrl);

    return {
        success: true,
        image: normalizeImageUrl(req, imageUrl),
        provider: 'fal',
    };
};

export const colorizeImage = async (req: any, { image, provider = 'fal' }: any) => {
    const selectedProvider = String(provider || 'fal').toLowerCase();
    if (selectedProvider !== 'fal') {
        throw new Error('Colorization is configured to use fal.ai only.');
    }

    if (!providers.fal?.apiKey || typeof providers.fal.colorize !== 'function') {
        throw new Error('Fal.ai colorization provider is not configured.');
    }

    const imageBuffer = await getImageBuffer(req, image);
    const dataUrl = toDataUrl(imageBuffer, image?.mimeType || 'image/png');
    const imageUrl = await providers.fal.colorize(dataUrl);

    return {
        success: true,
        image: normalizeImageUrl(req, imageUrl),
        provider: 'fal',
    };
};

export const colorBackgroundImage = async (req: any, { image, color = '#ffffff', provider = 'fal' }: any) => {
    const bgRemoval = await removeBackground(req, { image, provider: 'fal' });
    if (!bgRemoval?.success || !bgRemoval.image) {
        throw new Error('Could not isolate subject for backdrop compositing');
    }

    const cutoutBuffer = await getImageBuffer(req, bgRemoval.image);
    const cutoutSharp = sharp(cutoutBuffer).rotate();
    const metadata = await cutoutSharp.metadata();
    const width = metadata.width || 1024;
    const height = metadata.height || 1024;

    const hex = String(color || '#ffffff').trim();
    const rgb = sharp({
        create: {
            width,
            height,
            channels: 4,
            background: hex.startsWith('#') ? hex : `#${hex}`,
        }
    });

    const compositedBuffer = await rgb
        .composite([{ input: cutoutBuffer, top: 0, left: 0 }])
        .png()
        .toBuffer();

    return {
        success: true,
        image: toDataUrl(compositedBuffer, 'image/png'),
        provider: 'fal',
        color: hex,
    };
};

export const saveProject = async (req: any, project: any) => {
    await fs.mkdir(PROJECTS_DIR, { recursive: true });
    await fs.mkdir(EXPORTS_DIR, { recursive: true });

    const id = project.id || `image-project-${Date.now()}`;
    let thumbnailUrl = null;

    if (project.exportedImage && project.exportedImage.startsWith('data:image/')) {
        const match = project.exportedImage.match(/^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/);
        if (match) {
            const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
            const buffer = Buffer.from(match[2], 'base64');
            const filename = `${String(id).replace(/[^a-zA-Z0-9_-]/g, '-')}.${ext}`;
            const filePath = path.join(EXPORTS_DIR, filename);
            await fs.writeFile(filePath, buffer);
            thumbnailUrl = `/uploads/image-editor/exports/${filename}`;
        }
    }

    const { exportedImage, ...projectDataToSave } = project;

    const savedProject = {
        ...projectDataToSave,
        id,
        viewport: {
            zoom: Number(project.viewport?.zoom || 1),
            x: Number(project.viewport?.x || 0),
            y: Number(project.viewport?.y || 0),
        },
        updatedAt: new Date().toISOString(),
    };

    const safeId = getSafeProjectId(id);
    await fs.writeFile(
        path.join(PROJECTS_DIR, `${safeId}.json`),
        JSON.stringify(savedProject, null, 2),
    );

    const userId = req?.user?.id || null;
    const projectName = project.title || 'Untitled Project';

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    const dbId = uuidRegex.test(safeId) ? safeId : crypto.randomUUID();

    try {
        const query = `
            INSERT INTO editor_projects (id, user_id, name, image_info, thumbnail_url, updated_at)
            VALUES ($1, $2, $3, $4, $5, NOW())
            ON CONFLICT (id) DO UPDATE SET
                user_id = COALESCE(EXCLUDED.user_id, editor_projects.user_id),
                name = EXCLUDED.name,
                image_info = EXCLUDED.image_info,
                thumbnail_url = COALESCE(EXCLUDED.thumbnail_url, editor_projects.thumbnail_url),
                updated_at = NOW()
            RETURNING *;
        `;

        const values = [
            dbId,
            userId,
            projectName,
            JSON.stringify(savedProject),
            thumbnailUrl
        ];
        await pool.query(query, values);
    } catch (err: any) {
        console.error('Failed to save image project to PostgreSQL:', err.message);
    }

    return {
        success: true,
        project: {
            ...savedProject,
            thumbnailUrl
        },
    };
};

export const getProject = async (req: any, id: any) => {
    const safeId = getSafeProjectId(id);
    if (!safeId) throw new Error('Project id is required');

    try {
        const filePath = path.join(PROJECTS_DIR, `${safeId}.json`);
        const file = await fs.readFile(filePath, 'utf8');
        const project = JSON.parse(file);

        return {
            success: true,
            project: {
                ...project,
                id: project.id || id,
                src: normalizeImageUrl(req, project.src || project.image || project.image_url),
            },
        };
    } catch (err: any) {
        if (err.code !== 'ENOENT') throw err;
    }

    try {
        const { rows } = await pool.query(
            `SELECT id, name, image_info, thumbnail_url, updated_at
             FROM editor_projects
             WHERE id::text = $1 OR image_info->>'id' = $1
             ORDER BY updated_at DESC
             LIMIT 1`,
            [id],
        );

        if (rows.length) {
            const row = rows[0];
            const imageInfo = typeof row.image_info === 'string' ? JSON.parse(row.image_info) : row.image_info;
            const project = imageInfo || {};

            return {
                success: true,
                project: {
                    ...project,
                    id: project.id || row.id,
                    title: project.title || row.name,
                    src: normalizeImageUrl(req, project.src || project.image || project.image_url || row.thumbnail_url),
                    thumbnailUrl: normalizeImageUrl(req, row.thumbnail_url),
                    updatedAt: row.updated_at,
                },
            };
        }
    } catch (err: any) {
        console.error('Failed to load image project from PostgreSQL:', err.message);
    }

    throw new Error('Image editor project not found');
};

export const getGeneratedProjects = async (req: any, { limit = 8 }: Record<string, any> = {}) => {
    const safeLimit = Math.max(1, Math.min(Number(limit) || 8, 24));
    const userId = req?.user?.id || null;

    try {
        const query = userId
            ? `SELECT id, prompt, provider, image_url, created_at
               FROM image_generations
               WHERE user_id = $1
               ORDER BY created_at DESC
               LIMIT $2`
            : `SELECT id, prompt, provider, image_url, created_at
               FROM image_generations
               ORDER BY created_at DESC
               LIMIT $1`;

        const values = userId ? [userId, safeLimit] : [safeLimit];
        const { rows } = await pool.query(query, values);

        const projects = await Promise.all(rows.map(async (row) => ({
            id: `generated-${row.id}`,
            imageGenerationId: row.id,
            title: row.prompt || 'Generated image',
            prompt: row.prompt,
            provider: row.provider,
            src: await materializeImageUrl(req, row.image_url, {
                pool,
                table: 'image_generations',
                id: row.id,
                idHint: row.id,
            }),
            createdAt: row.created_at,
            source: 'generated',
        })));

        return {
            success: true,
            projects: projects.filter((project) => project.src),
        };
    } catch (err: any) {
        console.error('Failed to load generated image projects from PostgreSQL:', err.message);
        return {
            success: true,
            projects: [],
        };
    }
};

export const deleteProject = async (req: any, id: any) => {
    const safeId = getSafeProjectId(id);
    if (!safeId) throw new Error('Project id is required');

    let fileDeleted = false;
    try {
        await fs.unlink(path.join(PROJECTS_DIR, `${safeId}.json`));
        fileDeleted = true;
    } catch (err: any) {
        if (err.code !== 'ENOENT') throw err;
    }

    let exportsDeleted = 0;
    try {
        await fs.mkdir(EXPORTS_DIR, { recursive: true });
        const exportFiles = await fs.readdir(EXPORTS_DIR);
        await Promise.all(exportFiles
            .filter((file) => file.startsWith(`${safeId}.`))
            .map(async (file) => {
                await fs.unlink(path.join(EXPORTS_DIR, file));
                exportsDeleted += 1;
            }));
    } catch (err: any) {
        console.error('Failed to delete image project exports:', err.message);
    }

    let databaseDeleted = 0;
    try {
        const { rowCount } = await pool.query(
            `DELETE FROM editor_projects
             WHERE id::text = $1 OR image_info->>'id' = $1`,
            [id],
        );
        databaseDeleted = rowCount ?? 0;
    } catch (err: any) {
        console.error('Failed to delete image project from PostgreSQL:', err.message);
    }

    return {
        success: true,
        deleted: fileDeleted || databaseDeleted > 0,
        fileDeleted,
        exportsDeleted,
        databaseDeleted,
    };
};

export const deleteAllProjects = async () => {
    await fs.mkdir(PROJECTS_DIR, { recursive: true });
    await fs.mkdir(EXPORTS_DIR, { recursive: true });

    let fileDeleted = 0;
    const files = await fs.readdir(PROJECTS_DIR);
    await Promise.all(files
        .filter((file) => file.endsWith('.json'))
        .map(async (file) => {
            await fs.unlink(path.join(PROJECTS_DIR, file));
            fileDeleted += 1;
        }));

    let exportsDeleted = 0;
    const exportFiles = await fs.readdir(EXPORTS_DIR);
    await Promise.all(exportFiles.map(async (file) => {
        await fs.unlink(path.join(EXPORTS_DIR, file));
        exportsDeleted += 1;
    }));

    let databaseDeleted = 0;
    try {
        const { rowCount } = await pool.query('DELETE FROM editor_projects');
        databaseDeleted = rowCount ?? 0;
    } catch (err: any) {
        console.error('Failed to delete image projects from PostgreSQL:', err.message);
    }

    return {
        success: true,
        fileDeleted,
        exportsDeleted,
        databaseDeleted,
    };
};












