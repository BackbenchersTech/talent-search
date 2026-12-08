'use client';

import { FormField, fieldId } from '@/app/s/[tenant]/_components/forms/FormField';
import { SELECT_CLASS } from '@/app/s/[tenant]/_components/profiles/ExperienceSection/ExperienceDialog';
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
  UpdateCandidateInternalDetailsResult,
  updateCandidateInternalDetails,
} from '@/lib/data/candidates/actions';
import {
  CandidateInternalDetails,
  WORK_AUTHORIZATION_LABELS,
  WorkAuthorization,
} from '@/lib/data/candidates/candidateTypes';
import { PencilIcon } from '@heroicons/react/24/outline';
import { useParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

const EDIT_LABEL = 'Edit internal details';

const RATE_RANGE_ERROR =
  'Max rate must be greater than min rate. Leave max empty for a flat rate.';

const PAY_BASIS_LABELS = {
  HOURLY: 'Hourly',
  PERCENTAGE: '% of bill rate',
} as const;
type PayBasis = keyof typeof PAY_BASIS_LABELS;

const PAY_BASIS_OPTIONS = Object.entries(PAY_BASIS_LABELS) as [PayBasis, string][];

const WORK_AUTHORIZATION_OPTIONS = Object.entries(WORK_AUTHORIZATION_LABELS) as [
  WorkAuthorization,
  string,
][];

type InternalDetailsDraft = {
  email: string;
  phone: string;
  workAuthorization: WorkAuthorization | '';
  payBasis: PayBasis;
  payRateMin: string;
  payRateMax: string;
  payPercentage: string;
};

const toDraft = (candidate: CandidateInternalDetails): InternalDetailsDraft => {
  const { workAuthorization } = candidate;

  return {
    email: candidate.email ?? '',
    phone: candidate.phone ?? '',
    // the column has no constraint, so it can hold a code we don't know
    workAuthorization:
      workAuthorization && workAuthorization in WORK_AUTHORIZATION_LABELS
        ? workAuthorization
        : '',
    payBasis: candidate.payPercentage === undefined ? 'HOURLY' : 'PERCENTAGE',
    payRateMin: candidate.payRateMin?.toString() ?? '',
    payRateMax: candidate.payRateMax?.toString() ?? '',
    payPercentage: candidate.payPercentage?.toString() ?? '',
  };
};

const toNumber = (value: string) => (value ? Number(value) : null);

/**
 * This is a separate component so that closing the dialog discards its state
 * (Radix unmounts the content). Don't switch to <form action>: React resets the
 * form after an action, so a failed save can undo what the user picked.
 */
const EditInternalDetailsForm = ({
  candidate,
  onSuccess,
}: {
  candidate: CandidateInternalDetails;
  onSuccess: () => void;
}) => {
  const { id } = useParams<{ id: string }>();
  const [draft, setDraft] = useState<InternalDetailsDraft>(() => toDraft(candidate));
  const [result, setResult] = useState<UpdateCandidateInternalDetailsResult>({});
  const [isSaving, startTransition] = useTransition();

  const isHourly = draft.payBasis === 'HOURLY';

  const save = () => {
    setResult({});

    startTransition(async () => {
      try {
        const saved = await updateCandidateInternalDetails(id, {
          email: draft.email,
          phone: draft.phone,
          workAuthorization: draft.workAuthorization || null,
          payRateMin: isHourly ? toNumber(draft.payRateMin) : null,
          payRateMax: isHourly ? toNumber(draft.payRateMax) : null,
          payPercentage: isHourly ? null : toNumber(draft.payPercentage),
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

  const minRate = toNumber(draft.payRateMin);
  const maxRate = toNumber(draft.payRateMax);
  const rateRangeError =
    isHourly && minRate != null && maxRate != null && maxRate <= minRate
      ? RATE_RANGE_ERROR
      : null;

  const payError = isHourly
    ? (rateRangeError ??
      errors?.payRateMin?.errors?.[0] ??
      errors?.payRateMax?.errors?.[0])
    : errors?.payPercentage?.errors?.[0];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className='grid gap-4'>
        <FormField
          name='candidate-email'
          label='Email address'
          required
          error={errors?.email?.errors?.[0]}
        >
          <Input
            id={fieldId('candidate-email')}
            inputMode='email'
            autoComplete='off'
            value={draft.email}
            onChange={(e) => setDraft({ ...draft, email: e.target.value })}
            disabled={isSaving}
            aria-invalid={Boolean(errors?.email) || undefined}
          />
        </FormField>

        <FormField
          name='candidate-phone'
          label='Phone number'
          error={errors?.phone?.errors?.[0]}
        >
          <Input
            id={fieldId('candidate-phone')}
            type='tel'
            autoComplete='off'
            value={draft.phone}
            onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
            placeholder='+1 415 555 0100'
            disabled={isSaving}
            aria-invalid={Boolean(errors?.phone) || undefined}
          />
        </FormField>

        <FormField
          name='candidate-work-authorization'
          label='Work authorization'
          error={errors?.workAuthorization?.errors?.[0]}
        >
          <select
            id={fieldId('candidate-work-authorization')}
            value={draft.workAuthorization}
            onChange={(e) =>
              setDraft({
                ...draft,
                workAuthorization: e.target.value as WorkAuthorization | '',
              })
            }
            disabled={isSaving}
            className={SELECT_CLASS}
          >
            <option value=''>Not specified</option>
            {WORK_AUTHORIZATION_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </FormField>

        <fieldset className='grid gap-2'>
          <legend className='mb-2 text-sm font-medium'>Pay rate</legend>

          <div className='flex gap-4'>
            {PAY_BASIS_OPTIONS.map(([value, label]) => (
              <label key={value} className='flex items-center gap-2 text-sm'>
                <input
                  type='radio'
                  name='payBasis'
                  value={value}
                  checked={draft.payBasis === value}
                  onChange={() => setDraft({ ...draft, payBasis: value })}
                  disabled={isSaving}
                  className='size-4 cursor-pointer accent-gray-900'
                />
                {label}
              </label>
            ))}
          </div>

          {isHourly ? (
            <div className='grid grid-cols-2 gap-4'>
              <Input
                type='number'
                min={1}
                value={draft.payRateMin}
                onChange={(e) => setDraft({ ...draft, payRateMin: e.target.value })}
                placeholder='Min (e.g. 50)'
                aria-label='Minimum hourly pay'
                disabled={isSaving}
                aria-invalid={
                  Boolean(errors?.payRateMin) || Boolean(rateRangeError) || undefined
                }
              />

              <Input
                type='number'
                min={1}
                value={draft.payRateMax}
                onChange={(e) => setDraft({ ...draft, payRateMax: e.target.value })}
                placeholder='Max (optional)'
                aria-label='Maximum hourly pay'
                disabled={isSaving}
                aria-invalid={
                  Boolean(errors?.payRateMax) || Boolean(rateRangeError) || undefined
                }
              />
            </div>
          ) : (
            <Input
              type='number'
              min={1}
              max={100}
              value={draft.payPercentage}
              onChange={(e) => setDraft({ ...draft, payPercentage: e.target.value })}
              placeholder='Percentage (e.g. 80)'
              aria-label='Percentage of bill rate'
              disabled={isSaving}
              aria-invalid={Boolean(errors?.payPercentage) || undefined}
            />
          )}

          {payError && <p className='text-sm text-red-500'>{payError}</p>}
        </fieldset>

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

export const EditInternalDetailsDialog = ({
  candidate,
}: {
  candidate: CandidateInternalDetails;
}) => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant='ghost'
          size='icon-sm'
          className='text-gray-500 hover:bg-gray-200 hover:text-gray-700'
          aria-label={EDIT_LABEL}
          title={EDIT_LABEL}
        >
          <PencilIcon className='size-4' />
        </Button>
      </DialogTrigger>

      <DialogContent className='sm:max-w-[425px]'>
        <DialogHeader>
          <DialogTitle>{EDIT_LABEL}</DialogTitle>
          <DialogDescription>
            Contact, work authorization and pay. None of this is shown publicly.
          </DialogDescription>
        </DialogHeader>

        <EditInternalDetailsForm candidate={candidate} onSuccess={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
};
