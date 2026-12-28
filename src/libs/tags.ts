export const isSameTag = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export const isYearTag = (name: string) => /^\d{4}$/.test(name);
export const isFeaturedTag = (name: string) => isSameTag(name, 'featured');

/** タグの行き先。サイト内のタグはすべてここへ集める */
export const getTagHref = (name: string) => `/?tag=${encodeURIComponent(name)}`;

/** 作品に付いている全タグ。種類・所属を作品の多い順に、そのあと年を新しい順に並べる */
export const listTags = (works: { tags: { name: string }[] }[]): string[] => {
    const counts = new Map<string, number>();
    for (const { name } of works.flatMap((work) => work.tags)) {
        counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    const names = [...counts.keys()];
    return [
        ...names
            .filter((name) => !isYearTag(name))
            .sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b)),
        ...names.filter(isYearTag).sort((a, b) => Number(b) - Number(a)),
    ];
};
