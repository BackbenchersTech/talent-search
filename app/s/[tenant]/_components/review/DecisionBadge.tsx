'use client';

import { useReview } from '@/app/s/[tenant]/_components/review/reviewContext';
import { StatusBadge } from '@/app/s/[tenant]/_components/StatusBadge';
import { RecipientDecision } from '@/lib/data/sharePages/sharePageTypes';

export const DecisionBadge = ({ profileId }: { profileId: string }) => {
  const decision = useReview()?.getDecision(profileId);

  if (!decision) return null;

  if (decision === RecipientDecision.SHORTLIST) {
    return <StatusBadge tone='success' label='Shortlisted' />;
  }

  return <StatusBadge tone='danger' label='Passed' />;
};
