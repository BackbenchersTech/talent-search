import { Candidate } from '@/lib/data/candidates/candidateTypes';
import { cn } from '@/lib/utils/cn';
import { CurrencyDollarIcon, EnvelopeIcon, PhoneIcon } from '@heroicons/react/24/outline';
import { ComponentType, ReactNode, SVGProps } from 'react';

const formatPayRate = (min?: number, max?: number) => {
  const rates = [min, max].filter((rate) => rate !== undefined);

  if (!rates.length) return undefined;

  return `${rates.map((rate) => `$${rate}`).join(' – ')}/hr`;
};

const InfoItem = ({
  icon: Icon,
  label,
  className,
  children,
}: {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  className?: string;
  children?: ReactNode;
}) => (
  <div className={cn('flex min-w-0 flex-col gap-1', className)}>
    <h3 className='flex items-center gap-1 text-sm text-gray-600'>
      <Icon className='h-5 w-5 text-gray-500' />
      {label}
    </h3>

    <p className='text-sm font-medium break-words'>
      {children || <span className='font-normal text-gray-400'>Not added</span>}
    </p>
  </div>
);

interface CandidateInfoCardProps {
  candidate: Pick<Candidate, 'email' | 'phone' | 'payRateMin' | 'payRateMax'>;
  className?: string;
}

export const CandidateInfoCard = ({ candidate, className }: CandidateInfoCardProps) => {
  const { email, phone, payRateMin, payRateMax } = candidate;

  return (
    <div className={cn('rounded-md bg-gray-100', className)}>
      <h2 className='flex items-center gap-1 p-3 font-medium'>
        Internal details
        <span className='text-sm font-normal text-gray-500'>· not shown publicly</span>
      </h2>

      <div className='mx-0.5 mb-1 rounded-md bg-white p-3 shadow-sm ring-1 ring-gray-100'>
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          <InfoItem icon={EnvelopeIcon} label='Email address'>
            {email && (
              <a href={`mailto:${email}`} className='hover:underline'>
                {email}
              </a>
            )}
          </InfoItem>

          <InfoItem
            icon={PhoneIcon}
            label='Phone number'
            className='sm:border-l sm:border-gray-200 sm:pl-4'
          >
            {phone && (
              <a href={`tel:${phone.replace(/\s/g, '')}`} className='hover:underline'>
                {phone}
              </a>
            )}
          </InfoItem>

          <InfoItem
            icon={CurrencyDollarIcon}
            label='Pay rate'
            className='lg:border-l lg:border-gray-200 lg:pl-4'
          >
            {formatPayRate(payRateMin, payRateMax)}
          </InfoItem>
        </div>
      </div>
    </div>
  );
};
