import { cn } from '@/lib/utils/cn';
import {
  WORDMARK_HEIGHT,
  WORDMARK_TOP,
  WORDMARK_WIDTH,
  WordmarkPath,
} from './WordmarkPath';

export const Wordmark = ({ className }: { className?: string }) => {
  return (
    <svg
      role='img'
      aria-label='Cruflo'
      viewBox={`0 ${WORDMARK_TOP} ${WORDMARK_WIDTH} ${WORDMARK_HEIGHT}`}
      fill='currentColor'
      className={cn('h-[1em] w-auto', className)}
    >
      <WordmarkPath />
    </svg>
  );
};
