import { StatusBadge, StatusTone } from '@/app/s/[tenant]/_components/StatusBadge';
import {
  CANDIDATE_STATUS_LABELS,
  CandidateStatus,
} from '@/lib/data/candidates/candidateTypes';

const STATUS_TONES: Record<CandidateStatus, StatusTone> = {
  ACTIVE: 'success',
  INACTIVE: 'danger',
};

export const CandidateStatusBadge = ({ status }: { status: CandidateStatus }) => (
  <StatusBadge tone={STATUS_TONES[status]} label={CANDIDATE_STATUS_LABELS[status]} />
);
