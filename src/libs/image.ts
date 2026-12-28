const MICROCMS_IMAGE_HOST = 'https://images.microcms-assets.io/';

export type ResponsiveImage = { src: string; srcSet?: string };

/**
 * microCMS の画像 API で、幅ごとの WebP を用意する。表示幅に合うものをブラウザが選ぶ。
 * 元の画像より大きい幅は作らない（引き伸ばしても重くなるだけ）
 */
export const getResponsiveImage = (
    url: string,
    widths: number[],
    quality: number,
    originalWidth = Infinity
): ResponsiveImage => {
    const usable = [...new Set(widths.map((width) => Math.min(width, originalWidth)))];
    const resize = (width: number) => `${url}?w=${width}&fm=webp&q=${quality}`;
    return {
        src: resize(usable[usable.length - 1]),
        srcSet: usable.map((width) => `${resize(width)} ${width}w`).join(', '),
    };
};

// 作品ページの列（最大 800px）いっぱいに出す画像
const COLUMN_WIDTHS = [800, 1200, 1600];
export const COLUMN_SIZES = '(max-width: 768px) calc(100vw - 40px), (max-width: 896px) calc(100vw - 96px), 800px';

export const getColumnImage = (url: string, originalWidth?: number) =>
    getResponsiveImage(url, COLUMN_WIDTHS, 85, originalWidth);

/** 本文の画像を表示幅に合わせ、近づいてから読み込む。microCMS は元のファイルの URL をそのまま返す */
export const optimizeContentImages = (html: string): string =>
    html.replace(/<img([^>]*)\ssrc="([^"?]+)"([^>]*)>/g, (img, before, url, after) => {
        if (!url.startsWith(MICROCMS_IMAGE_HOST) || /\.(?:gif|svg)$/i.test(url)) return img;
        const originalWidth = Number(img.match(/\swidth="(\d+)"/)?.[1]) || undefined;
        const { src, srcSet } = getColumnImage(url, originalWidth);
        const escape = (value: string) => value.replaceAll('&', '&amp;');
        return `<img${before} loading="lazy" decoding="async" sizes="${COLUMN_SIZES}" srcset="${escape(srcSet!)}" src="${escape(src)}"${after}>`;
    });
