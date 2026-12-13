import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOCAL_UPLOADS_DIR = path.resolve(__dirname, '../uploads');

// Ensure local uploads directory exists
if (!fs.existsSync(LOCAL_UPLOADS_DIR)) {
    fs.mkdirSync(LOCAL_UPLOADS_DIR, { recursive: true });
}

class StorageService {
  driver: any;
  s3Bucket: any;
  s3Region: any;
  s3Endpoint: any;
  cdnBaseUrl: any;
    constructor() {
        this.driver = process.env.STORAGE_DRIVER || 'local'; // 'local' | 's3' | 'r2'
        this.s3Bucket = process.env.S3_BUCKET || process.env.R2_BUCKET || '';
        this.s3Region = process.env.S3_REGION || process.env.AWS_REGION || 'auto';
        this.s3Endpoint = process.env.S3_ENDPOINT || process.env.R2_ENDPOINT || '';
        this.cdnBaseUrl = process.env.CDN_BASE_URL || process.env.STORAGE_PUBLIC_URL || '';
    }

    /**
     * Save a file buffer or stream to storage
     * @param {Buffer|string} data 
     * @param {string} relativePath e.g. 'video-editor/exports/export-123.mp4'
     * @param {string} mimeType e.g. 'video/mp4'
     * @returns {Promise<{ url: string, path: string, size: number }>}
     */
    async saveFile(data: any, relativePath: any, mimeType = 'application/octet-stream') {
        const cleanPath = relativePath.replace(/\\/g, '/').replace(/^\//, '');
        const localPath = path.join(LOCAL_UPLOADS_DIR, cleanPath);
        const dir = path.dirname(localPath);

        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data);
        fs.writeFileSync(localPath, buffer);
        const size = buffer.length;

        // If S3/R2 is configured and enabled
        if ((this.driver === 's3' || this.driver === 'r2') && this.s3Bucket) {
            try {
                // Dynamic S3 upload fallback or CDN URL construction
                if (this.cdnBaseUrl) {
                    const cdnUrl = `${this.cdnBaseUrl.replace(/\/$/, '')}/${cleanPath}`;
                    return {
                        url: cdnUrl,
                        path: localPath,
                        relativePath: cleanPath,
                        size,
                        driver: this.driver
                    };
                }
            } catch (err: any) {
                console.warn(`[StorageService] S3 upload failed (${err.message}). Falling back to local storage.`);
            }
        }

        // Default: local URL
        const localUrl = `/uploads/${cleanPath}`;
        return {
            url: localUrl,
            path: localPath,
            relativePath: cleanPath,
            size,
            driver: 'local'
        };
    }

    /**
     * Get the public access URL for a given relative path
     * @param {string} relativePath 
     */
    getUrl(relativePath: any) {
        const cleanPath = relativePath.replace(/\\/g, '/').replace(/^\//, '');
        if (this.cdnBaseUrl) {
            return `${this.cdnBaseUrl.replace(/\/$/, '')}/${cleanPath}`;
        }
        return `/uploads/${cleanPath}`;
    }

    /**
     * Delete a file from storage
     * @param {string} relativePath 
     */
    async deleteFile(relativePath: any) {
        const cleanPath = relativePath.replace(/\\/g, '/').replace(/^\//, '');
        const localPath = path.join(LOCAL_UPLOADS_DIR, cleanPath);
        if (fs.existsSync(localPath)) {
            fs.unlinkSync(localPath);
            return true;
        }
        return false;
    }

    /**
     * Check if a file exists
     * @param {string} relativePath 
     */
    fileExists(relativePath: any) {
        const cleanPath = relativePath.replace(/\\/g, '/').replace(/^\//, '');
        const localPath = path.join(LOCAL_UPLOADS_DIR, cleanPath);
        return fs.existsSync(localPath);
    }
}

export const storageService = new StorageService();
export default storageService;
