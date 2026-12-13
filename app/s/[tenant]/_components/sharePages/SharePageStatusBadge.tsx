import { StatusBadge, StatusTone } from '@/app/s/[tenant]/_components/StatusBadge';
import {
  SHARE_PAGE_STATUS_LABELS,
  SharePageStatus,
} from '@/lib/data/sharePages/sharePageTypes';

const STATUS_TONES: Record<SharePageStatus, StatusTone> = {
  published: 'success',
  draft: 'neutral',
};

export const SharePageStatusBadge = ({ status }: { status: SharePageStatus }) => (
  <StatusBadge tone={STATUS_TONES[status]} label={SHARE_PAGE_STATUS_LABELS[status]} />
);
