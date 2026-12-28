import { client } from '@/libs/client';
import { Work } from '@/types/microcms';

export const getPublishedWorks = () =>
    client.getAllContents<Work>({
        endpoint: 'works',
        queries: { filters: 'publishedAt[exists]' },
        // 一覧はリクエストごとに描画するので、microCMS への問い合わせはここで 60 秒キャッシュする
        customRequestInit: { next: { revalidate: 60 } },
    });
