'use client';

import { CopyableField } from '@/app/s/[tenant]/_components/profiles/CopyableField';
import { Button } from '@/components/ui/button';
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatPasscode } from '@/lib/data/sharePages/sharePageTransforms';
import { CreatedSharePage } from '@/lib/data/sharePages/sharePageTypes';
import { tenantPath } from '@/lib/tenancy/paths';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface ShareProfileCreatedProps {
  page: CreatedSharePage;
  url: string;
}

export const ShareProfileCreated = ({ page, url }: ShareProfileCreatedProps) => {
  const { tenant } = useParams<{ tenant: string }>();

  return (
    <>
      <DialogHeader>
        <DialogTitle>Share page created</DialogTitle>
        <DialogDescription>Send it to your client.</DialogDescription>
      </DialogHeader>

      <CopyableField label='Link' value={url} noun='link' />

      {page.passcode && (
        <CopyableField
          label='Passcode'
          value={formatPasscode(page.passcode)}
          noun='passcode'
          valueClassName='font-mono tracking-wide'
        />
      )}

      <DialogFooter>
        <DialogClose asChild>
          <Button type='button' variant='outline'>
            Done
          </Button>
        </DialogClose>

        <Button asChild>
          <Link href={tenantPath(tenant, `/share-pages/${page.id}`)}>Manage page</Link>
        </Button>
      </DialogFooter>
    </>
  );
};
