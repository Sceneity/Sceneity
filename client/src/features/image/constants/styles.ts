export const STYLE_PRESETS = [
    {
        id: 'pastel-cartoon',
        name: 'Pastel Cartoon',
        category: 'Illustration',
        tag: '#pastelcartoon',
        thumbnail: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&auto=format&fit=crop&q=80',
        referenceUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80',
        description: 'Soft pastel cartoon illustration with gentle palettes and smooth outlines'
    },
    {
        id: 'dreamy-anime',
        name: 'Dreamy Anime',
        category: 'Anime',
        tag: '#dreamyanime',
        thumbnail: 'https://images.unsplash.com/photo-1578632289114-281cbd6462d4?w=400&auto=format&fit=crop&q=80',
        referenceUrl: 'https://images.unsplash.com/photo-1578632289114-281cbd6462d4?w=1200&auto=format&fit=crop&q=80',
        description: 'Soft cinematic anime aesthetic with glowing atmospheres and cel shading'
    },
    {
        id: 'cinematic',
        name: 'Cinematic',
        category: 'Photography',
        tag: '#cinematic',
        thumbnail: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400&auto=format&fit=crop&q=80',
        referenceUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1200&auto=format&fit=crop&q=80',
        description: 'Dramatic anamorphic lighting, 35mm film grain, and rich movie tones'
    },
    {
        id: 'watercolor',
        name: 'Watercolor',
        category: 'Artistic',
        tag: '#watercolor',
        thumbnail: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=400&auto=format&fit=crop&q=80',
        referenceUrl: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=1200&auto=format&fit=crop&q=80',
        description: 'Fluid watercolor washes, organic pigment bleeding, and textured paper'
    },
    {
        id: 'minimal-illustration',
        name: 'Minimal Illustration',
        category: 'Illustration',
        tag: '#minimal',
        thumbnail: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=400&auto=format&fit=crop&q=80',
        referenceUrl: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=1200&auto=format&fit=crop&q=80',
        description: 'Clean vector shapes, negative space, and modern flat illustration'
    },
    {
        id: 'photorealistic',
        name: 'Photorealistic',
        category: 'Photography',
        tag: '#photoreal',
        thumbnail: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
        referenceUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=1200&auto=format&fit=crop&q=80',
        description: 'Ultra-sharp camera realism, natural ambient exposure, and authentic textures'
    },
    {
        id: 'warm-cozy',
        name: 'Warm Cozy',
        category: 'Artistic',
        tag: '#warmcozy',
        thumbnail: 'https://images.unsplash.com/photo-1540324155974-7523202daa3f?w=400&auto=format&fit=crop&q=80',
        referenceUrl: 'https://images.unsplash.com/photo-1540324155974-7523202daa3f?w=1200&auto=format&fit=crop&q=80',
        description: 'Warm golden hour tones, soft ambient illumination, and gentle comfort'
    },
    {
        id: 'silent-noir',
        name: 'Silent Noir',
        category: 'Photography',
        tag: '#silentnoir',
        thumbnail: 'https://images.unsplash.com/photo-1501433370213-33bc0079018c?w=400&auto=format&fit=crop&q=80',
        referenceUrl: 'https://images.unsplash.com/photo-1501433370213-33bc0079018c?w=1200&auto=format&fit=crop&q=80',
        description: 'High-contrast monochrome, dramatic chiaroscuro shadow play, and mystery'
    },
    {
        id: 'cyberpunk',
        name: 'Cyberpunk Neon',
        category: 'Digital',
        tag: '#cyberpunk',
        thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400&auto=format&fit=crop&q=80',
        referenceUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1200&auto=format&fit=crop&q=80',
        description: 'Vibrant neon reflections, futuristic tech aesthetics, and high saturation'
    }
];

export const STYLE_CATEGORIES = ['All', 'Illustration', 'Photography', 'Anime', '3D', 'Artistic', 'Digital'];

// Backward compatibility helper
export const PICKER_STYLES = STYLE_PRESETS.map((p) => ({
    id: p.id,
    name: p.name,
    tag: p.tag,
    image: p.thumbnail,
    referenceUrl: p.referenceUrl,
    description: p.description
}));
