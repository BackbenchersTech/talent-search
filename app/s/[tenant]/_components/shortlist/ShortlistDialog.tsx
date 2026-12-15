'use client';

import {
  RequestForm,
  SentRequest,
} from '@/app/s/[tenant]/_components/requests/RequestForm';
import { RequestSent } from '@/app/s/[tenant]/_components/requests/RequestSent';
import { useShortlist } from '@/app/s/[tenant]/_components/shortlist/shortlistContext';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { MAX_REQUEST_PROFILES } from '@/lib/data/requests/requestTypes';
import { SharePageProfileWithCandidate } from '@/lib/data/sharePages/sharePageTypes';
import { cn } from '@/lib/utils/cn';
import { XMarkIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import { useEffect, useState } from 'react';

export type LoadShortlistProfiles = (
  profileUrlIds: string[],
) => Promise<SharePageProfileWithCandidate[]>;

interface ShortlistDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loadProfiles: LoadShortlistProfiles;
}

interface ShortlistBodyProps {
  onClose: () => void;
  onSent: (sent: SentRequest) => void;
  loadProfiles: LoadShortlistProfiles;
}

/**
 * Separate from the dialog so it mounts each time the dialog opens (Radix unmounts the
 * content), which is when the shortlist is checked against what is still published.
 */
const ShortlistBody = ({ onClose, onSent, loadProfiles }: ShortlistBodyProps) => {
  const { profileIds, remove, keepOnly, clear } = useShortlist();
  const [idsOnOpen] = useState(profileIds);
  const [loaded, setLoaded] = useState<SharePageProfileWithCandidate[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (idsOnOpen.length === 0) return;

    let cancelled = false;
    loadProfiles(idsOnOpen)
      .then((profiles) => {
        if (cancelled) return;

        setLoaded(profiles);
        keepOnly(profiles.map((profile) => profile.id));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [idsOnOpen, keepOnly, loadProfiles]);

  const rows = (loaded ?? []).filter((profile) => profileIds.includes(profile.id));
  const isLoading = profileIds.length > 0 && !loaded && !failed;
  const removedCount = loaded ? idsOnOpen.length - loaded.length : 0;

  return (
    <div className='grid gap-6 md:grid-cols-2'>
      <section className='flex flex-col gap-3 border-b pb-5 md:border-r md:border-b-0 md:pr-6 md:pb-0'>
        {removedCount > 0 && (
          <p className='rounded-md bg-gray-100 px-3 py-2 text-sm text-gray-700'>
            {removedCount === 1
              ? '1 candidate on your shortlist is no longer available and was removed.'
              : `${removedCount} candidates on your shortlist are no longer available and were removed.`}
          </p>
        )}

        <h3 className='text-sm font-medium md:mt-[15%]'>
          Selected ({profileIds.length} of {MAX_REQUEST_PROFILES})
        </h3>

        {profileIds.length === 0 && (
          <p className='text-sm text-gray-500'>
            No candidates selected yet. Open a profile and choose Shortlist to pick up to{' '}
            {MAX_REQUEST_PROFILES} candidates to interview, or just tell us what you need
            and we&rsquo;ll help find the right fit.
          </p>
        )}

        {isLoading && <p className='text-sm text-gray-500'>Loading…</p>}

        {failed && (
          <p className='text-sm text-red-500'>
            Couldn&rsquo;t load your shortlist. You can still send your request.
          </p>
        )}

        {rows.length > 0 && (
          <ul className='grid grid-cols-1 gap-2'>
            {rows.map((profile) => (
              <li key={profile.id} className='flex items-center gap-1 rounded-md border'>
                <Link
                  href={`?profileId=${profile.id}`}
                  onClick={onClose}
                  className='min-w-0 flex-1 rounded-md px-3 py-2 hover:bg-gray-100/70'
                >
                  <span className='block truncate text-sm font-medium'>
                    {profile.candidateName || profile.title}
                  </span>
                  <span className='block truncate text-xs text-gray-500'>
                    {profile.candidateName ? profile.title : `Ref: ${profile.refCode}`}
                  </span>
                </Link>

                <Button
                  type='button'
                  variant='ghost'
                  size='icon-sm'
                  className='mr-1'
                  aria-label={`Remove ${profile.candidateName || profile.title} from shortlist`}
                  onClick={() => remove(profile.id)}
                >
                  <XMarkIcon />
                </Button>
              </li>
            ))}
          </ul>
        )}

        {profileIds.length >= MAX_REQUEST_PROFILES && (
          <p className='text-sm text-gray-500'>
            Your shortlist is full. Remove one to add another.
          </p>
        )}
      </section>

      <RequestForm
        profileIds={profileIds}
        notePlaceholder={
          profileIds.length > 0
            ? 'Share any details about the role and hiring timeline'
            : 'Share any details about your hiring needs'
        }
        onSuccess={(sent) => {
          clear();
          onSent(sent);
        }}
      />
    </div>
  );
};

export const ShortlistDialog = ({
  open,
  onOpenChange,
  loadProfiles,
}: ShortlistDialogProps) => {
  const [sent, setSent] = useState<SentRequest | null>(null);
  const [wasOpen, setWasOpen] = useState(open);

  // start from the form each time it opens, not while it closes, so the message
  // doesn't flip back to the form during the fade-out
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setSent(null);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          'max-h-[calc(100dvh-2rem)] overflow-y-auto',
          sent ? 'sm:max-w-md' : 'sm:max-w-3xl',
        )}
      >
        {sent ? (
          <RequestSent {...sent} />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Your shortlist</DialogTitle>
              <DialogDescription>
                Request interviews with the candidates you&rsquo;ve picked, or just tell
                us what you need.
              </DialogDescription>
            </DialogHeader>

            <ShortlistBody
              onClose={() => onOpenChange(false)}
              onSent={setSent}
              loadProfiles={loadProfiles}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
