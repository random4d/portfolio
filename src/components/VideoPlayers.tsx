'use client';

import { useEffect } from 'react';

/** deferPlayers が置いた静止画を、押されたらプレーヤーに替える */
const VideoPlayers = () => {
    useEffect(() => {
        if (document.querySelector('lite-youtube')) {
            import('lite-youtube-embed');
        }

        const handleClick = (event: MouseEvent) => {
            const link = event.target instanceof Element && event.target.closest<HTMLElement>('a[data-vimeo-src]');
            if (!link) return;
            event.preventDefault();
            const iframe = document.createElement('iframe');
            iframe.src = link.dataset.vimeoSrc!;
            iframe.title = 'Vimeo video player';
            iframe.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
            iframe.allowFullscreen = true;
            iframe.referrerPolicy = 'strict-origin';
            iframe.style.cssText = 'position: absolute; inset: 0; width: 100%; height: 100%; border: 0;';
            link.replaceWith(iframe);
            iframe.focus();
        };
        document.addEventListener('click', handleClick);
        return () => document.removeEventListener('click', handleClick);
    }, []);

    return null;
};

export default VideoPlayers;
