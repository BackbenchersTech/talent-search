'use client';

import { ShareProfileCreated } from '@/app/s/[tenant]/_components/profiles/ShareProfileCreated';
import { ShareProfileLink } from '@/app/s/[tenant]/_components/profiles/ShareProfileLink';
import { ShareProfileNewPage } from '@/app/s/[tenant]/_components/profiles/ShareProfileNewPage';
import { ShareProfilePages } from '@/app/s/[tenant]/_components/profiles/ShareProfilePages';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CreatedSharePage } from '@/lib/data/sharePages/sharePageTypes';
import { tenantUrl } from '@/lib/tenancy/paths';
import { useParams } from 'next/navigation';
import { useState } from 'react';

interface ShareProfileDialogContentProps {
  profileId: string;
  title: string;
}

interface CreatedView {
  page: CreatedSharePage;
  url: string;
}

/** Separate from the dialog so that closing it goes back to the list (Radix unmounts the content). */
export const ShareProfileDialogContent = ({
  profileId,
  title,
}: ShareProfileDialogContentProps) => {
  const { tenant } = useParams<{ tenant: string }>();
  const [isCreating, setIsCreating] = useState(false);
  const [created, setCreated] = useState<CreatedView | null>(null);

  const handleCreated = (page?: CreatedSharePage) => {
    if (!page) return;

    setCreated({ page, url: tenantUrl(tenant, `/share/${page.slug}`) });
  };

  if (created) {
    return <ShareProfileCreated {...created} />;
  }

  if (isCreating) {
    return (
      <ShareProfileNewPage
        profileId={profileId}
        onBack={() => setIsCreating(false)}
        onCreated={handleCreated}
      />
    );
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Share &ldquo;{title}&rdquo;</DialogTitle>
        <DialogDescription>Send this profile to a client.</DialogDescription>
      </DialogHeader>

      <ShareProfileLink profileId={profileId} />

      <ShareProfilePages profileId={profileId} onNew={() => setIsCreating(true)} />
    </>
  );
};
