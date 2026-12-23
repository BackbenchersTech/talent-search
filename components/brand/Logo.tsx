import { cn } from '@/lib/utils/cn';
import { CASCADE_HEIGHT, CASCADE_WIDTH, CascadeBars } from './CascadeBars';
import {
  WORDMARK_HEIGHT,
  WORDMARK_TOP,
  WORDMARK_WIDTH,
  WORDMARK_X_HEIGHT,
  WordmarkPath,
} from './WordmarkPath';

const MARK_GAP = 325;
const markScale = WORDMARK_X_HEIGHT / CASCADE_HEIGHT;
const wordmarkX = CASCADE_WIDTH * markScale + MARK_GAP;

export const Logo = ({ className }: { className?: string }) => {
  return (
    <svg
      role='img'
      aria-label='Cruflo'
      viewBox={`0 ${WORDMARK_TOP} ${wordmarkX + WORDMARK_WIDTH} ${WORDMARK_HEIGHT}`}
      fill='currentColor'
      className={cn('block w-auto', className)}
    >
      <g transform={`translate(0 ${-WORDMARK_X_HEIGHT}) scale(${markScale})`}>
        <CascadeBars />
      </g>
      <g transform={`translate(${wordmarkX} 0)`}>
        <WordmarkPath />
      </g>
    </svg>
  );
};
