import { getResponsiveImage, ResponsiveImage } from '@/libs/image';
import { Work } from '@/types/microcms';

/**
 * Extract YouTube video ID from HTML content
 * Supports: youtube.com/watch?v=, youtu.be/, youtube.com/embed/
 */
export const extractYouTubeId = (html: string | undefined | null): string | null => {
    if (!html) return null;
    const match = html.match(
        /(?:youtube\.com\/(?:watch\?v=|embed\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    );
    return match ? match[1] : null;
};

/**
 * Get YouTube thumbnail URL from video ID
 * Uses hqdefault (480x360) which is always available
 */
export const getYouTubeThumbnail = (videoId: string): string => {
    return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
};

// カードの枠は 1440px の画面で 419x240。それ以外は今までどおり 600px 幅を使う
const CARD_WIDTHS = [450, 600];
export const CARD_SIZES = '(min-width: 1201px) 430px, 600px';

/**
 * Resolve thumbnail for a work.
 * Priority: uploaded thumbnail → YouTube thumbnail from content → null
 */
export const resolveThumbnail = (work: Work): ResponsiveImage | null => {
    if (work.thumbnail?.url) {
        return getResponsiveImage(work.thumbnail.url, CARD_WIDTHS, 80);
    }
    const youtubeId = extractYouTubeId(work.content);
    if (youtubeId) {
        return { src: getYouTubeThumbnail(youtubeId) };
    }
    return null;
};
