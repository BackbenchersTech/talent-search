import { cn } from '@/lib/utils/cn';
import { ReactNode } from 'react';

export const WarningNotice = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <p
    className={cn(
      'rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800',
      className,
    )}
  >
    {children}
  </p>
);
