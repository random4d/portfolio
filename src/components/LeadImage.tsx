'use client';

import type { ComponentProps } from 'react';
import { COLUMN_SIZES } from '@/libs/image';

/**
 * 作品ページの先頭の画像。クライアント側の部品にしているのは、サーバー側の <img> だと、
 * ほかのページがリンク先を先読みしたときに画像まで読み込まれてしまうため
 */
const LeadImage = (props: ComponentProps<'img'>) => (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img sizes={COLUMN_SIZES} fetchPriority="high" {...props} />
);

export default LeadImage;
