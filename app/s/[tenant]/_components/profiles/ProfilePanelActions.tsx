'use client';

import { RequestInterviewDialog } from '@/app/s/[tenant]/_components/requests/RequestInterviewDialog';
import { DecisionButtons } from '@/app/s/[tenant]/_components/review/DecisionButtons';
import { useReview } from '@/app/s/[tenant]/_components/review/reviewContext';
import { ShortlistToggleButton } from '@/app/s/[tenant]/_components/shortlist/ShortlistToggleButton';
import { ProfileDetailData } from '@/lib/data/profiles/profileTypes';

interface ProfilePanelActionsProps {
  profile: ProfileDetailData;
  candidateName?: string;
}

export const ProfilePanelActions = ({
  profile,
  candidateName,
}: ProfilePanelActionsProps) => {
  const review = useReview();

  if (review) {
    return <DecisionButtons profileId={profile.id} />;
  }

  return (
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
  );
};
