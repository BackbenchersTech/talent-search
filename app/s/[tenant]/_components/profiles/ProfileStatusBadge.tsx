import { StatusBadge, StatusTone } from '@/app/s/[tenant]/_components/StatusBadge';
import { PROFILE_STATUS_LABELS, ProfileStatus } from '@/lib/data/profiles/profileTypes';

const STATUS_TONES: Record<ProfileStatus, StatusTone> = {
  PUBLISHED: 'success',
  ARCHIVED: 'danger',
  DRAFT: 'neutral',
};

export const ProfileStatusBadge = ({ status }: { status: ProfileStatus }) => (
  <StatusBadge tone={STATUS_TONES[status]} label={PROFILE_STATUS_LABELS[status]} />
);
