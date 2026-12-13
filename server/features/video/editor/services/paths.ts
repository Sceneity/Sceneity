import path from 'path';
import { fileURLToPath } from 'url';

const serviceDir = path.dirname(fileURLToPath(import.meta.url));

export const serverRoot = path.resolve(serviceDir, '../../../..');
export const uploadsRoot = path.join(serverRoot, 'uploads');
export const videoEditorRoot = path.join(uploadsRoot, 'video-editor');

export const mediaDir = path.join(videoEditorRoot, 'media');
export const exportsDir = path.join(videoEditorRoot, 'exports');
export const projectsDir = path.join(videoEditorRoot, 'projects');

export function uploadUrlToPath(url = '') {
  let relativeUrl = url;
  if (/^https?:\/\//i.test(relativeUrl)) {
    relativeUrl = new URL(relativeUrl).pathname;
  }

  if (!relativeUrl.startsWith('/uploads/')) {
    throw new Error(`Invalid upload URL: ${url}`);
  }

  return path.join(serverRoot, relativeUrl.replace(/^\/+/, ''));
}
