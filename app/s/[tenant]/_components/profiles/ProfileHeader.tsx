import { LocationAndAvailabilityLine } from '@/app/s/[tenant]/_components/candidates/LocationAndAvailabilityLine';
import { formatBillRate } from '@/app/s/[tenant]/_utils/billRate';
import { Profile, ProfileDetailData } from '@/lib/data/profiles/profileTypes';
import { ReactNode } from 'react';
import {
  EditableProfileCandidate,
  EditProfileDetailsButton,
} from './EditProfileDetailsDialog';
import { ProfileStatusBadge } from './ProfileStatusBadge';

interface ProfileHeaderProps {
  profile: ProfileDetailData & Partial<Pick<Profile, 'status'>>;
  candidate?: EditableProfileCandidate;
  editable?: boolean;
  hideStatus?: boolean;
  // Only passed on a share page that shows names
  candidateName?: string;
  /** Left-aligned actions slot */
  actions?: ReactNode;
  /** Right-aligned actions slot */
  endActions?: ReactNode;
}

export const ProfileHeader = ({
  profile,
  candidate,
  editable = false,
  hideStatus = false,
  candidateName,
  actions,
  endActions,
}: ProfileHeaderProps) => {
  const { title, refCode, status } = profile;
  const billRate = formatBillRate(profile);

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex justify-between max-lg:gap-6'>
        <div className='flex flex-col gap-2'>
          <div className='flex flex-col items-start gap-1'>
            <div className='flex flex-wrap items-center gap-2'>
              <h1 className='text-2xl font-medium tracking-tight text-gray-900'>
                {candidateName || title}
              </h1>

              {!hideStatus && status && <ProfileStatusBadge status={status} />}

              {editable && candidate && (
                <EditProfileDetailsButton profile={profile} candidate={candidate} />
              )}
            </div>

            <p className='text-sm text-gray-500'>
              {candidateName ? title : `Ref: ${refCode}`}
            </p>

            {billRate && (
              <h2 className='text-xl font-medium sm:hidden'>{`${billRate} / hour`}</h2>
            )}
          </div>

          {candidate && (
            <LocationAndAvailabilityLine
              candidate={candidate}
              addAvailability={
                editable && (
                  <EditProfileDetailsButton
                    profile={profile}
                    candidate={candidate}
                    trigger='addAvailability'
                  />
                )
              }
            />
          )}
        </div>

        {billRate && (
          <div className='flex flex-col items-end max-sm:hidden'>
            <h2 className='text-[26px] font-semibold max-sm:text-2xl'>{billRate}</h2>

            {/* TODO: need a rate range descriptor that we can get from an enum */}
            <div className='text-[14px] text-gray-500'>per hour</div>
          </div>
        )}
      </div>

      {(actions || endActions) && (
        <div className='flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between'>
          <div className='flex flex-wrap items-center gap-1.5'>{actions}</div>

          {endActions && (
            <div className='flex flex-wrap items-center gap-1.5'>{endActions}</div>
          )}
        </div>
      )}
    </div>
  );
};
