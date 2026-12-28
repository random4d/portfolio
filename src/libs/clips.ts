/** 一覧のカードで流す短い映像がある作品のスラッグ。映像は public/clips/<スラッグ>.mp4 に置く */
const CLIP_SLUGS = new Set([
    'draw-tokyo-3',
    'duree',
    'flux',
    'ghostweaver',
    'iamas2021-motiongraphics',
    'iamas2022-motiongraphics',
    'nxpc-live-vol-44',
    'nxpc-live-vol-46',
    'nxpc-live-vol-47',
    'nxpc-live-vol-48',
    'osint',
    'sheeno-mirin-performance-set',
    'sphere',
    'supernova-fest',
    'synesthesia-app',
    'virtual-hallucinogen',
]);

export const getClipUrl = (slug: string): string | undefined =>
    CLIP_SLUGS.has(slug) ? `/clips/${slug}.mp4` : undefined;
