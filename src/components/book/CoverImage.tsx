import { useState } from 'react';
import { getOriginalCover } from '../../domain/book';
import { BookIcon } from '../common/icons';
import styles from './CoverImage.module.css';

type CoverImageProps = { thumbnail: string; isLarge?: boolean };

/** 크게 볼 때는 원본 표지를 쓴다. 받지 못하면 썸네일, 그것도 없으면 책 아이콘을 보여 준다. */
export function CoverImage({ thumbnail, isLarge = false }: CoverImageProps) {
  const [failed, setFailed] = useState<string[]>([]);
  const sources = isLarge ? [getOriginalCover(thumbnail), thumbnail] : [thumbnail];
  const src = sources.find((source) => source && !failed.includes(source));
  if (!src) return <BookIcon className={styles.icon} />;

  return <img src={src} alt="" loading="lazy" onError={() => setFailed([...failed, src])} />;
}
