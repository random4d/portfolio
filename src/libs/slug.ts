// タイトルから URL 用スラッグを自動生成（小文字・ハイフン区切り）
// 例: "Virtual Hallucinogen" -> "virtual-hallucinogen"
export const toWorkSlug = (title: string) =>
    title
        .trim()
        .toLowerCase()
        .replace(/['’]/g, '') // It's -> its
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '');

// 作品の URL スラッグ。microCMS の slug 欄が入っていればそれを優先する
export const getWorkSlug = (work: { title: string; slug?: string }) =>
    work.slug?.trim() || toWorkSlug(work.title);

// URL とタイトルの照合用キー（文字と数字だけ残す）
// "virtual-hallucinogen" / "VirtualHallucinogen" / "Virtual Hallucinogen" が同じキーになる
export const toWorkKey = (value: string) =>
    value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
