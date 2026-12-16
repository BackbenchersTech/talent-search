import { cn } from '@/lib/utils/cn';

const DEFAULT_TAIL_LENGTH = 16;

interface MiddleEllipsisProps {
  text: string;
  /** How many characters at the end always stay visible. */
  tailLength?: number;
  className?: string;
}

export const MiddleEllipsis = ({
  text,
  tailLength = DEFAULT_TAIL_LENGTH,
  className,
}: MiddleEllipsisProps) => {
  if (text.length <= tailLength) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={cn('flex min-w-0 whitespace-nowrap', className)} title={text}>
      <span className='truncate'>{text.slice(0, -tailLength)}</span>
      <span className='shrink-0'>{text.slice(-tailLength)}</span>
    </span>
  );
};
