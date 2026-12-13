import {
  importFreesoundPreview,
  searchFreesoundLibrary,
} from '../services/soundEffectService.js';

export async function searchFreesound(req: any, res: any) {
  try {
    const { query, page = 1 } = req.query;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Search query is required.' });
    }

    const data = await searchFreesoundLibrary({
      query: query.trim(),
      page: Number(page) || 1,
    });

    res.status(200).json({
      success: true,
      ...data,
    });
  } catch (err: any) {
    console.error('Freesound search error:', err.response?.data || err.message);
    res.status(500).json({ error: 'Failed to search Freesound: ' + (err.response?.data?.detail || err.message) });
  }
}

export async function downloadFreesound(req: any, res: any) {
  try {
    const { previewUrl, name, projectId, freesoundId, username, license, sourceUrl } = req.body;

    if (!previewUrl || typeof previewUrl !== 'string' || !name || typeof name !== 'string') {
      return res.status(400).json({ error: 'Preview URL and name are required.' });
    }

    const media = await importFreesoundPreview({
      previewUrl,
      name,
      projectId,
      freesoundId,
      username,
      license,
      sourceUrl,
    });

    res.status(201).json({
      success: true,
      media,
    });
  } catch (err: any) {
    console.error('Freesound download error:', err.message);
    res.status(500).json({ error: 'Failed to download Freesound audio: ' + err.message });
  }
}
