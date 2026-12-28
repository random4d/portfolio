import { client } from '@/libs/client';
import { getWorkSlug } from '@/libs/slug';
import { isFeaturedTag, isSameTag, isYearTag } from '@/libs/tags';
import { resolveThumbnailUrl } from '@/libs/thumbnail';
import { extractVideo, Video } from '@/libs/video';
import { Work } from '@/types/microcms';

/** 一覧のカードに必要な分だけ。本文はブラウザへ送らない */
export type WorkSummary = {
    id: string;
    title: string;
    href: string;
    tags: { id: string; name: string }[];
    thumbnailUrl: string | null;
    video: Video | null;
};

export const getPublishedWorks = () =>
    client.getAllContents<Work>({
        endpoint: 'works',
        queries: { filters: 'publishedAt[exists]' },
        // 一覧はリクエストごとに描画するので、microCMS への問い合わせはここで 60 秒キャッシュする
        customRequestInit: { next: { revalidate: 60 } },
    });

export const getWorkHref = (work: Pick<Work, 'title' | 'slug'>) =>
    `/works/${encodeURIComponent(getWorkSlug(work))}`;

export const summarizeWork = (work: Work): WorkSummary => ({
    id: work.id,
    title: work.title,
    href: getWorkHref(work),
    tags: (work.tags ?? []).map(({ id, name }) => ({ id, name })),
    thumbnailUrl: resolveThumbnailUrl(work),
    video: extractVideo(work.content),
});

// Sort by `date` field (falls back to publishedAt), newest first
export const sortByDateDesc = (works: Work[]) => {
    const getSortTime = (work: Work) => {
        const src = work.date || work.publishedAt;
        return src ? new Date(src).getTime() : 0;
    };
    return [...works].sort((a, b) => getSortTime(b) - getSortTime(a));
};

const hasTag = (work: Work, name: string) =>
    work.tags?.some((tag) => isSameTag(tag.name, name)) ?? false;

/**
 * 同じタグの作品。付いている作品が少ないタグほど近いとみなす。
 * 年だけが同じ作品は、ほかに候補がないときの補欠
 */
export const getRelatedWorks = (work: Work, works: Work[], limit: number): Work[] => {
    const weights = (work.tags ?? [])
        .filter(({ name }) => !isFeaturedTag(name))
        .map(({ name }) => ({
            name,
            weight: (isYearTag(name) ? 0.01 : 1) / works.filter((w) => hasTag(w, name)).length,
        }));

    return sortByDateDesc(works)
        .filter((candidate) => candidate.id !== work.id)
        .map((candidate) => ({
            candidate,
            score: weights
                .filter(({ name }) => hasTag(candidate, name))
                .reduce((sum, { weight }) => sum + weight, 0),
        }))
        .filter(({ score }) => score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(({ candidate }) => candidate);
};
