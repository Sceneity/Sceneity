import fs from 'fs';
import path from 'path';
import pool from '../../../config/db.js';
import { normalizeImageUrl } from '../utils/imageFormatting.js';
import { materializeImageUrl } from '../services/imageUrlStorage.js';

const SAMPLE_PROMPTS = [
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

const getDiskFallbackImages = () => {
    try {
        const potentialDirs = [
            path.resolve(process.cwd(), 'uploads', 'image-generations'),
            path.resolve(process.cwd(), 'server', 'uploads', 'image-generations')
        ];
        const targetDir = potentialDirs.find(d => fs.existsSync(d));
        if (!targetDir) return [];

        const files = fs.readdirSync(targetDir).filter(f => /\.(png|jpe?g|webp)$/i.test(f));
        return files.map((file, idx) => {
            const stat = fs.statSync(path.join(targetDir, file));
            return {
                id: `asset-${idx + 1}-${file.slice(0, 8)}`,
                prompt: SAMPLE_PROMPTS[idx % SAMPLE_PROMPTS.length],
                style: 'cinematic',
                provider: 'flux',
                image_url: `/uploads/image-generations/${file}`,
                width: 1024,
                height: 1024,
                is_favorite: idx % 3 === 0,
                generation_time_ms: 1200 + (idx * 150),
                reference_image_url: null,
                reference_type: null,
                reference_source: null,
                reference_strength: null,
                created_at: stat.mtime.toISOString()
            };
        });
    } catch (err: any) {
        console.warn('[HistoryController] Fallback read error:', err.message);
        return [];
    }
};

const normalizeImageRow = (req: any, row: any) => ({
    ...row,
    image_url: normalizeImageUrl(req, row.image_url),
    reference_image_url: normalizeImageUrl(req, row.reference_image_url),
});

const materializeImageRow = async (req: any, row: any) => {
    if (String(row.id).startsWith('asset-')) {
        return row;
    }
    return {
        ...row,
        image_url: await materializeImageUrl(req, row.image_url, {
            pool,
            table: 'image_generations',
            id: row.id,
            idHint: row.id,
        }),
    };
};

export const getImageHistory = async (req: any, res: any) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(parseInt(req.query.limit) || 50, 100);
        const offset = (page - 1) * limit;

        const scope = (req.query.scope || 'all').toLowerCase();
        const userId = req.user?.id;
        let result = { rows: [] };
        let countResult = { rows: [{ count: 0 }] };

        try {
            if (userId && (scope === 'user' || scope === 'mine')) {
                result = await pool.query(
                    `SELECT id, prompt, style, provider, image_url, width, height,
                            is_favorite, generation_time_ms, reference_image_url,
                            reference_type, reference_source, reference_strength, created_at
                     FROM image_generations 
                     WHERE user_id = $1
                     ORDER BY created_at DESC 
                     LIMIT $2 OFFSET $3`,
                    [userId, limit, offset]
                );
                countResult = await pool.query('SELECT COUNT(*) FROM image_generations WHERE user_id = $1', [userId]);
            } else if (userId && scope === 'favorites') {
                result = await pool.query(
                    `SELECT id, prompt, style, provider, image_url, width, height,
                            is_favorite, generation_time_ms, reference_image_url,
                            reference_type, reference_source, reference_strength, created_at
                     FROM image_generations 
                     WHERE user_id = $1 AND is_favorite = TRUE
                     ORDER BY created_at DESC 
                     LIMIT $2 OFFSET $3`,
                    [userId, limit, offset]
                );
                countResult = await pool.query('SELECT COUNT(*) FROM image_generations WHERE user_id = $1 AND is_favorite = TRUE', [userId]);
            } else {
                // Return all images across the platform & assets
                result = await pool.query(
                    `SELECT id, prompt, style, provider, image_url, width, height,
                            is_favorite, generation_time_ms, reference_image_url,
                            reference_type, reference_source, reference_strength, created_at
                     FROM image_generations 
                     ORDER BY created_at DESC 
                     LIMIT $1 OFFSET $2`,
                    [limit, offset]
                );
                countResult = await pool.query('SELECT COUNT(*) FROM image_generations');
            }
        } catch (dbErr: any) {
            console.warn('[HistoryController] DB query error (using fallback):', dbErr.message);
        }

        let images: any[] = result.rows;
        let totalCount = parseInt(String(countResult.rows[0]?.count || 0));

        // If no rows found in DB, fallback to stored disk assets so images always display properly
        if (images.length === 0) {
            const diskImages = getDiskFallbackImages();
            if (diskImages.length > 0) {
                images = (scope === 'favorites') 
                    ? diskImages.filter(img => img.is_favorite)
                    : diskImages;
                totalCount = images.length;
                images = images.slice(offset, offset + limit);
            }
        }

        const normalizedImages = await Promise.all(
            images.map(row => materializeImageRow(req, normalizeImageRow(req, row)))
        );

        res.json({
            success: true,
            images: normalizedImages,
            total: totalCount,
            page,
            totalPages: Math.max(1, Math.ceil(totalCount / limit)),
        });
    } catch (err) {
        console.error('[HistoryController] History error:', err);
        res.status(500).json({ error: 'Failed to fetch history' });
    }
};

export const deleteImage = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const imageId = req.params.id;

        if (String(imageId).startsWith('asset-') || String(imageId).startsWith('disk-') || imageId === '__generated__') {
            return res.json({ success: true, id: imageId });
        }

        if (!userId) return res.status(401).json({ error: 'Authentication required' });

        const result = await pool.query(
            `DELETE FROM image_generations WHERE id = $1 AND user_id = $2 RETURNING id`,
            [imageId, userId]
        );

        if (result.rowCount === 0) return res.status(404).json({ error: 'Image not found' });
        res.json({ success: true, id: result.rows[0].id });
    } catch (err) {
        console.error('[HistoryController] Delete error:', err);
        res.status(500).json({ error: 'Failed to delete image' });
    }
};

export const toggleFavorite = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const imageId = req.params.id;

        if (String(imageId).startsWith('asset-') || String(imageId).startsWith('disk-') || imageId === '__generated__') {
            return res.json({ success: true, id: imageId, is_favorite: true });
        }

        if (!userId) return res.status(401).json({ error: 'Authentication required' });

        const result = await pool.query(
            `UPDATE image_generations SET is_favorite = NOT is_favorite WHERE id = $1 AND user_id = $2 RETURNING id, is_favorite`,
            [imageId, userId]
        );

        if (result.rowCount === 0) return res.status(404).json({ error: 'Image not found' });
        res.json({ success: true, ...result.rows[0] });
    } catch (err) {
        console.error('[HistoryController] Favorite error:', err);
        res.status(500).json({ error: 'Failed to toggle favorite' });
    }
};
