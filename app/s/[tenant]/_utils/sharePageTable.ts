import { SharePageStatus } from '@/lib/data/sharePages/sharePageTypes';

export const parseSharePageStatus = (
  status?: string | null,
): SharePageStatus | undefined =>
  Object.values(SharePageStatus).find((value) => value === status);
