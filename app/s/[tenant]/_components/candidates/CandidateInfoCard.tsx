import { CandidateSdrSelect } from '@/app/s/[tenant]/_components/candidates/CandidateSdrSelect';
import { EditInternalDetailsDialog } from '@/app/s/[tenant]/_components/candidates/EditInternalDetailsDialog';
import { InfoCard } from '@/app/s/[tenant]/_components/InfoCard';
import { InfoItem } from '@/app/s/[tenant]/_components/InfoItem';
import {
  CandidateInternalDetails,
  CandidateSdr,
  WORK_AUTHORIZATION_LABELS,
} from '@/lib/data/candidates/candidateTypes';
import {
  CurrencyDollarIcon,
  EnvelopeIcon,
  IdentificationIcon,
  PhoneIcon,
  UserIcon,
} from '@heroicons/react/24/outline';

const formatPayRate = (min?: number, max?: number, percentage?: number) => {
  if (percentage !== undefined) return `${percentage}% of bill rate`;

  const rates = [min, max].filter((rate) => rate !== undefined);

  if (!rates.length) return undefined;

  return `${rates.map((rate) => `$${rate}`).join(' – ')}/hr`;
};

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
    <InfoCard
      title='Internal details'
      note='not shown publicly'
      action={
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
      }
      className={className}
    >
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
    </InfoCard>
  );
};
