'use client';

import { NotFoundState } from '@/app/s/[tenant]/_components/NotFoundState';
import { RequestInterviewDialog } from '@/app/s/[tenant]/_components/requests/RequestInterviewDialog';
import { ShortlistToggleButton } from '@/app/s/[tenant]/_components/shortlist/ShortlistToggleButton';
import { Button } from '@/components/ui/button';
import { CandidateLocationAndAvailability } from '@/lib/data/candidates/candidateTypes';
import { EducationDetailData } from '@/lib/data/education/educationTypes';
import { ExperienceDetailData } from '@/lib/data/experiences/experienceTypes';
import { ProfileDetailData } from '@/lib/data/profiles/profileTypes';
import { ChevronDoubleRightIcon } from '@heroicons/react/24/outline';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ReactNode } from 'react';
import { ProfileDetailContent } from './ProfileDetailContent';
import { ProfileHeader } from './ProfileHeader';

// top-14 matches the height of the public header (h-14 in the (public) layout), so the
// header's buttons stay visible and clickable while the panel is open.
const Panel = ({ children, footer }: { children: ReactNode; footer?: ReactNode }) => (
  <aside className='fixed top-14 right-0 bottom-0 z-30 flex w-full flex-col bg-white lg:w-1/2'>
    <div className='min-h-0 flex-1 overflow-y-auto px-8 pt-5 pb-6'>{children}</div>

    {footer && <div className='shrink-0 border-t px-8 py-4'>{footer}</div>}
  </aside>
);

export const ProfileDetailClient = ({
  profile,
  candidate,
  candidateName,
  education,
  experiences,
}: {
  profile?: ProfileDetailData;
  candidate?: CandidateLocationAndAvailability;
  // Only passed on a share page that shows names
  candidateName?: string;
  education: EducationDetailData[];
  experiences: ExperienceDetailData[];
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const closeHref = (() => {
    const params = new URLSearchParams(searchParams);
    params.delete('profileId');

    const qs = params.toString();

    return qs ? `${pathname}?${qs}` : pathname;
  })();

  const closePanel = () => {
    router.push(closeHref);
  };

  if (!profile) {
    return (
      <Panel>
        <NotFoundState
          primaryText='Couldn&lsquo;t find what you were looking for'
          secondaryText='This profile doesn&lsquo;t exist or may have been deleted.'
          backHref={closeHref}
          backLabel='Go back'
        />
      </Panel>
    );
  }

  return (
    <Panel
      footer={
        <div className='flex items-center gap-3'>
          <RequestInterviewDialog
            className='flex-1'
            profileId={profile.id}
            title={profile.title}
            refCode={profile.refCode}
            candidateName={candidateName}
          />
          <ShortlistToggleButton profileId={profile.id} />
        </div>
      }
    >
      <div className='flex items-center'>
        <Button
          variant='ghost'
          className='cursor-pointer rounded-md p-2! transition hover:bg-gray-100'
          onClick={closePanel}
        >
          <ChevronDoubleRightIcon className='stroke-1.5 size-5 text-gray-400' />
        </Button>
      </div>

      <article>
        <div className='lg:pt-8'>
          <ProfileHeader
            profile={profile}
            candidate={candidate}
            candidateName={candidateName}
            hideStatus
          />
        </div>

        <ProfileDetailContent
          profile={profile}
          education={education}
          experiences={experiences}
        />
      </article>
    </Panel>
  );
};
