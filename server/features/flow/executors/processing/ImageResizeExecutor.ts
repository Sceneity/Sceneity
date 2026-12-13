import BaseExecutor from '../base/BaseExecutor.js';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

export class ImageResizeExecutor extends BaseExecutor {
    constructor() {
        super('image.resize', 'Image Resize', 'processing', 0);
    }

    async execute({ config = {}, inputs = {} }: Record<string, any>) {
        const imageUrl = inputs.image || config.imageUrl || null;
        if (!imageUrl) throw new Error('image.resize requires an input image');

        const width = Number(config.width) || 1280;
        const height = Number(config.height) || 720;
        const fit = config.fit || 'cover';

        // Check if image is local filepath
        if (imageUrl.startsWith('/') || imageUrl.startsWith('uploads') || imageUrl.includes(':\\')) {
            const localPath = path.isAbsolute(imageUrl) ? imageUrl : path.resolve(process.cwd(), imageUrl);
            if (fs.existsSync(localPath)) {
                const outDir = path.resolve(process.cwd(), 'uploads/flow');
                if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
                const outFilename = `resized_${uuidv4()}.png`;
                const outPath = path.join(outDir, outFilename);

                await sharp(localPath)
                    .resize(width, height, { fit })
                    .toFile(outPath);

                return {
                    image: `/uploads/flow/${outFilename}`,
                    width,
                    height
                };
            }
        }

        // Return processed reference
        return {
            image: imageUrl,
            width,
            height,
            fit
        };
    }
}

export default new ImageResizeExecutor();
