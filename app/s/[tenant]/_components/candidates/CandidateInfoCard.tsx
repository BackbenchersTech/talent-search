import { CandidateSdrSelect } from '@/app/s/[tenant]/_components/candidates/CandidateSdrSelect';
import { EditInternalDetailsDialog } from '@/app/s/[tenant]/_components/candidates/EditInternalDetailsDialog';
import {
  CandidateInternalDetails,
  CandidateSdr,
  WORK_AUTHORIZATION_LABELS,
} from '@/lib/data/candidates/candidateTypes';
import { cn } from '@/lib/utils/cn';
import {
  CurrencyDollarIcon,
  EnvelopeIcon,
  IdentificationIcon,
  PhoneIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import { ComponentType, ReactNode, SVGProps } from 'react';

const formatPayRate = (min?: number, max?: number, percentage?: number) => {
  if (percentage !== undefined) return `${percentage}% of bill rate`;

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

    <div className='text-sm font-medium break-words'>
      {children || <span className='font-normal text-gray-400'>Not added</span>}
    </div>
  </div>
);

interface CandidateInfoCardProps {
  candidate: CandidateInternalDetails;
  sdr: CandidateSdr;
  className?: string;
}

export const CandidateInfoCard = ({
  candidate,
  sdr,
  className,
}: CandidateInfoCardProps) => {
  const { email, phone, workAuthorization, payRateMin, payRateMax, payPercentage } =
    candidate;

  return (
    <div className={cn('rounded-md bg-gray-100', className)}>
      <div className='flex items-center justify-between pr-2'>
        <h2 className='flex items-center gap-1 p-3 font-medium'>
          Internal details
          <span className='text-sm font-normal text-gray-500'>· not shown publicly</span>
        </h2>

        <EditInternalDetailsDialog
          candidate={{
            email,
            phone,
            workAuthorization,
            payRateMin,
            payRateMax,
            payPercentage,
          }}
        />
      </div>

      <div className='mx-0.5 mb-1 rounded-md bg-white p-3 shadow-sm ring-1 ring-gray-100'>
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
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
            icon={IdentificationIcon}
            label='Work authorization'
            className='lg:border-l lg:border-gray-200 lg:pl-4'
          >
            {workAuthorization && WORK_AUTHORIZATION_LABELS[workAuthorization]}
          </InfoItem>

          <InfoItem
            icon={CurrencyDollarIcon}
            label='Pay rate'
            className='sm:border-l sm:border-gray-200 sm:pl-4'
          >
            {formatPayRate(payRateMin, payRateMax, payPercentage)}
          </InfoItem>
        </div>

        <InfoItem
          icon={UserIcon}
          label='Assigned to'
          className='mt-3 border-t border-gray-200 pt-3'
        >
          <CandidateSdrSelect sdr={sdr} />
        </InfoItem>
      </div>
    </div>
  );
};
