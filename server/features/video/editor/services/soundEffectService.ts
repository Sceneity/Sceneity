import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import FreesoundProvider from '../../../../providers/freesoundprovider.js';
import ElevenLabsProvider from '../../../../providers/elevenlabsprovider.js';
import { extractMetadata } from './metadataService.js';
import { mediaDir } from './paths.js';
import {
  createVideoEditorAsset,
  mapAssetRowToMedia,
} from '../repositories/videoEditorAssetRepository.js';

const freesoundProvider = new FreesoundProvider();
const elevenLabsProvider = new ElevenLabsProvider();

function sanitizeName(value: any, fallback = 'sound-effect') {
  const cleaned = String(value || fallback)
    .slice(0, 40)
    .replace(/[\\/:*?"<>|]/g, '')
    .trim();

  return cleaned || fallback;
}

function createMp3Filename() {
  return `${Date.now()}-${Math.round(Math.random() * 1e9)}.mp3`;
}

async function writeStreamToFile(stream: any, outputPath: any) {
  await new Promise<void>((resolve, reject) => {
    const writer = fs.createWriteStream(outputPath);
    stream.pipe(writer);
    writer.on('finish', resolve);
    writer.on('error', reject);
    stream.on('error', reject);
  });
}

async function writeBufferToFile(buffer: any, outputPath: any) {
  await fs.promises.writeFile(outputPath, Buffer.from(buffer));
}

async function buildAndSaveAudioAsset({
  outputPath,
  filename,
  originalName,
  projectId,
  type,
  extraData = {},
}: any) {
  const metadata = await extractMetadata(outputPath);
  const relativeUrl = `/uploads/video-editor/media/${filename}`;
  const stats = fs.statSync(outputPath);
  const assetId = uuidv4();

  const assetData = {
    id: assetId,
    name: filename,
    originalName,
    mime: 'audio/mpeg',
    kind: 'audio',
    size: stats.size,
    url: relativeUrl,
    serverUrl: relativeUrl,
    metadata,
    createdAt: new Date().toISOString(),
    ...extraData,
  };

  const savedAsset = await createVideoEditorAsset({
    id: assetId,
    projectId,
    type,
    url: relativeUrl,
    assetData,
  });

  return mapAssetRowToMedia(savedAsset);
}

export async function searchFreesoundLibrary({ query, page }: any) {
  return freesoundProvider.searchSounds({ query, page });
}

export async function importFreesoundPreview({
  previewUrl,
  name,
  projectId,
  freesoundId,
  username,
  license,
  sourceUrl,
}: any) {
  fs.mkdirSync(mediaDir, { recursive: true });

  const filename = createMp3Filename();
  const outputPath = path.join(mediaDir, filename);
  const stream = await freesoundProvider.downloadPreview(previewUrl);

  await writeStreamToFile(stream, outputPath);

  return buildAndSaveAudioAsset({
    outputPath,
    filename,
    originalName: `${sanitizeName(name, 'freesound-effect')}.mp3`,
    projectId,
    type: 'freesound_sound_effect',
    extraData: {
      source: 'freesound',
      freesoundId,
      username,
      license,
      sourceUrl,
    },
  });
}

export async function generateElevenLabsSoundEffect({
  prompt,
  duration,
  projectId,
}: any) {
  fs.mkdirSync(mediaDir, { recursive: true });

  const filename = createMp3Filename();
  const outputPath = path.join(mediaDir, filename);
  const audioBuffer = await elevenLabsProvider.generateSoundEffect(prompt, {
    durationSeconds: duration ? Number(duration) : undefined,
    loop: false,
    promptInfluence: 0.3,
    timeout: 120000,
  });

  await writeBufferToFile(audioBuffer, outputPath);

  return buildAndSaveAudioAsset({
    outputPath,
    filename,
    originalName: `AI-SFX-${sanitizeName(prompt, 'prompt').slice(0, 20)}.mp3`,
    projectId,
    type: 'generated_sound_effect',
    extraData: {
      source: 'elevenlabs',
      text: prompt,
    },
  });
}
