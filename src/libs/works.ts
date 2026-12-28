import { client } from '@/libs/client';
import { getClipUrl } from '@/libs/clips';
import { ResponsiveImage } from '@/libs/image';
import { getWorkSlug } from '@/libs/slug';
import { resolveThumbnail } from '@/libs/thumbnail';
import { Tag, Work } from '@/types/microcms';

export const getPublishedWorks = () =>
    client.getAllContents<Work>({
        endpoint: 'works',
        queries: { filters: 'publishedAt[exists]' },
        // 一覧はリクエストごとに描画するので、microCMS への問い合わせはここで 60 秒キャッシュする
        customRequestInit: { next: { revalidate: 60 } },
    });

export type WorkCard = {
    id: string;
    slug: string;
    title: string;
    thumbnail: ResponsiveImage | null;
    clip?: string;
    tags: Pick<Tag, 'id' | 'name'>[];
    date?: string;
};

/** 一覧のカードに要るものだけにする。ブラウザへ渡すデータに本文を含めない */
export const toWorkCard = (work: Work): WorkCard => ({
    id: work.id,
    slug: getWorkSlug(work),
    title: work.title,
    thumbnail: resolveThumbnail(work),
    clip: getClipUrl(getWorkSlug(work)),
    tags: (work.tags ?? []).map(({ id, name }) => ({ id, name })),
    date: work.date || work.publishedAt,
});
