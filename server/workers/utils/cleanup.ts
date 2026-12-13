import fs from 'fs/promises';
import path from 'path';

/**
 * Safely removes temporary files created during worker execution
 */
export const cleanupTempFiles = async (filePaths: any[] = []) => {
    for (const filePath of filePaths) {
        if (!filePath) continue;
        try {
            await fs.unlink(filePath);
            console.log(`[WorkerCleanup] Removed temp file: ${filePath}`);
        } catch (err: any) {
            // Ignore if file was already deleted or doesn't exist
            if (err.code !== 'ENOENT') {
                console.warn(`[WorkerCleanup] Could not remove temp file ${filePath}:`, err.message);
            }
        }
    }
};
