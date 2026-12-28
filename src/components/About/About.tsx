import styles from './About.module.css';
import { About as AboutType, Performance, Exhibition, Work } from '@/types/microcms';
import Link from 'next/link';
import { getTagHref, isFeaturedTag, isYearTag } from '@/libs/tags';
import { getWorkHref } from '@/libs/works';

type Props = {
    data: AboutType;
    exhibitions: Exhibition[];
    performances: Performance[];
    logYears: number[];
    works: Work[]; // 公開中の作品
};

// サーバーのタイムゾーン（Vercel は UTC）に左右されないよう、日本時間で固定する
const dateFormatter = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return dateFormatter.format(d).replaceAll('/', '.');
};

/** Split rich HTML by <h1> tags into labeled sections */
const parseContentSections = (html: string): { label: string; html: string }[] => {
    const parts = html.split(/<h1[^>]*>(.*?)<\/h1>/i);
    // parts: [before_first_h1, label1, content1, label2, content2, ...]
    const sections: { label: string; html: string }[] = [];
    for (let i = 1; i < parts.length; i += 2) {
        const label = parts[i].trim();
        const content = (parts[i + 1] || '').trim();
        if (label) {
            sections.push({ label, html: content });
        }
    }
    return sections;
};

const WorkLink = ({ work }: { work?: Work }) =>
    work && (
        <Link href={getWorkHref(work)} className={styles.entryWorkLink}>
            View work →
        </Link>
    );

const EntryTags = ({ tags }: { tags: string[] }) =>
    tags.length > 0 && (
        <div className={styles.entryTags}>
            {tags.map((tag) => (
                <Link key={tag} href={getTagHref(tag)} prefetch={false} className={styles.entryTag}>
                    {tag}
                </Link>
            ))}
        </div>
    );

const About = ({ data, exhibitions, performances, logYears, works }: Props) => {
    if (!data) {
        return (
            <section className={styles.about}>
                <div className={styles.container}>
                    <p className={styles.loading}>Loading...</p>
                </div>
            </section>
        );
    }

    const safeExhibitions = Array.isArray(exhibitions) ? exhibitions : [];
    const safePerformances = Array.isArray(performances) ? performances : [];

    // works_link は非公開の作品も指せる。公開ページがあるものだけリンクにする
    const findPublished = (linked?: Work) => works.find((work) => work.id === linked?.id);

    const publishedTags = new Set(works.flatMap((work) => work.tags?.map((tag) => tag.name) ?? []));

    // 作品のタグを使い、年だけは作品の制作年ではなく、その展示・ライブの年にする
    const getEntryTags = (linked: Work | undefined, date: string) => {
        const work = findPublished(linked);
        if (!work) return [];
        const year = formatDate(date).slice(0, 4);
        const names = work.tags?.map((tag) => tag.name) ?? [];
        return [
            ...(publishedTags.has(year) ? [year] : []),
            ...names.filter((name) => !isYearTag(name) && !isFeaturedTag(name)),
        ];
    };

    // Sort exhibitions by start_date desc
    const sortedExhibitions = [...safeExhibitions].sort((a, b) => {
        const aTime = a.start_date ? new Date(a.start_date).getTime() : 0;
        const bTime = b.start_date ? new Date(b.start_date).getTime() : 0;
        return bTime - aTime;
    });

    // Sort performances by event_date desc
    const sortedPerformances = [...safePerformances].sort((a, b) => {
        const aTime = a.event_date ? new Date(a.event_date).getTime() : 0;
        const bTime = b.event_date ? new Date(b.event_date).getTime() : 0;
        return bTime - aTime;
    });

    return (
        <section className={styles.about}>
            <div className={styles.container}>
                <div className={styles.inner}>
                    {/* Biography */}
                    <section className={styles.section}>
                        <span className={styles.sectionLabel}>BIOGRAPHY</span>
                        <div
                            className={styles.bioContent}
                            dangerouslySetInnerHTML={{ __html: data.content || '' }}
                        />
                    </section>

                    {/* Exhibition */}
                    {sortedExhibitions.length > 0 && (
                        <section className={styles.section}>
                            <span className={styles.sectionLabel}>EXHIBITION</span>
                            <ul className={styles.entryList}>
                                {sortedExhibitions.map((exh) => (
                                    <li key={exh.id} className={styles.entry}>
                                        <span className={styles.entryDate}>
                                            {formatDate(exh.start_date)}
                                            {exh.end_date && ` – ${formatDate(exh.end_date)}`}
                                        </span>
                                        <div className={styles.entryBody}>
                                            {exh.exhibition_link ? (
                                                <a
                                                    href={exh.exhibition_link}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className={styles.entryTitle}
                                                >
                                                    {exh.exhibition_title} ↗
                                                </a>
                                            ) : (
                                                <span className={styles.entryTitle}>
                                                    {exh.exhibition_title}
                                                </span>
                                            )}
                                            <EntryTags tags={getEntryTags(exh.works_link, exh.start_date)} />
                                        </div>
                                        <WorkLink work={findPublished(exh.works_link)} />
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    {/* Performance */}
                    {sortedPerformances.length > 0 && (
                        <section className={styles.section}>
                            <span className={styles.sectionLabel}>PERFORMANCE</span>
                            <ul className={styles.entryList}>
                                {sortedPerformances.map((perf) => (
                                    <li key={perf.id} className={styles.entry}>
                                        <span className={styles.entryDate}>
                                            {formatDate(perf.event_date)}
                                        </span>
                                        <div className={styles.entryBody}>
                                            {perf.event_link ? (
                                                <a
                                                    href={perf.event_link}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className={styles.entryTitle}
                                                >
                                                    {perf.event_title} ↗
                                                </a>
                                            ) : (
                                                <span className={styles.entryTitle}>
                                                    {perf.event_title}
                                                </span>
                                            )}
                                            {perf.description && (
                                                <span className={styles.entryDesc}>
                                                    {perf.description}
                                                </span>
                                            )}
                                            <EntryTags tags={getEntryTags(perf.works_link, perf.event_date)} />
                                        </div>
                                        <WorkLink work={findPublished(perf.works_link)} />
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    {/* Log */}
                    <section className={styles.section}>
                        <span className={styles.sectionLabel}>LOG</span>
                        <div className={styles.yearTags}>
                            {logYears.map((year) => (
                                <Link key={year} href={`/?tag=${year}`} className={styles.yearTag}>
                                    {year}
                                </Link>
                            ))}
                        </div>
                    </section>

                    {/* Content2 — split by h1 into labeled sections */}
                    {data.content2 && parseContentSections(data.content2).map((sec, i) => (
                        <section key={i} className={styles.section}>
                            <span className={styles.sectionLabel}>{sec.label.toUpperCase()}</span>
                            <div
                                className={styles.bioContent}
                                dangerouslySetInnerHTML={{ __html: sec.html }}
                            />
                        </section>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default About;
