import { Tag } from '@/types/microcms';

export const isSameTag = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export const isYearTag = (name: string) => /^\d{4}$/.test(name);

/** 作品ジャンルではない、目印や所属のタグ（microCMS のタグ ID） */
const NON_GENRE_TAG_IDS = [
    'scqto0phver5', // featured
    'cmsuyesbui0', // Studio Gnu
    'a61k_oe-jo', // SPEKTRA
];

/** 作品ジャンルのタグか。CMS で足したタグは、上の一覧に入れないかぎりジャンルとして扱う */
export const isGenreTag = ({ id, name }: Pick<Tag, 'id' | 'name'>) =>
    !isYearTag(name) && !NON_GENRE_TAG_IDS.includes(id);

/** タグの行き先。サイト内のタグはすべてここへ集める */
export const getTagHref = (name: string) => `/?tag=${encodeURIComponent(name)}`;
