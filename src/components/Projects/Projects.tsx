'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import styles from './Projects.module.css';
import WorkCard from './WorkCard';
import { getTagHref, isFeaturedTag, isSameTag, listTags } from '@/libs/tags';
import type { WorkSummary } from '@/libs/works';

type Props = {
    projects: WorkSummary[]; // 新しい順
};

const FIXED_TAGS = ['featured', 'media_art', 'VJ'];

const Projects = ({ projects }: Props) => {
    const [showAllTags, setShowAllTags] = useState(false);

    const tagParam = useSearchParams().get('tag');
    // Default to 'all' when no tag param is set
    const effectiveFilterTag = !tagParam || tagParam === 'all' ? null : tagParam;
    const isActive = (tagName: string) =>
        effectiveFilterTag !== null && isSameTag(tagName, effectiveFilterTag);

    // 'all' view: featured first (newest first), then others (newest first)
    const isFeatured = (project: WorkSummary) => project.tags.some(tag => isFeaturedTag(tag.name));
    const filteredProjects = effectiveFilterTag
        ? projects.filter(project => project.tags.some(tag => isActive(tag.name)))
        : [...projects.filter(isFeatured), ...projects.filter(p => !isFeatured(p))];

    const otherTags = listTags(projects).filter(
        tagName => !FIXED_TAGS.some(fixed => isSameTag(fixed, tagName))
    );
    // 閉じているときも、選択中のタグだけは見えるようにする
    const visibleTags = showAllTags ? FIXED_TAGS : [...FIXED_TAGS, ...otherTags.filter(isActive)];

    // URL だけを書き換える。useSearchParams が追従し、戻る・共有もそのまま効く
    const selectTag = (tagName: string | null) => {
        window.history.pushState(null, '', tagName ? getTagHref(tagName) : '/');
    };

    if (projects.length === 0) {
        return (
            <section className={styles.projects}>
                <div className="container">
                    <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>No works found</p>
                </div>
            </section>
        );
    }

    const renderFilter = (label: string, active: boolean, target: string | null) => (
        <Link
            key={label}
            href={target ? getTagHref(target) : '/'}
            prefetch={false}
            className={`${styles.filterButton} ${active ? styles.active : ''}`}
            aria-current={active || undefined}
            onNavigate={(event) => {
                event.preventDefault();
                selectTag(target);
            }}
        >
            {label}
        </Link>
    );
    // 選択中のタグは、もう一度押すと外れる
    const renderTagFilter = (tagName: string) =>
        renderFilter(tagName, isActive(tagName), isActive(tagName) ? null : tagName);

    return (
        <section className={styles.projects}>
            <div className="container">
                <div className={styles.sectionHeader}>
                    <span className={styles.sectionTitle}>SELECTED WORKS</span>
                    <button
                        type="button"
                        className={styles.allTagsToggle}
                        aria-expanded={showAllTags}
                        aria-controls="all-tags"
                        onClick={() => setShowAllTags(!showAllTags)}
                    >
                        すべてのタグ {showAllTags ? '−' : '+'}
                    </button>
                </div>

                <div className={styles.tagFilter}>
                    {renderFilter('All', !effectiveFilterTag, null)}
                    {visibleTags.map(renderTagFilter)}
                </div>

                <div id="all-tags" className={`${styles.tagFilter} ${styles.allTags}`} hidden={!showAllTags}>
                    {otherTags.map(renderTagFilter)}
                </div>

                <div className={styles.grid}>
                    {filteredProjects.map((project) => (
                        <WorkCard key={project.id} work={project} onSelectTag={selectTag} />
                    ))}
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
