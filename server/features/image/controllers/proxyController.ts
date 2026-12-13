import axios from 'axios';

export const proxyImage = async (req: any, res: any) => {
    try {
        const { url } = req.query;
        if (!url) {
            return res.status(400).json({ error: 'URL is required' });
        }

        const response = await axios({
            method: 'get',
            url: url,
            responseType: 'stream',
            timeout: 15000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        });

        res.setHeader('Content-Type', response.headers['content-type'] || 'image/jpeg');
        res.setHeader('Cache-Control', 'public, max-age=31536000');
        response.data.pipe(res);
    } catch (err: any) {
        console.error('[ProxyController] Error fetching image:', err.message);
        res.status(500).json({ error: 'Failed to proxy image' });
    }
};
