'use client';

import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import styles from './Projects.module.css';

// 通り過ぎただけのカードの映像は読み込まない
const HOVER_DELAY = 150;
const CAN_PLAY = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

const Clip = ({ src }: { src: string }) => {
    const ref = useRef<HTMLVideoElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);

    useEffect(() => {
        const video = ref.current;
        if (!video) return;
        video.src = src;
        // 読み込めないときや、始まる前に離れたときは画像のまま
        video.play().catch(() => {});
        return () => {
            // 外すだけだと読み込みが続くことがあるので、ここで打ち切る
            video.removeAttribute('src');
            video.load();
        };
    }, [src]);

    return (
        <video
            ref={ref}
            className={`${styles.clip} ${isPlaying ? styles.clipPlaying : ''}`}
            muted
            loop
            playsInline
            aria-hidden
            tabIndex={-1}
            onPlaying={() => setIsPlaying(true)}
        />
    );
};

type Props = {
    clip?: string;
    children: (clip: ReactNode) => ReactNode;
};

/** マウスを乗せているあいだだけ短い映像を流すカード。映像は children に渡すので、画像の上に置く */
const ClipCard = ({ clip, children }: Props) => {
    const timer = useRef<number>(undefined);
    const [isActive, setIsActive] = useState(false);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    const handleEnter = (event: PointerEvent) => {
        if (!clip || event.pointerType !== 'mouse' || !window.matchMedia(CAN_PLAY).matches) return;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setIsActive(true), HOVER_DELAY);
    };

    const handleLeave = () => {
        window.clearTimeout(timer.current);
        setIsActive(false);
    };

    return (
        <div className={styles.card} onPointerEnter={handleEnter} onPointerLeave={handleLeave}>
            {children(clip && isActive ? <Clip src={clip} /> : null)}
        </div>
    );
};

export default ClipCard;
