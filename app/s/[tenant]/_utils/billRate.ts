import { Profile } from '@/lib/data/profiles/profileTypes';

export const formatBillRate = ({
  billRateMin,
  billRateMax,
}: Pick<Profile, 'billRateMin' | 'billRateMax'>) =>
  billRateMin ? `$${billRateMin}${billRateMax ? ` - ${billRateMax}` : ''}` : null;
