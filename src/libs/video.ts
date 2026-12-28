export type Video = {
    provider: 'youtube' | 'vimeo';
    id: string;
    hash?: string; // Vimeo の限定公開動画に付くキー
};

// 本文 HTML にも、URL 単体にも使う（HTML の中では & が &amp; になっている）
const YOUTUBE_PATTERN =
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^"'\s<]*?[&;])?v=|embed\/|v\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
const VIMEO_PATTERN =
    /vimeo\.com\/(?:video\/)?(\d+)(?:\/([0-9a-f]+)|\?(?:[^"'\s<]*?[&;])?h=([0-9a-f]+))?/;

/** 最初に出てくる YouTube / Vimeo の映像 */
export const extractVideo = (html: string | undefined | null): Video | null => {
    if (!html) return null;
    const youtube = html.match(YOUTUBE_PATTERN);
    const vimeo = html.match(VIMEO_PATTERN);
    if (youtube && (!vimeo || youtube.index! < vimeo.index!)) {
        return { provider: 'youtube', id: youtube[1] };
    }
    return vimeo ? { provider: 'vimeo', id: vimeo[1], hash: vimeo[2] ?? vimeo[3] } : null;
};

type OEmbed = { width?: number; height?: number; title?: string; thumbnail_url?: string };

/** 縦横比、題名、静止画を配信元に聞く。非公開などで取れないときは null */
export const fetchOEmbed = async ({ provider, id, hash }: Video): Promise<OEmbed | null> => {
    const endpoint =
        provider === 'youtube'
            ? `https://www.youtube.com/oembed?format=json&maxwidth=1280&maxheight=1280&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`
            : `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(`https://vimeo.com/${id}${hash ? `/${hash}` : ''}`)}`;
    try {
        const res = await fetch(endpoint, { next: { revalidate: 60 * 60 * 24 } });
        return res.ok ? await res.json() : null;
    } catch {
        return null;
    }
};
