import { RefObject, useCallback, useEffect, useRef } from 'react';
import type { Video } from '@/libs/video';

// 公式の埋め込みプレーヤー API。最初に再生するときだけ読み込む
// https://developers.google.com/youtube/iframe_api_reference
// https://github.com/vimeo/player.js
type YouTubePlayer = {
    destroy: () => void;
    getDuration: () => number;
    playVideo: () => void;
    seekTo: (seconds: number, allowSeekAhead: boolean) => void;
};
type YouTubeApi = {
    Player: new (
        element: HTMLElement,
        options: {
            host?: string;
            width: string;
            height: string;
            videoId: string;
            playerVars: Record<string, string | number>;
            events: { onStateChange: (event: { data: number }) => void };
        }
    ) => YouTubePlayer;
    PlayerState: { ENDED: number; PLAYING: number };
};
type VimeoPlayer = {
    on: (event: 'timeupdate', callback: () => void) => void;
    ready: () => Promise<void>;
    setCurrentTime: (seconds: number) => Promise<number>;
    destroy: () => Promise<void>;
};
type VimeoApi = {
    Player: new (element: HTMLElement, options: Record<string, string | number | boolean>) => VimeoPlayer;
};

declare global {
    interface Window {
        YT?: YouTubeApi;
        onYouTubeIframeAPIReady?: () => void;
        Vimeo?: VimeoApi;
    }
}

const loadScript = (src: string) =>
    new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = () => resolve();
        script.onerror = () => {
            script.remove();
            reject(new Error(`Failed to load ${src}`));
        };
        document.head.append(script);
    });

/** 一度だけ読み込む。失敗したら次の機会にやり直す */
const once = <T,>(load: () => Promise<T>) => {
    let promise: Promise<T> | null = null;
    return () =>
        (promise ??= load().catch((error) => {
            promise = null;
            throw error;
        }));
};

const loadYouTube = once(
    () =>
        new Promise<YouTubeApi>((resolve, reject) => {
            window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
            loadScript('https://www.youtube.com/iframe_api').catch(reject);
        })
);

const loadVimeo = once(async () => {
    await loadScript('https://player.vimeo.com/api/player.js');
    return window.Vimeo!;
});

// 冒頭は黒画面やタイトルのことが多いので、少し進んだところから見せる
const START_SECONDS = 20;

type Mount = (video: Video, container: HTMLElement, onPlaying: () => void) => Promise<() => void>;

const mountYouTube: Mount = async ({ id }, container, onPlaying) => {
    const YT = await loadYouTube();
    // API がこの要素を iframe に置き換える
    const element = document.createElement('div');
    container.append(element);
    let hasStarted = false;
    const player = new YT.Player(element, {
        host: 'https://www.youtube-nocookie.com',
        width: '100%',
        height: '100%',
        videoId: id,
        playerVars: {
            autoplay: 1,
            mute: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            playsinline: 1,
            rel: 0,
            start: START_SECONDS,
        },
        events: {
            onStateChange: ({ data }) => {
                // loop パラメータは毎回 start の位置に戻り、短い動画ではすぐ終わってしまうので使わない
                const isTooShort = !hasStarted && player.getDuration() <= START_SECONDS;
                if (data === YT.PlayerState.ENDED || (data === YT.PlayerState.PLAYING && isTooShort)) {
                    hasStarted = true;
                    player.seekTo(0, true);
                    player.playVideo();
                } else if (data === YT.PlayerState.PLAYING) {
                    hasStarted = true;
                    onPlaying();
                }
            },
        },
    });

    return () => player.destroy();
};

const mountVimeo: Mount = async ({ id, hash }, container, onPlaying) => {
    const { Player } = await loadVimeo();
    const player = new Player(container, {
        ...(hash ? { url: `https://vimeo.com/${id}/${hash}` } : { id: Number(id) }),
        autoplay: true,
        muted: true,
        loop: true,
        controls: false,
        keyboard: false,
        dnt: true,
    });
    player
        .ready()
        .then(() => player.setCurrentTime(START_SECONDS).catch(() => 0)) // 短い動画は頭から
        .then(() => player.on('timeupdate', onPlaying))
        // 埋め込みが許可されていない動画など。サムネイルのままにする
        .catch(() => {});
    return () => void player.destroy().catch(() => {});
};

// 通り過ぎただけのカードでは読み込まない
const START_DELAY = 150;

// 同時に動くのは 1 枚だけ（マウスとキーボードで別のカードを指しているとき）
let stopCurrent: (() => void) | null = null;

/** containerRef の中に映像を無音で再生する。再生が始まったら data-playing を付ける */
export const useVideoPreview = (
    video: Video | null,
    containerRef: RefObject<HTMLElement | null>
) => {
    const stopRef = useRef<(() => void) | null>(null);

    const stop = useCallback(() => stopRef.current?.(), []);

    const start = useCallback(() => {
        const container = containerRef.current;
        if (!video || !container || stopRef.current) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        stopCurrent?.();

        let stopped = false;
        let unmount: (() => void) | null = null;

        const timer = window.setTimeout(async () => {
            const mount = video.provider === 'youtube' ? mountYouTube : mountVimeo;
            try {
                const cleanup = await mount(video, container, () => {
                    if (!stopped) container.dataset.playing = '';
                });
                if (stopped) cleanup();
                else unmount = cleanup;
            } catch {
                // 読み込めないときはサムネイルのまま
            }
            if (stopped) container.replaceChildren();
        }, START_DELAY);

        const stopThis = () => {
            stopped = true;
            window.clearTimeout(timer);
            delete container.dataset.playing;
            unmount?.();
            container.replaceChildren();
            stopRef.current = null;
            if (stopCurrent === stopThis) stopCurrent = null;
        };
        stopRef.current = stopThis;
        stopCurrent = stopThis;
    }, [video, containerRef]);

    useEffect(() => stop, [stop]);

    return { start, stop };
};
