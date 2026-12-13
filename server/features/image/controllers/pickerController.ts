import pool from '../../../config/db.js';
import { normalizeImageUrl } from '../utils/imageFormatting.js';

export const getPickerItems = async (req: any, res: any) => {
    try {
        const type = String(req.query.type || 'style').toLowerCase();
        let items: any[] = [];

        if (type === 'base' || type === 'design') {
            items = [
                { id: 'product-layout', name: 'Product Layout', tag: '#layout', image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300' },
                { id: 'portrait-composition', name: 'Portrait Composition', tag: '#portrait', image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300' },
                { id: 'interior-scene', name: 'Interior Scene', tag: '#interior', image: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=300' },
                { id: 'landscape-frame', name: 'Landscape Frame', tag: '#landscape', image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=300' },
                { id: 'editorial-shot', name: 'Editorial Shot', tag: '#editorial', image: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=300' },
                { id: 'flatlay', name: 'Flat Lay', tag: '#flatlay', image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=300' }
            ];
        } else if (type === 'style') {
            items = [
                { id: 'pastel-cartoon', name: 'Pastel Cartoon', category: 'Illustration', tag: '#pastelcartoon', image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&auto=format&fit=crop&q=80', description: 'Soft pastel cartoon illustration' },
                { id: 'dreamy-anime', name: 'Dreamy Anime', category: 'Anime', tag: '#dreamyanime', image: 'https://images.unsplash.com/photo-1578632289114-281cbd6462d4?w=400&auto=format&fit=crop&q=80', description: 'Soft cinematic anime aesthetic' },
                { id: 'cinematic', name: 'Cinematic', category: 'Photography', tag: '#cinematic', image: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400&auto=format&fit=crop&q=80', description: 'Dramatic anamorphic lighting and 35mm film tones' },
                { id: 'watercolor', name: 'Watercolor', category: 'Artistic', tag: '#watercolor', image: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=400&auto=format&fit=crop&q=80', description: 'Fluid watercolor washes on art paper' },
                { id: 'minimal-illustration', name: 'Minimal Illustration', category: 'Illustration', tag: '#minimal', image: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=400&auto=format&fit=crop&q=80', description: 'Clean vector shapes and negative space' },
                { id: 'photorealistic', name: 'Photorealistic', category: 'Photography', tag: '#photoreal', image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80', description: 'Ultra-sharp camera realism and natural lighting' },
                { id: 'warm-cozy', name: 'Warm Cozy', category: 'Artistic', tag: '#warmcozy', image: 'https://images.unsplash.com/photo-1540324155974-7523202daa3f?w=400&auto=format&fit=crop&q=80', description: 'Warm golden hour glows and cozy mood' },
                { id: 'silent-noir', name: 'Silent Noir', category: 'Photography', tag: '#silentnoir', image: 'https://images.unsplash.com/photo-1501433370213-33bc0079018c?w=400&auto=format&fit=crop&q=80', description: 'High-contrast monochrome chiaroscuro' },
                { id: 'cyberpunk', name: 'Cyberpunk Neon', category: 'Digital', tag: '#cyberpunk', image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400&auto=format&fit=crop&q=80', description: 'Vibrant neon cityscapes and futuristic reflections' }
            ];
        } else if (type === 'color') {
            items = [
                { id: 'pastel', name: 'Pastel Dreams', tag: '#pastel', image: 'https://images.unsplash.com/photo-1557683311-eac922347aa1?w=300' },
                { id: 'neon', name: 'Neon Nights', tag: '#neon', image: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=300' },
                { id: 'earth', name: 'Earth Tones', tag: '#earth', image: 'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?w=300' },
                { id: 'ocean', name: 'Ocean Blue', tag: '#ocean', image: 'https://images.unsplash.com/photo-1551970634-747846a548cb?w=300' },
                { id: 'sunset', name: 'Sunset Glow', tag: '#sunset', image: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=300' },
                { id: 'minimal', name: 'Minimal Mono', tag: '#mono', image: 'https://images.unsplash.com/photo-1517646287270-a5a9ca602e5c?w=300' }
            ];
        } else if (type === 'element') {
            items = [
                { id: 'fire', name: 'Fire', tag: '#fire', image: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0afa?w=300' },
                { id: 'water', name: 'Water', tag: '#water', image: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=300' },
                { id: 'smoke', name: 'Smoke', tag: '#smoke', image: 'https://images.unsplash.com/photo-1518183214770-9cffbec72538?w=300' },
                { id: 'crystal', name: 'Crystal', tag: '#crystal', image: 'https://images.unsplash.com/photo-1519750783826-e2420f4d687f?w=300' },
                { id: 'lightning', name: 'Lightning', tag: '#lightning', image: 'https://images.unsplash.com/photo-1605727216801-e27ce1d0cc28?w=300' },
                { id: 'flowers', name: 'Flowers', tag: '#flowers', image: 'https://images.unsplash.com/photo-1490750967868-88aa4f44baee?w=300' }
            ];
        } else if (type === 'effects' || type === 'effect') {
            items = [
                { id: 'blur', name: 'Motion Blur', tag: '#motionblur', image: 'https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?w=300' },
                { id: 'glow', name: 'Neon Glow', tag: '#neonglow', image: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=300' },
                { id: 'grain', name: 'Film Grain', tag: '#filmgrain', image: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=300' },
                { id: 'double', name: 'Double Exposure', tag: '#doubleexposure', image: 'https://images.unsplash.com/photo-1533628635777-112b2239b1c7?w=300' },
                { id: 'vignette', name: 'Vignette', tag: '#vignette', image: 'https://images.unsplash.com/photo-1518929458119-e5bf444a2eb4?w=300' },
                { id: 'lens', name: 'Lens Flare', tag: '#lensflare', image: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=300' }
            ];
        } else if (type === 'camera') {
            items = [
                { id: 'portrait', name: 'Portrait', tag: '#portrait', image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300' },
                { id: 'aerial', name: 'Aerial', tag: '#aerial', image: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300' },
                { id: 'macro', name: 'Macro', tag: '#macro', image: 'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=300' },
                { id: 'wideangle', name: 'Wide Angle', tag: '#wideangle', image: 'https://images.unsplash.com/photo-1494500764479-0c8f2919a3d8?w=300' },
                { id: 'tiltshift', name: 'Tilt Shift', tag: '#tiltshift', image: 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=300' },
                { id: 'fisheye', name: 'Fish Eye', tag: '#fisheye', image: 'https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?w=300' }
            ];
        } else {
            items = [
                { id: 'stock1', name: 'City', tag: '#stock', image: 'https://images.unsplash.com/photo-1449844908441-8829872d2607?w=300' },
                { id: 'stock2', name: 'Nature', tag: '#stock', image: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=300' }
            ];
        }

        items = items.map((item) => ({ ...item, type, source: 'preset' }));

        if (type === 'style' && req.user?.id) {
            try {
                const recentResult = await pool.query(
                    `SELECT id, reference_image_url AS image, reference_source, created_at
                     FROM (
                        SELECT DISTINCT ON (reference_image_url) id, reference_image_url, reference_source, created_at
                        FROM image_generations
                        WHERE user_id = $1 AND reference_type = 'style' AND reference_image_url IS NOT NULL
                        ORDER BY reference_image_url, created_at DESC
                     ) recent_references
                     ORDER BY created_at DESC LIMIT 6`,
                    [req.user.id]
                );

                const recentItems = recentResult.rows.map((row, index) => ({
                    id: `recent-${row.id}`, name: `Recent style ${index + 1}`, tag: '#recent',
                    image: normalizeImageUrl(req, row.image), type: 'style', source: 'recent',
                }));
                const recentUrls = new Set(recentItems.map((item) => item.image));
                items = [...recentItems, ...items.filter((item) => !recentUrls.has(item.image))];
            } catch (recentErr: any) {
                console.warn('[PickerController] Recent style references unavailable:', recentErr.message);
            }
        }

        res.json({ success: true, items });
    } catch (err) {
        console.error('[PickerController] Picker items error:', err);
        res.status(500).json({ error: 'Failed to fetch picker items' });
    }
};
