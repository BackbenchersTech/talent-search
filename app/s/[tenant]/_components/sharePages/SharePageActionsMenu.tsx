'use client';

import { ConfirmDialog } from '@/app/s/[tenant]/_components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { deleteSharePage, unpublishSharePage } from '@/lib/data/sharePages/actions';
import { SharePageStatus } from '@/lib/data/sharePages/sharePageTypes';
import { tenantPath } from '@/lib/tenancy/paths';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { useParams, useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

interface SharePageActionsMenuProps {
  sharePageId: string;
  title: string;
  status: SharePageStatus;
}

export const SharePageActionsMenu = ({
  sharePageId,
  title,
  status,
}: SharePageActionsMenuProps) => {
  const router = useRouter();
  const { tenant } = useParams<{ tenant: string }>();
  const [isUnpublishOpen, setIsUnpublishOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleUnpublish = () => {
    startTransition(async () => {
      const result = await unpublishSharePage(sharePageId);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success('Share page unpublished');
      setIsUnpublishOpen(false);
    });
  };

  const handleDelete = () => {
    startTransition(async () => {
      const result = await deleteSharePage(sharePageId);

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success('Share page deleted');
      router.replace(tenantPath(tenant, '/share-pages'));
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant='outline'
            size='sm'
            className='shadow-none'
            disabled={isPending}
          >
            Actions
            <ChevronDownIcon className='size-4' />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align='end'>
          {status === SharePageStatus.PUBLISHED && (
            <>
              <DropdownMenuItem
                disabled={isPending}
                onSelect={() => setIsUnpublishOpen(true)}
              >
                Unpublish
              </DropdownMenuItem>

              <DropdownMenuSeparator />
            </>
          )}

          <DropdownMenuItem
            variant='destructive'
            disabled={isPending}
            onSelect={() => setIsDeleteOpen(true)}
          >
            Delete page
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={isUnpublishOpen}
        onOpenChange={setIsUnpublishOpen}
        title='Unpublish share page'
        description={`The link to ‘${title}’ will stop working until you publish it again. Its profiles and settings are kept.`}
        confirmLabel='Unpublish'
        pendingLabel='Unpublishing…'
        confirmVariant='default'
        isPending={isPending}
        onConfirm={handleUnpublish}
      />

      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title='Delete share page'
        description={`This permanently deletes ‘${title}’. Its link will stop working. The profiles on it are not affected. This action cannot be undone.`}
        confirmLabel='Delete page'
        pendingLabel='Deleting…'
        confirmVariant='destructive'
        isPending={isPending}
        onConfirm={handleDelete}
      />
    </>
  );
};
