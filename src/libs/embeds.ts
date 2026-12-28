import { extractVideo, fetchOEmbed, Video } from '@/libs/video';

// リンク 1 つだけの段落。前後の空白と改行は無視する
const LINK_PARAGRAPH =
    /<p[^>]*>(?:\s|&nbsp;|<br\s*\/?>)*<a\s[^>]*?href="([^"]+)"[^>]*>([^<]*)<\/a>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>/g;

const VIDEO_HOST = /^https?:\/\/(?:(?:www\.|m\.)?youtube(?:-nocookie)?\.com|youtu\.be|(?:www\.|player\.)?vimeo\.com)\//;

/** 共有リンクの ?t=90 / ?t=1m30s を秒にする */
const getStartSeconds = (url: string) => {
    const match = url.match(/[?&;](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?/);
    if (!match) return 0;
    const [hours, minutes, seconds] = match.slice(1).map((value) => Number(value ?? 0));
    return hours * 3600 + minutes * 60 + seconds;
};

const getEmbedUrl = ({ provider, id, hash }: Video, url: string) => {
    const start = getStartSeconds(url);
    if (provider === 'youtube') {
        return `https://www.youtube.com/embed/${id}?rel=0${start ? `&amp;start=${start}` : ''}`;
    }
    return `https://player.vimeo.com/video/${id}${hash ? `?h=${hash}` : ''}${start ? `#t=${start}s` : ''}`;
};

/** microCMS のリッチエディタが出す埋め込みと同じ形 */
const createPlayer = async (video: Video, url: string) => {
    const { width, height } = (await fetchOEmbed(video)) ?? {};
    const ratio = width && height ? (height / width) * 100 : 56.25;
    const title = video.provider === 'youtube' ? 'YouTube video player' : 'Vimeo video player';
    return (
        `<div style="left: 0; width: 100%; height: 0; position: relative; padding-bottom: ${ratio}%;">` +
        `<iframe src="${getEmbedUrl(video, url)}" title="${title}" style="top: 0; left: 0; width: 100%; height: 100%; position: absolute; border: 0;" ` +
        'allowfullscreen scrolling="no" allow="accelerometer *; clipboard-write *; encrypted-media *; gyroscope *; picture-in-picture *; web-share *;" ' +
        'referrerpolicy="strict-origin"></iframe></div>'
    );
};

/**
 * YouTube / Vimeo の URL だけが書かれた段落を再生プレーヤーに置き換える。
 * microCMS の API からは iframe を書き込めないため、映像は URL だけの段落で入ってくる
 */
export const embedVideoLinks = async (html: string): Promise<string> => {
    const embeddedIds = new Set(
        [...html.matchAll(/<iframe[^>]*\ssrc="([^"]+)"/g)].map(([, src]) => extractVideo(src)?.id)
    );

    const replacements = await Promise.all(
        [...html.matchAll(LINK_PARAGRAPH)].map(async ([paragraph, url, text]) => {
            const video = VIDEO_HOST.test(url) && text.trim() === url ? extractVideo(url) : null;
            // 同じ映像の iframe がすでに本文にあれば、プレーヤーを二重に出さない
            if (!video || embeddedIds.has(video.id)) return paragraph;
            return createPlayer(video, url);
        })
    );
    return html.replace(LINK_PARAGRAPH, () => replacements.shift()!);
};

// microCMS の埋め込みと createPlayer が出す、iframe 1 つだけの枠
const PLAYER = /<div style="[^"]*">\s*<iframe[^>]*\ssrc="([^"]+)"[^>]*><\/iframe>\s*<\/div>/g;

/**
 * 最初の映像を本文から抜き出す。同じ映像のプレーヤーと、URL だけの段落も本文から外す。
 * embedVideoLinks を通したあとの HTML に使う
 */
export const extractLeadVideo = (html: string): { player: string | null; content: string } => {
    const isSame = (url: string, id?: string) => VIDEO_HOST.test(url) && extractVideo(url)?.id === id;
    const lead = [...html.matchAll(PLAYER)].find(([, src]) => VIDEO_HOST.test(src) && extractVideo(src));
    if (!lead) return { player: null, content: html };

    const id = extractVideo(lead[1])?.id;
    return {
        player: lead[0],
        content: html
            .replace(PLAYER, (player, src) => (isSame(src, id) ? '' : player))
            .replace(LINK_PARAGRAPH, (paragraph, url, text) =>
                text.trim() === url && isSame(url, id) ? '' : paragraph
            ),
    };
};
