import { cn } from '@/lib/utils/cn';
import { ComponentType, ReactNode, SVGProps } from 'react';

interface InfoItemProps {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  className?: string;
  children?: ReactNode;
}

export const InfoItem = ({ icon: Icon, label, className, children }: InfoItemProps) => (
  <div className={cn('flex min-w-0 flex-col gap-1', className)}>
    <h3 className='flex items-center gap-1 text-sm text-gray-600'>
      <Icon className='h-4 w-4 text-gray-500' />
      {label}
    </h3>

    <div className='text-sm font-medium break-words'>
      {children || <span className='font-normal text-gray-400'>Not added</span>}
    </div>
  </div>
);
