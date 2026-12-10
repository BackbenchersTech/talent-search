'use client';

import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { setCandidateStatus } from '@/lib/data/candidates/actions';
import { CandidateStatus } from '@/lib/data/candidates/candidateTypes';
import { setProfileStatus } from '@/lib/data/profiles/actions';
import { Profile, ProfileStatus } from '@/lib/data/profiles/profileTypes';
import { PublishRequirement } from '@/lib/data/profiles/publishRules';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import {
  EditableProfileCandidate,
  EditProfileDetailsDialog,
  ProfileDetailsFocus,
} from './EditProfileDetailsDialog';
import { ExperienceDialog } from './ExperienceSection/ExperienceDialog';

const REQUIREMENT_LABELS: Record<PublishRequirement, string> = {
  billRate: 'Add a bill rate',
  experience: 'Add experience',
  availability: 'Set availability',
  activeCandidate: 'Activate candidate',
};

const useToastedAction = () => {
  const [isPending, startTransition] = useTransition();

  const run = (action: () => Promise<{ error?: string }>, successToast: string) => {
    startTransition(async () => {
      const result = await action();

      if (result.error) {
        toast.error(result.error);
        return;
      }

      toast.success(successToast);
    });
  };

  return { isPending, run };
};

interface ProfileStatusButtonProps {
  profile: Profile;
  candidate?: EditableProfileCandidate;
  missingRequirements: PublishRequirement[];
}

const PublishButton = ({
  profile,
  candidate,
  missingRequirements,
}: ProfileStatusButtonProps) => {
  const { isPending, run } = useToastedAction();
  const [detailsFocus, setDetailsFocus] = useState<ProfileDetailsFocus | null>(null);
  const [isAddingExperience, setIsAddingExperience] = useState(false);
  const missingCount = missingRequirements.length;

  const publish = () =>
    run(() => setProfileStatus(profile.id, ProfileStatus.PUBLISHED), 'Profile published');

  const fixes: Record<PublishRequirement, () => void> = {
    billRate: () => setDetailsFocus('billRate'),
    experience: () => setIsAddingExperience(true),
    availability: () => setDetailsFocus('availableFrom'),
    activeCandidate: () =>
      run(
        () => setCandidateStatus(profile.candidateId, CandidateStatus.ACTIVE),
        'Candidate activated',
      ),
  };

  return (
    <>
      {missingCount ? (
        // reads as disabled, but `disabled` would stop the list from opening, so a
        // click does nothing and only the button's background fades, not the badge
        <Popover
          onOpenChange={(open, details) => {
            if (!open && details.reason === 'trigger-press') details.cancel();
          }}
        >
          <PopoverTrigger
            openOnHover
            delay={100}
            closeDelay={200}
            render={
              <Button
                size='sm'
                className='bg-primary/50 hover:bg-primary/50 cursor-default'
                aria-disabled
                disabled={isPending}
                aria-label={`Publish, ${missingCount} ${missingCount === 1 ? 'thing' : 'things'} to fix`}
              />
            }
          >
            Publish
            <span className='flex size-4.5 items-center justify-center rounded-full bg-red-600 text-[11px] font-semibold text-white'>
              {missingCount}
            </span>
          </PopoverTrigger>

          <PopoverContent align='end'>
            <PopoverTitle className='border-b'>Needed before publishing</PopoverTitle>

            <ul className='pt-1'>
              {missingRequirements.map((requirement) => (
                <li key={requirement}>
                  <PopoverClose
                    className='hover:bg-accent focus-visible:bg-accent w-full cursor-pointer rounded-sm px-2 py-1.5 text-left text-sm outline-hidden'
                    onClick={fixes[requirement]}
                  >
                    {REQUIREMENT_LABELS[requirement]}
                  </PopoverClose>
                </li>
              ))}
            </ul>
          </PopoverContent>
        </Popover>
      ) : (
        <Button size='sm' onClick={publish} disabled={isPending}>
          Publish
        </Button>
      )}

      {candidate && (
        <EditProfileDetailsDialog
          profile={profile}
          candidate={candidate}
          focus={detailsFocus ?? 'title'}
          open={detailsFocus !== null}
          onOpenChange={(open) => {
            if (!open) setDetailsFocus(null);
          }}
        />
      )}

      {isAddingExperience && (
        <ExperienceDialog
          profileId={profile.id}
          onClose={() => setIsAddingExperience(false)}
        />
      )}
    </>
  );
};

const ReturnToDraftButton = ({ profile }: { profile: Profile }) => {
  const { isPending, run } = useToastedAction();
  const isPublished = profile.status === ProfileStatus.PUBLISHED;

  return (
    <Button
      variant={isPublished ? 'outline' : 'default'}
      size='sm'
      className={isPublished ? 'shadow-none' : undefined}
      disabled={isPending}
      onClick={() =>
        run(
          () => setProfileStatus(profile.id, ProfileStatus.DRAFT),
          'Profile moved to draft',
        )
      }
    >
      {isPublished ? 'Unpublish' : 'Restore to draft'}
    </Button>
  );
};

export const ProfileStatusButton = (props: ProfileStatusButtonProps) =>
  props.profile.status === ProfileStatus.DRAFT ? (
    <PublishButton {...props} />
  ) : (
    <ReturnToDraftButton profile={props.profile} />
  );
