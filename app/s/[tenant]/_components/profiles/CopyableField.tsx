'use client';

import { CopyButton } from '@/app/s/[tenant]/_components/CopyButton';
import { MiddleEllipsis } from '@/app/s/[tenant]/_components/MiddleEllipsis';
import { cn } from '@/lib/utils/cn';

interface CopyableFieldProps {
  label: string;
  value: string;
  /** What the value is called, as in "Copy link". */
  noun: string;
  description?: string;
  valueClassName?: string;
}

export const CopyableField = ({
  label,
  value,
  noun,
  description,
  valueClassName,
}: CopyableFieldProps) => (
  <div className='flex flex-col gap-2'>
    <p className='text-sm leading-none font-medium'>{label}</p>

    <div className='flex items-center gap-2'>
      <p
        className={cn(
          'min-w-0 flex-1 rounded-md bg-gray-50 px-3 py-2 text-sm select-all',
          valueClassName,
        )}
      >
        <MiddleEllipsis text={value} />
      </p>

      <CopyButton value={value} noun={noun} />
    </div>

    {description && <p className='text-sm text-gray-500'>{description}</p>}
  </div>
);
