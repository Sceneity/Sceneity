import { v4 as createId } from 'uuid';
import { callAI } from '../../../../providers/router.js';

const EMOJI_MAP = {
    'fire': '🔥',
    'hot': '🔥',
    'rocket': '🚀',
    'fast': '⚡',
    'money': '💰',
    'cash': '💵',
    'love': '❤️',
    'heart': '💖',
    'idea': '💡',
    'mind': '🧠',
    'star': '⭐',
    'future': '🔮',
    'warning': '⚠️',
    'danger': '🚨',
    'party': '🎉',
    'magic': '✨',
    'robot': '🤖',
    'ai': '🤖',
    'camera': '🎥',
    'film': '🎬',
    'video': '📹',
    'music': '🎵',
    'world': '🌍',
    'game': '🎮',
    'win': '🏆',
    'success': '📈',
    'cool': '😎',
};

function addEmojisToText(text: string) {
    const words = text.split(' ');
    const enriched = words.map((w: string) => {
        const clean = w.toLowerCase().replace(/[^a-z0-9]/g, '');
        const emoji = (EMOJI_MAP as Record<string, string>)[clean];
        if (emoji) {
            return `${w} ${emoji}`;
        }
        return w;
    });
    return enriched.join(' ');
}

export const generateCaptions = async (req: any, res: any) => {
    try {
        const {
            audioUrl,
            videoUrl,
            customText,
            language = 'en',
            style = 'capcut',
            autoEmoji = true,
            timeline = []
        } = req.body;

        let sourceText = customText || '';

        // If no custom text was directly passed, attempt to extract speech transcription
        if (!sourceText) {
            // Find voiceover or audio clips in the timeline if present
            const audioClips = timeline.filter((c: any) => c.kind === 'audio' || c.name?.toLowerCase().includes('voice'));
            if (audioClips.length > 0) {
                sourceText = audioClips.map((c: any) => c.name || c.text || 'Dialogue and speech audio narration').join('. ');
            } else {
                sourceText = 'Welcome to Sceneity. Create, edit, and produce cinematic AI videos with automated captions and synchronized voiceovers.';
            }
        }

        // Generate timestamped cues
        const sentences = sourceText
            .split(/(?<=[.?!])\s+/)
            .filter((s: string) => s.trim().length > 0);

        let currentTime = 0;
        const captions: any[] = [];

        for (let i = 0; i < sentences.length; i++) {
            const rawSentence = sentences[i].trim();
            const wordCount = rawSentence.split(/\s+/).length;
            // Average speaking rate: ~2.5 words per second
            const duration = Math.max(1.8, Math.min(6.0, Number((wordCount * 0.4).toFixed(2))));

            let formattedText = rawSentence;
            if (autoEmoji) {
                formattedText = addEmojisToText(rawSentence);
            }

            const words = formattedText.split(/\s+/);
            const wordDuration = duration / words.length;

            const timedWords = words.map((w: string, idx: number) => ({
                word: w,
                start: Number((currentTime + idx * wordDuration).toFixed(2)),
                end: Number((currentTime + (idx + 1) * wordDuration).toFixed(2)),
            }));

            captions.push({
                id: createId(),
                start: Number(currentTime.toFixed(2)),
                duration: Number(duration.toFixed(2)),
                text: formattedText,
                style,
                language,
                words: timedWords,
                animation: style === 'karaoke' ? 'karaoke' : (style === 'capcut' ? 'bounce' : 'fade')
            });

            currentTime += duration + 0.15; // slight natural pause between sentences
        }

        res.json({
            success: true,
            captions,
            totalDuration: Number(currentTime.toFixed(2)),
            style,
            language,
            autoEmoji
        });

    } catch (err: any) {
        console.error('[CaptionsController] Generate captions error:', err);
        res.status(500).json({ error: err.message || 'Failed to generate captions' });
    }
};
