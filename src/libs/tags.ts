export const isSameTag = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export const isYearTag = (name: string) => /^\d{4}$/.test(name);

/** タグの行き先。サイト内のタグはすべてここへ集める */
export const getTagHref = (name: string) => `/?tag=${encodeURIComponent(name)}`;
