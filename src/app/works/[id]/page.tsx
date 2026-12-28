import Link from 'next/link';
import styles from './page.module.css';
import { notFound, permanentRedirect } from 'next/navigation';
import { getWorkSlug, toWorkKey } from '@/libs/slug';
import { embedVideoLinks, extractLeadVideo } from '@/libs/embeds';
import { formatCredits, removeEmptyParagraphs, removeImage } from '@/libs/richText';
import { getTagHref } from '@/libs/tags';
import { getPublishedWorks } from '@/libs/works';

export const revalidate = 60;

// 映像があっても、先頭に写真（サムネイル画像）を置く作品（microCMS の作品 ID）。映像は本文の元の位置に出る
const PHOTO_LEAD_WORK_IDS = [
    '7k9pphu0smu6', // Virtual Hallucinogen
];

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
        permanentRedirect(`/works/${encodeURIComponent(slug)}`);
    }

    // 先頭に置くのは 1 つだけ。映像があれば映像、なければサムネイル画像にし、本文の同じものは外す
    const html = await embedVideoLinks(work.content ?? '');
    const leadsWithPhoto = !!work.thumbnail && PHOTO_LEAD_WORK_IDS.includes(work.id);
    const { player, content: body } = leadsWithPhoto
        ? { player: null, content: html }
        : extractLeadVideo(html);
    const thumbnail = player ? undefined : work.thumbnail;
    const isPortrait = thumbnail?.width && thumbnail.height && thumbnail.height > thumbnail.width;
    const content = formatCredits(
        removeEmptyParagraphs(thumbnail ? removeImage(body, thumbnail.url) : body)
    );

    return (
        <article className={styles.article}>
            <div className="container">
                <div className={styles.column}>
                    <header className={styles.header}>
                        {/* Date and ID removed as requested */}
                        <h1 className={styles.title}>{work.title}</h1>
                        <div className={styles.tags}>
                            {work.tags && work.tags.map(tag => (
                                <Link key={tag.id} href={getTagHref(tag.name)} className={styles.tag}>
                                    {tag.name}
                                </Link>
                            ))}
                        </div>
                    </header>

                    {player && (
                        <div className={styles.lead} dangerouslySetInnerHTML={{ __html: player }} />
                    )}
                    {thumbnail && (
                        <div className={styles.lead}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={`${thumbnail.url}?w=1600&fm=webp&q=85`}
                                alt={work.title}
                                width={thumbnail.width}
                                height={thumbnail.height}
                                className={isPortrait ? styles.portrait : styles.image}
                            />
                        </div>
                    )}

                    <div
                        className={styles.content}
                        dangerouslySetInnerHTML={{ __html: content }}
                    />
                </div>
            </div>
        </article>
    );
}
