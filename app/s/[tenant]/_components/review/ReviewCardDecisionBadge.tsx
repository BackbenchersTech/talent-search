'use client';

import { DecisionStatusBadge } from '@/app/s/[tenant]/_components/review/DecisionStatusBadge';
import { useReview } from '@/app/s/[tenant]/_components/review/reviewContext';

export const ReviewCardDecisionBadge = ({ profileId }: { profileId: string }) => {
  const decision = useReview()?.getDecision(profileId);

  return decision ? <DecisionStatusBadge decision={decision} /> : null;
};
