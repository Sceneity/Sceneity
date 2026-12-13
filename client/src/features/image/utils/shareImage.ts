/**
 * Share an image via Web Share API or copy link to clipboard.
 * Uses fetch for data: URL → Blob conversion (local, no network).
 */
export const shareImage = async (imageUrl: string): Promise<void> => {
    if (!imageUrl) return;
    try {
        if (navigator.share && imageUrl.startsWith('data:')) {
            // data: URLs are local — fetch is the correct way to convert to Blob
            const resp = await fetch(imageUrl);
            const blob = await resp.blob();
            const file = new File([blob], 'sceneity.png', { type: 'image/png' });
            await navigator.share({ title: 'My Sceneity Creation', files: [file] });
        } else if (navigator.share) {
            await navigator.share({ title: 'My Sceneity Creation', url: imageUrl });
        } else {
            await navigator.clipboard.writeText(imageUrl);
            alert('Link copied!');
        }
    } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') alert('Sharing not available.');
    }
};
