'use client';

import { CopyableField } from '@/app/s/[tenant]/_components/profiles/CopyableField';
import { tenantUrl } from '@/lib/tenancy/paths';
import { useParams } from 'next/navigation';

interface ShareProfileLinkProps {
  profileId: string;
}

export const ShareProfileLink = ({ profileId }: ShareProfileLinkProps) => {
  const { tenant } = useParams<{ tenant: string }>();

  return (
    <CopyableField
      label='Public link'
      value={`${tenantUrl(tenant)}?profileId=${profileId}`}
      noun='link'
      description='Anyone can view. Candidate name hidden.'
    />
  );
};
