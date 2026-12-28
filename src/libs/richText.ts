const EMPTY_PARAGRAPH = /<p[^>]*>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>/g;
const EMPTY_FIGURE = /<figure[^>]*>(?:\s|<\/?a(?:\s[^>]*)?>)*<\/figure>/g;
const CREDIT_SEPARATOR = ' : ';

const stripQuery = (url: string) => url.split('?')[0];

/** 中身のない段落を外す（余白だけが空くのを防ぐ） */
export const removeEmptyParagraphs = (html: string): string => html.replace(EMPTY_PARAGRAPH, '');

/** 指定した画像と同じものを本文から外す。クエリ違いは同じ画像とみなす */
export const removeImage = (html: string, imageUrl: string): string =>
    html
        .replace(/<img[^>]*\ssrc="([^"]+)"[^>]*>/g, (img, src) =>
            stripQuery(src) === stripQuery(imageUrl) ? '' : img
        )
        .replace(EMPTY_FIGURE, '');

/**
 * 「役割 : 名前」だけが 2 行以上並ぶ段落を、役割と名前の対のリストにする。
 * 1 行でも形が違えば、クレジットではないとみなして元のまま返す
 */
export const formatCredits = (html: string): string =>
    html.replace(/<p[^>]*>([\s\S]*?)<\/p>/g, (paragraph, inner: string) => {
        const lines = inner.split(/<br\s*\/?>/).map((line) => line.trim()).filter(Boolean);
        const isCredit = (line: string) => {
            const at = line.indexOf(CREDIT_SEPARATOR);
            const opened = line.match(/<[a-z]/g)?.length ?? 0;
            const closed = line.match(/<\//g)?.length ?? 0;
            // 役割にタグがかかる行や、タグが行をまたぐ段落は、分けると HTML が壊れる
            return at > 0 && !line.slice(0, at).includes('<') && opened === closed;
        };
        if (lines.length < 2 || !lines.every(isCredit)) return paragraph;

        const rows = lines.map((line) => {
            const at = line.indexOf(CREDIT_SEPARATOR);
            const role = line.slice(0, at).trim();
            const name = line.slice(at + CREDIT_SEPARATOR.length).trim();
            return `<dt>${role}</dt><dd>${name}</dd>`;
        });
        return `<dl>${rows.join('')}</dl>`;
    });
