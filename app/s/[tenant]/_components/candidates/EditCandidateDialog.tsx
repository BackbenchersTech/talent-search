'use client';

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
  UpdateCandidateBasicsResult,
  updateCandidateBasics,
} from '@/lib/data/candidates/actions';
import {
  Candidate,
  CandidateLocationAndAvailability,
} from '@/lib/data/candidates/candidateTypes';
import { PencilIcon } from '@heroicons/react/24/outline';
import { useParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import {
  LocationAndAvailabilityFields,
  toLocationAndAvailabilityDraft,
  toLocationAndAvailabilityInput,
} from './LocationAndAvailabilityFields';

const TITLE = 'Edit candidate';

type EditableCandidate = Pick<Candidate, 'firstName' | 'lastName'> &
  CandidateLocationAndAvailability;

/**
 * Inner form mounts fresh each time the dialog opens (Radix unmounts content
 * when closed), so form state resets between opens.
 *
 * Don't switch to <form action>: React resets the form after an action, even a
 * failed one.
 */
const EditCandidateForm = ({
  candidate,
  focusDate,
  onSuccess,
}: {
  candidate: EditableCandidate;
  focusDate: boolean;
  onSuccess: () => void;
}) => {
  const { id } = useParams<{ id: string }>();
  const [firstName, setFirstName] = useState(candidate.firstName);
  const [lastName, setLastName] = useState(candidate.lastName);
  const [facts, setFacts] = useState(() => toLocationAndAvailabilityDraft(candidate));
  const [result, setResult] = useState<UpdateCandidateBasicsResult>({});
  const [isSaving, startTransition] = useTransition();

  const save = () => {
    setResult({});

    startTransition(async () => {
      try {
        const saved = await updateCandidateBasics(id, {
          firstName,
          lastName,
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

      toast.success('Candidate updated');
      onSuccess();
    });
  };

  const { errors, error } = result;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className='grid gap-4'>
        <div className='grid grid-cols-2 gap-4'>
          <FormField
            name='candidate-first-name'
            label='First name'
            required
            error={errors?.firstName?.errors?.[0]}
          >
            <Input
              id={fieldId('candidate-first-name')}
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              disabled={isSaving}
              aria-invalid={Boolean(errors?.firstName) || undefined}
            />
          </FormField>

          <FormField
            name='candidate-last-name'
            label='Last name'
            required
            error={errors?.lastName?.errors?.[0]}
          >
            <Input
              id={fieldId('candidate-last-name')}
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              disabled={isSaving}
              aria-invalid={Boolean(errors?.lastName) || undefined}
            />
          </FormField>
        </div>

        <LocationAndAvailabilityFields
          draft={facts}
          onChange={setFacts}
          availableFromError={errors?.availableFrom?.errors?.[0]}
          disabled={isSaving}
          focusDate={focusDate}
        />

        {error && <p className='text-sm text-red-500'>{error}</p>}

        <DialogFooter>
          <DialogClose asChild>
            <Button type='button' variant='outline' disabled={isSaving}>
              Cancel
            </Button>
          </DialogClose>

          <Button type='submit' disabled={isSaving}>
            {isSaving ? 'Saving…' : 'Save'}
          </Button>
        </DialogFooter>
      </div>
    </form>
  );
};

export const EditCandidateDialog = ({
  candidate,
  trigger = 'pencil',
}: {
  candidate: EditableCandidate;
  trigger?: 'pencil' | 'addAvailability';
}) => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger === 'pencil' ? (
          <Button
            variant='ghost'
            size='icon-sm'
            className='text-gray-400 hover:text-gray-600'
            aria-label={TITLE}
            title={TITLE}
          >
            <PencilIcon className='size-4' />
          </Button>
        ) : (
          <Button variant='link' className='h-auto p-0 text-gray-600 underline'>
            Add availability
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-[425px]'>
        <DialogHeader>
          <DialogTitle>{TITLE}</DialogTitle>
          <DialogDescription>
            Location, relocation and availability apply to all job profiles.
          </DialogDescription>
        </DialogHeader>

        <EditCandidateForm
          candidate={candidate}
          focusDate={trigger === 'addAvailability'}
          onSuccess={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
};
