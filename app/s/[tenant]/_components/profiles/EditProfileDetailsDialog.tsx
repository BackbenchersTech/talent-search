'use client';

import {
  LocationAndAvailabilityFields,
  toLocationAndAvailabilityDraft,
  toLocationAndAvailabilityInput,
} from '@/app/s/[tenant]/_components/candidates/LocationAndAvailabilityFields';
import { FormField, fieldId } from '@/app/s/[tenant]/_components/forms/FormField';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Candidate,
  CandidateLocationAndAvailability,
} from '@/lib/data/candidates/candidateTypes';
import {
  UpdateProfileDetailsResult,
  updateProfileDetails,
} from '@/lib/data/profiles/actions';
import { Profile } from '@/lib/data/profiles/profileTypes';
import { PencilIcon } from '@heroicons/react/24/outline';
import { ReactNode, useState, useTransition } from 'react';
import { toast } from 'sonner';

const EDIT_LABEL = 'Edit profile details';

const RATE_RANGE_ERROR =
  'Max rate must be greater than min rate. Leave max empty for a flat rate.';

export type EditableProfileCandidate = CandidateLocationAndAvailability &
  Partial<Pick<Candidate, 'firstName'>>;

export type EditableProfile = Pick<
  Profile,
  'id' | 'title' | 'billRateMin' | 'billRateMax'
>;

export type ProfileDetailsFocus = 'title' | 'billRate' | 'availableFrom';

type DetailsDraft = {
  title: string;
  billRateMin: string;
  billRateMax: string;
};

const toDraft = (profile: EditableProfile): DetailsDraft => ({
  title: profile.title,
  billRateMin: profile.billRateMin?.toString() ?? '',
  billRateMax: profile.billRateMax?.toString() ?? '',
});

const toNumber = (value: string) => (value ? Number(value) : null);

/**
 * Inner form mounts fresh each time the dialog opens (Radix unmounts content
 * when closed), so form state resets between opens.
 *
 * Don't switch to <form action>: React resets the form after an action, even a
 * failed one.
 */
const EditProfileDetailsForm = ({
  profile,
  candidate,
  focus,
  onSuccess,
}: {
  profile: EditableProfile;
  candidate: EditableProfileCandidate;
  focus: ProfileDetailsFocus;
  onSuccess: () => void;
}) => {
  const [draft, setDraft] = useState<DetailsDraft>(() => toDraft(profile));
  const [facts, setFacts] = useState(() => toLocationAndAvailabilityDraft(candidate));
  const [result, setResult] = useState<UpdateProfileDetailsResult>({});
  const [isSaving, startTransition] = useTransition();

  const save = () => {
    setResult({});

    startTransition(async () => {
      try {
        const saved = await updateProfileDetails(profile.id, {
          title: draft.title,
          billRateMin: toNumber(draft.billRateMin),
          billRateMax: toNumber(draft.billRateMax),
          ...toLocationAndAvailabilityInput(facts),
        });

        if (saved.errors || saved.error) {
          setResult(saved);
          return;
        }
      } catch {
        setResult({ error: 'Something went wrong. Please try again.' });
        return;
      }

      toast.success('Profile details updated');
      onSuccess();
    });
  };

  const { errors, error } = result;

  const minRate = draft.billRateMin ? Number(draft.billRateMin) : undefined;
  const maxRate = draft.billRateMax ? Number(draft.billRateMax) : undefined;

  // Live cross-field check: rates are a related pair, so the error belongs to
  // the group, not to whichever field happens to trip the check.
  const rateRangeError =
    minRate != null && maxRate != null && maxRate <= minRate ? RATE_RANGE_ERROR : null;
  const rateError = rateRangeError ?? errors?.billRateMin ?? errors?.billRateMax;

  const candidateScope = `Applies to all of ${
    candidate.firstName ? `${candidate.firstName}'s` : "this candidate's"
  } job profiles`;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className='grid gap-6'>
        <section className='grid gap-4'>
          <FormField name='profile-title' label='Title' required error={errors?.title}>
            <Input
              id={fieldId('profile-title')}
              autoFocus={focus === 'title'}
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              placeholder='Senior Backend Engineer'
              disabled={isSaving}
              aria-invalid={Boolean(errors?.title) || undefined}
            />
          </FormField>

          <fieldset className='grid gap-2'>
            <legend className='text-sm font-medium'>Hourly rate</legend>
            <p className='mb-2 text-xs text-gray-500'>
              Enter a flat rate, or a range. Shows as &quot;$80&quot; or
              &quot;$80&ndash;$120&quot;.
            </p>

            <div className='grid grid-cols-2 gap-4'>
              <Input
                id={fieldId('profile-bill-rate-min')}
                type='number'
                autoFocus={focus === 'billRate'}
                min={1}
                value={draft.billRateMin}
                onChange={(e) => setDraft({ ...draft, billRateMin: e.target.value })}
                placeholder='Min (e.g. 80)'
                aria-label='Minimum hourly rate'
                disabled={isSaving}
                aria-invalid={
                  Boolean(errors?.billRateMin) || Boolean(rateRangeError) || undefined
                }
              />

              <Input
                id={fieldId('profile-bill-rate-max')}
                type='number'
                min={1}
                value={draft.billRateMax}
                onChange={(e) => setDraft({ ...draft, billRateMax: e.target.value })}
                placeholder='Max — optional'
                aria-label='Maximum hourly rate'
                disabled={isSaving}
                aria-invalid={
                  Boolean(errors?.billRateMax) || Boolean(rateRangeError) || undefined
                }
              />
            </div>

            {rateError && <p className='text-sm text-red-500'>{rateError}</p>}
          </fieldset>
        </section>

        <section className='grid gap-4 border-t pt-6'>
          <h3 className='text-sm font-semibold'>{candidateScope}</h3>

          <LocationAndAvailabilityFields
            draft={facts}
            onChange={setFacts}
            availableFromError={errors?.availableFrom}
            disabled={isSaving}
            focusDate={focus === 'availableFrom'}
          />
        </section>

        {error && <p className='text-sm text-red-500'>{error}</p>}

        <DialogFooter>
          <DialogClose asChild>
            <Button type='button' variant='outline' disabled={isSaving}>
              Cancel
            </Button>
          </DialogClose>

          <Button type='submit' disabled={isSaving || Boolean(rateRangeError)}>
            {isSaving ? 'Saving…' : 'Save'}
          </Button>
        </DialogFooter>
      </div>
    </form>
  );
};

interface EditProfileDetailsDialogProps {
  profile: EditableProfile;
  candidate: EditableProfileCandidate;
  focus?: ProfileDetailsFocus;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A `DialogTrigger`, when the dialog has its own button */
  children?: ReactNode;
}

export const EditProfileDetailsDialog = ({
  profile,
  candidate,
  focus = 'title',
  open,
  onOpenChange,
  children,
}: EditProfileDetailsDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    {children}

    <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-[425px]'>
      <DialogHeader>
        <DialogTitle>Edit profile details</DialogTitle>
        <DialogDescription>
          Update the profile and the candidate details shown on it.
        </DialogDescription>
      </DialogHeader>

      <EditProfileDetailsForm
        profile={profile}
        candidate={candidate}
        focus={focus}
        onSuccess={() => onOpenChange(false)}
      />
    </DialogContent>
  </Dialog>
);

export const EditProfileDetailsButton = ({
  profile,
  candidate,
  trigger = 'pencil',
}: {
  profile: EditableProfile;
  candidate: EditableProfileCandidate;
  trigger?: 'pencil' | 'addAvailability';
}) => {
  const [open, setOpen] = useState(false);

  return (
    <EditProfileDetailsDialog
      profile={profile}
      candidate={candidate}
      focus={trigger === 'addAvailability' ? 'availableFrom' : 'title'}
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger asChild>
        {trigger === 'pencil' ? (
          <Button
            variant='ghost'
            size='icon-sm'
            className='text-gray-400 hover:text-gray-600'
            aria-label={EDIT_LABEL}
            title={EDIT_LABEL}
          >
            <PencilIcon className='size-4' />
          </Button>
        ) : (
          <Button variant='link' className='h-auto p-0 text-gray-600 underline'>
            Add availability
          </Button>
        )}
      </DialogTrigger>
    </EditProfileDetailsDialog>
  );
};
