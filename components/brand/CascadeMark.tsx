import { cn } from '@/lib/utils/cn';
import { CASCADE_HEIGHT, CASCADE_WIDTH, CascadeBars } from './CascadeBars';

export const CascadeMark = ({ className }: { className?: string }) => {
  return (
    <svg
      aria-hidden='true'
      viewBox={`0 0 ${CASCADE_WIDTH} ${CASCADE_HEIGHT}`}
      fill='currentColor'
      className={cn('h-[1em] w-auto', className)}
    >
      <CascadeBars />
    </svg>
  );
};
