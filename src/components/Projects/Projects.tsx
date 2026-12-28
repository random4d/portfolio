'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import styles from './Projects.module.css';
import ClipCard from './ClipCard';
import { CARD_SIZES } from '@/libs/thumbnail';
import type { WorkCard } from '@/libs/works';
import { getTagHref, isGenreTag, isSameTag } from '@/libs/tags';

type Props = {
    projects: WorkCard[];
};

const FIXED_TAGS = ['media_art', 'VJ'];

/** 絞り込みに並べるタグ。作品ジャンルだけを、いつもの2つの後ろに作品の多い順で続ける */
const getFilterTags = (projects: WorkCard[]) => {
    const counts = new Map<string, number>();
    for (const tag of projects.flatMap(project => project.tags).filter(isGenreTag)) {
        counts.set(tag.name, (counts.get(tag.name) ?? 0) + 1);
    }
    const otherTags = [...counts.keys()]
        .filter(name => !FIXED_TAGS.some(fixed => isSameTag(fixed, name)))
        .sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b));
    return [...FIXED_TAGS, ...otherTags];
};

const Projects = ({ projects }: Props) => {
    const tagParam = useSearchParams().get('tag');
    // Default to 'all' when no tag param is set
    const effectiveFilterTag = !tagParam || tagParam === 'all' ? null : tagParam;

    const filteredProjects = useMemo(() => {
        // Sort by `date` field (falls back to publishedAt), newest first
        const getSortTime = (p: WorkCard) => (p.date ? new Date(p.date).getTime() : 0);
        const byDateDesc = (a: WorkCard, b: WorkCard) => getSortTime(b) - getSortTime(a);

        if (!effectiveFilterTag) {
            // 'all' view: featured first (newest first), then others (newest first)
            const isFeatured = (p: WorkCard) =>
                p.tags.some(tag => tag.name.toLowerCase() === 'featured');
            const featured = projects.filter(isFeatured).sort(byDateDesc);
            const others = projects.filter(p => !isFeatured(p)).sort(byDateDesc);
            return [...featured, ...others];
        }
        return projects
            .filter(project =>
                project.tags.some(tag => isSameTag(tag.name, effectiveFilterTag))
            )
            .sort(byDateDesc);
    }, [projects, effectiveFilterTag]);

    // 年や所属などは絞り込みに並べないが、それで絞っているあいだは選択中として出す
    const filterTags = getFilterTags(projects);
    const activeTag = effectiveFilterTag && projects
        .flatMap(project => project.tags)
        .find(tag => isSameTag(tag.name, effectiveFilterTag));
    if (activeTag && !isGenreTag(activeTag)) {
        filterTags.push(activeTag.name);
    }

    // ページを読み直さずに URL だけを書き換える。useSearchParams が追従し、戻る・共有もそのまま効く
    const handleNavigate = (href: string) => (event: { preventDefault: () => void }) => {
        event.preventDefault();
        window.history.pushState(null, '', href);
    };

    if (!projects || projects.length === 0) {
        return (
            <section className={styles.projects}>
                <div className="container">
                    <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>No works found</p>
                </div>
            </section>
        );
    }

    return (
        <section className={styles.projects}>
            <div className="container">
                <div className={styles.sectionHeader}>
                    <span className={styles.sectionTitle}>SELECTED WORKS</span>
                </div>

                <div className={styles.tagFilter}>
                    <Link
                        href="/"
                        prefetch={false}
                        className={`${styles.filterButton} ${!effectiveFilterTag ? styles.active : ''}`}
                        aria-current={!effectiveFilterTag || undefined}
                        onNavigate={handleNavigate('/')}
                    >
                        All
                    </Link>
                    {filterTags.map(tagName => {
                        const isActive = !!effectiveFilterTag && isSameTag(tagName, effectiveFilterTag);
                        // 選択中のタグは、もう一度押すと外れる
                        const href = isActive ? '/' : getTagHref(tagName);
                        return (
                            <Link
                                key={tagName}
                                href={href}
                                prefetch={false}
                                className={`${styles.filterButton} ${isActive ? styles.active : ''}`}
                                aria-current={isActive || undefined}
                                onNavigate={handleNavigate(href)}
                            >
                                {tagName}
                            </Link>
                        );
                    })}
                </div>

                <div className={styles.grid}>
                    {filteredProjects.map((project, index) => {
                        const { thumbnail } = project;
                        // 最初に見える1段だけ先に読み、残りは近づいてから読む
                        const isFirstRow = index < 3;
                        return (
                        <ClipCard key={project.id} clip={project.clip}>{(clip) => (<>
                            <Link href={`/works/${project.slug}`} className={styles.cardLink}>
                                <div className={styles.image}>
                                    {thumbnail ? (
                                        /* eslint-disable-next-line @next/next/no-img-element */
                                        <img
                                            sizes={thumbnail.srcSet && CARD_SIZES}
                                            srcSet={thumbnail.srcSet}
                                            src={thumbnail.src}
                                            alt={project.title}
                                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                            loading={isFirstRow ? 'eager' : 'lazy'}
                                            fetchPriority={index === 0 ? 'high' : undefined}
                                        />
                                    ) : (
                                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>NO IMAGE</div>
                                    )}
                                    {clip}
                                </div>
                                <h3 className={styles.cardTitle}>{project.title}</h3>
                            </Link>
                            <div className={styles.tags}>
                                {project.tags.map(tag => (
                                    <Link
                                        key={tag.id}
                                        href={getTagHref(tag.name)}
                                        prefetch={false}
                                        className={styles.tagButton}
                                        onNavigate={handleNavigate(getTagHref(tag.name))}
                                    >
                                        {tag.name}
                                    </Link>
                                ))}
                            </div>
                        </>)}</ClipCard>
                        );
                    })}
                </div>

                {filteredProjects.length === 0 && (
                    <p style={{ textAlign: 'center', color: 'var(--text-secondary)', marginTop: '2rem' }}>
                        No items found
                    </p>
                )}
            </div>
        </section>
    );
};

export default Projects;
