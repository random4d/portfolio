'use client';

import { useRef } from 'react';
import Link from 'next/link';
import styles from './Projects.module.css';
import { useVideoPreview } from './useVideoPreview';
import { getTagHref } from '@/libs/tags';
import type { WorkSummary } from '@/libs/works';

type Props = {
    work: WorkSummary;
    /** 一覧の中では、ページを読み直さずに絞り込みを切り替える */
    onSelectTag?: (tagName: string) => void;
};

const WorkCard = ({ work, onSelectTag }: Props) => {
    const previewRef = useRef<HTMLDivElement>(null);
    const { start, stop } = useVideoPreview(work.video, previewRef);

    return (
        <div
            className={styles.card}
            onPointerEnter={(event) => event.pointerType === 'mouse' && start()}
            onPointerLeave={stop}
        >
            <Link
                href={work.href}
                className={styles.cardLink}
                onFocus={(event) => event.currentTarget.matches(':focus-visible') && start()}
                onBlur={stop}
            >
                <div className={styles.image}>
                    {work.thumbnailUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                            src={work.thumbnailUrl}
                            alt={work.title}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            loading="lazy"
                        />
                    ) : (
                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>NO IMAGE</div>
                    )}
                    <div ref={previewRef} className={styles.preview} aria-hidden inert />
                </div>
                <h3 className={styles.cardTitle}>{work.title}</h3>
            </Link>
            <div className={styles.tags}>
                {work.tags.map(tag => (
                    <Link
                        key={tag.id}
                        href={getTagHref(tag.name)}
                        prefetch={false}
                        className={styles.tagButton}
                        onNavigate={
                            onSelectTag &&
                            ((event) => {
                                event.preventDefault();
                                onSelectTag(tag.name);
                            })
                        }
                    >
                        {tag.name}
                    </Link>
                ))}
            </div>
        </div>
    );
};

export default WorkCard;
