export const RANDOM_PROMPTS = [
    'A majestic silver fox sitting atop a snow-dusted ancient moss stone, soft bioluminescent aurora borealis in the night sky, cinematic bokeh, 8k resolution',
    'Futuristic Tokyo alley in neon rain, reflective puddles, holographic ramen shop signs, moody atmosphere, ultra detailed 35mm photography',
    'An ethereal glass greenhouse suspended over a misty alpine lake, glowing tropical plants inside, warm interior light contrasting cold twilight, photorealistic',
    'Steampunk pocket watch intricately unwound with tiny glowing gears and miniature clockwork city inside, macro photography, shallow depth of field',
    'A cyberpunk samurai standing in front of a giant digital billboard, iridescent rain reflections, crimson and cyan volumetric fog, dynamic angle',
    'Whimsical treehouse library nestled inside an enormous ancient glowing oak, floating lantern lights, cozy books, fantasy concept art',
    'Hyper-detailed portrait of an elderly astronaut looking through a visor at an emerald nebula, reflective gold helmet, cinematic lighting, 8k',
    'A tranquil Japanese zen garden surrounded by cherry blossoms falling into a koi pond, soft morning mist, golden hour lighting, cinematic realism',
    'A futuristic electric sports car speeding through a glowing neon tunnel, motion blur, sleek aerodynamic curves, octane render, 4k wallpaper',
    'Cozy cabin interior during a heavy blizzard, warm crackling fireplace, steaming mug of coffee on rustic wooden table, soft window glow',
    'A mythical dragon coiled peacefully atop a crystalline mountain peak at sunrise, prismatic crystal reflections, epic fantasy painting',
    'Minimalist architectural villa on a cliff overlooking the Mediterranean sea at sunset, clean brutalist concrete lines, infinity pool, luxury editorial photography'
];

export const PROMPT_MODIFIERS = [
    {
        category: 'Lighting',
        options: [
            { id: 'cinematic-lighting', label: 'Cinematic Lighting', value: 'cinematic lighting, dramatic shadows' },
            { id: 'golden-hour', label: 'Golden Hour', value: 'warm golden hour sun, soft glow' },
            { id: 'studio-softbox', label: 'Studio Softbox', value: 'clean studio softbox lighting, high key' },
            { id: 'neon-glow', label: 'Neon Glow', value: 'vibrant neon rim light, cyberpunk glow' },
            { id: 'volumetric-fog', label: 'Volumetric Rays', value: 'volumetric god rays, atmospheric fog' },
            { id: 'moody-noir', label: 'Moody Noir', value: 'chiaroscuro shadows, high contrast, moody low key' }
        ]
    },
    {
        category: 'Camera & Lens',
        options: [
            { id: 'wide-angle', label: 'Wide Angle', value: 'wide angle perspective, expansive view' },
            { id: 'macro-shot', label: 'Macro 100mm', value: 'macro lens 100mm, extreme close-up, razor sharp details' },
            { id: 'portrait-bokeh', label: '85mm f/1.4 Bokeh', value: '85mm portrait lens, shallow depth of field, creamy bokeh' },
            { id: 'drone-aerial', label: 'Aerial Drone', value: 'bird-eye aerial drone view, high vantage point' },
            { id: 'action-dynamic', label: 'Dynamic Angle', value: 'dynamic low angle, dutch tilt, energetic framing' }
        ]
    },
    {
        category: 'Mood & Texture',
        options: [
            { id: 'ultra-detailed', label: 'Ultra Detailed 8K', value: '8K UHD, intricate textures, masterpiece quality' },
            { id: 'dreamy-ethereal', label: 'Dreamy & Ethereal', value: 'dreamy ethereal atmosphere, soft bloom, magical ambience' },
            { id: 'film-grain', label: '35mm Film Grain', value: 'authentic 35mm film grain, vintage color science, Kodachrome' },
            { id: 'clean-minimal', label: 'Clean & Minimal', value: 'minimalist composition, clean negative space, modern aesthetic' },
            { id: 'epic-scale', label: 'Epic Scale', value: 'breathtaking epic scale, grandiose vista, awe-inspiring' }
        ]
    }
];

export const STYLE_CHIPS = [
    { id: 'none', label: 'Default', icon: '✨' },
    { id: 'photorealistic', label: 'Photoreal', icon: '📷' },
    { id: 'anime', label: 'Anime', icon: '🌸' },
    { id: 'cinematic', label: 'Cinematic', icon: '🎬' },
    { id: '3d-render', label: '3D Render', icon: '🧊' },
    { id: 'cyberpunk', label: 'Cyberpunk', icon: '⚡' },
    { id: 'watercolor', label: 'Watercolor', icon: '🎨' },
    { id: 'fantasy', label: 'Fantasy', icon: '🐉' },
    { id: 'digital-art', label: 'Digital Art', icon: '🖌️' },
    { id: 'pixel-art', label: 'Pixel Art', icon: '👾' },
    { id: 'minimalist', label: 'Minimalist', icon: '📐' },
    { id: 'vintage', label: 'Vintage', icon: '🎞️' }
];

export const enhancePrompt = (originalPrompt: string, _currentStyle = 'none'): string => {
    if (!originalPrompt || !originalPrompt.trim()) return '';

    const trimmed = originalPrompt.trim().replace(/[.,;]+$/, '');
    
    // Add lighting, texture, and visual composition enhancers based on intent
    const enhancements = [
        'intricate textures',
        'hyper-detailed',
        'volumetric atmospheric lighting',
        '8k resolution',
        'cinematic framing',
        'subtle subsurface scattering'
    ];

    // Filter out items already in the prompt
    const toAdd = enhancements.filter(enh => !trimmed.toLowerCase().includes(enh.toLowerCase()));
    const selectedEnhancers = toAdd.slice(0, 3).join(', ');

    return `${trimmed}, ${selectedEnhancers}`;
};
