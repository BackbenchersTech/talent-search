import { cn } from '@/lib/utils/cn';
import { ReactNode } from 'react';

interface InfoCardProps {
  title: string;
  /** Muted text after the title, such as "not shown publicly". */
  note?: string;
  /** Sits at the right of the header, usually an edit button. */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

export const InfoCard = ({ title, note, action, className, children }: InfoCardProps) => (
  <div className={cn('rounded-md bg-gray-100', className)}>
    <div className='flex items-center justify-between pr-2'>
      <h2 className='flex items-center gap-1 p-3 font-medium'>
        {title}
        {note && <span className='text-sm font-normal text-gray-500'>· {note}</span>}
      </h2>

      {action}
    </div>

    <div className='mx-0.5 mb-1 rounded-md bg-white p-3 shadow-sm ring-1 ring-gray-100'>
      {children}
    </div>
  </div>
);
