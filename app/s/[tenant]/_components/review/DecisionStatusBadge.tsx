import { StatusBadge, StatusTone } from '@/app/s/[tenant]/_components/StatusBadge';
import { RecipientDecision } from '@/lib/data/sharePages/sharePageTypes';

const DECISION_TONES: Record<RecipientDecision, StatusTone> = {
  shortlist: 'success',
  pass: 'danger',
};

const DECISION_LABELS: Record<RecipientDecision, string> = {
  shortlist: 'Shortlisted',
  pass: 'Passed',
};

interface DecisionStatusBadgeProps {
  decision: RecipientDecision;
  // whose decision it is, where more than one person's can show
  name?: string;
}

export const DecisionStatusBadge = ({ decision, name }: DecisionStatusBadgeProps) => (
  <StatusBadge
    tone={DECISION_TONES[decision]}
    label={name ? `${name}: ${DECISION_LABELS[decision]}` : DECISION_LABELS[decision]}
  />
);
