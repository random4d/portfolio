import Link from 'next/link';
import styles from './page.module.css';
import { notFound, permanentRedirect } from 'next/navigation';
import { getWorkSlug, toWorkKey } from '@/libs/slug';
import { embedVideoLinks } from '@/libs/embeds';
import { getTagHref } from '@/libs/tags';
import { getPublishedWorks, getRelatedWorks, getWorkHref, summarizeWork } from '@/libs/works';
import WorkCard from '@/components/Projects/WorkCard';
import projectStyles from '@/components/Projects/Projects.module.css';
import { extractYouTubeId, getYouTubeThumbnail } from '@/libs/thumbnail';

export const revalidate = 60;

const RELATED_COUNT = 3;

export async function generateStaticParams() {
    // 本文と同じ取得結果から作る。別々に取ると、公開直後の作品が 404 のまま書き出されることがある
    const contents = await getPublishedWorks();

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
    const contents = await getPublishedWorks();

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
        permanentRedirect(getWorkHref(work));
    }

    const content = await embedVideoLinks(work.content ?? '');
    const relatedWorks = getRelatedWorks(work, contents, RELATED_COUNT).map(summarizeWork);

    return (
        <article className={styles.article}>
            <div className="container">
                <header className={styles.header}>
                    {/* Date and ID removed as requested */}
                    <h1 className={styles.title}>{work.title}</h1>
                    <div className={styles.tags}>
                        {work.tags && work.tags.map(tag => (
                            <Link key={tag.id} href={getTagHref(tag.name)} prefetch={false} className={styles.tag}>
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

                {relatedWorks.length > 0 && (
                    <section className={styles.related}>
                        <div className={projectStyles.sectionHeader}>
                            <h2 className={projectStyles.sectionTitle}>RELATED WORKS</h2>
                        </div>
                        <div className={projectStyles.grid}>
                            {relatedWorks.map((related) => (
                                <WorkCard key={related.id} work={related} />
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </article>
    );
}
