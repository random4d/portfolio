import { client } from '@/libs/client';
import { Work } from '@/types/microcms';
import Link from 'next/link';
import styles from './page.module.css';
import { notFound, permanentRedirect } from 'next/navigation';
import { getWorkSlug, toWorkKey } from '@/libs/slug';
import { embedVideoLinks } from '@/libs/embeds';
import { extractYouTubeId, getYouTubeThumbnail } from '@/libs/thumbnail';

export const revalidate = 60;

export async function generateStaticParams() {
    const contents = await client.getAllContents<Work>({
        endpoint: 'works',
        queries: { fields: 'title,slug', filters: 'publishedAt[exists]' },
    });

    return contents.map((work) => ({
        id: getWorkSlug(work),
    }));
}

type Props = {
    params: Promise<{ id: string }>;
};

export default async function WorkPage({ params }: Props) {
    const { id } = await params;
    const decoded = decodeURIComponent(id);
    const key = toWorkKey(decoded);
    const contents = await client.getAllContents<Work>({
        endpoint: 'works',
        queries: { filters: 'publishedAt[exists]' },
    });

    // 1. microCMS の slug 欄と完全一致
    // 2. タイトルと区切り無視で一致（自動スラッグ・旧URLの空白入り/空白なし）
    const work =
        contents.find((w) => w.slug?.trim() === decoded) ??
        contents.find((w) => toWorkKey(w.title) === key);

    if (!work) {
        return notFound();
    }

    // 正規URL以外（旧形式・slug 設定前のURL）で来た場合は恒久リダイレクト
    const slug = getWorkSlug(work);
    if (decoded !== slug) {
        permanentRedirect(`/works/${encodeURIComponent(slug)}`);
    }

    const content = await embedVideoLinks(work.content ?? '');

    return (
        <article className={styles.article}>
            <div className="container">
                <header className={styles.header}>
                    {/* Date and ID removed as requested */}
                    <h1 className={styles.title}>{work.title}</h1>
                    <div className={styles.tags}>
                        {work.tags && work.tags.map(tag => (
                            <Link key={tag.id} href={`/works?tag=${tag.name}`} className={styles.tag}>
                                {tag.name}
                            </Link>
                        ))}
                    </div>
                </header>

                {(() => {
                    const youtubeId = work.thumbnail ? null : extractYouTubeId(work.content);
                    const heroUrl = work.thumbnail
                        ? `${work.thumbnail.url}?w=1200&fm=webp&q=85`
                        : youtubeId
                            ? getYouTubeThumbnail(youtubeId)
                            : null;
                    if (!heroUrl) return null;
                    return (
                        <div className={styles.thumbnailWrapper}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={heroUrl}
                                alt={work.title}
                                className={styles.thumbnail}
                            />
                        </div>
                    );
                })()}

                <div
                    className={styles.content}
                    dangerouslySetInnerHTML={{ __html: content }}
                />
            </div>
        </article>
    );
}
