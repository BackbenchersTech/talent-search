'use client';

import { FormField, fieldId } from '@/app/s/[tenant]/_components/forms/FormField';
import { SELECT_CLASS } from '@/app/s/[tenant]/_components/profiles/ExperienceSection/ExperienceDialog';
import { AVAILABILITY_PICKS } from '@/app/s/[tenant]/_utils/availability';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CandidateLocationAndAvailability } from '@/lib/data/candidates/candidateTypes';

type RelocationChoice = '' | 'yes' | 'no';

export type LocationAndAvailabilityDraft = {
  city: string;
  state: string;
  country: string;
  openToRelocation: RelocationChoice;
  availableFrom: string;
};

const toRelocationChoice = (openToRelocation?: boolean): RelocationChoice => {
  if (openToRelocation === undefined) return '';

  return openToRelocation ? 'yes' : 'no';
};

export const toLocationAndAvailabilityDraft = (
  candidate: CandidateLocationAndAvailability,
): LocationAndAvailabilityDraft => ({
  city: candidate.city ?? '',
  state: candidate.state ?? '',
  country: candidate.country ?? '',
  openToRelocation: toRelocationChoice(candidate.openToRelocation),
  availableFrom: candidate.availableFrom ?? '',
});

export const toLocationAndAvailabilityInput = (draft: LocationAndAvailabilityDraft) => ({
  city: draft.city,
  state: draft.state,
  country: draft.country,
  openToRelocation: draft.openToRelocation ? draft.openToRelocation === 'yes' : null,
  availableFrom: draft.availableFrom || null,
});

interface LocationAndAvailabilityFieldsProps {
  draft: LocationAndAvailabilityDraft;
  onChange: (draft: LocationAndAvailabilityDraft) => void;
  availableFromError?: string;
  disabled: boolean;
  focusDate?: boolean;
}

/** Fields only, so the parent form decides how they are saved and what goes around them. */
export const LocationAndAvailabilityFields = ({
  draft,
  onChange,
  availableFromError,
  disabled,
  focusDate = false,
}: LocationAndAvailabilityFieldsProps) => (
  <>
    <FormField name='candidate-city' label='City'>
      <Input
        id={fieldId('candidate-city')}
        value={draft.city}
        onChange={(e) => onChange({ ...draft, city: e.target.value })}
        placeholder='San Francisco'
        disabled={disabled}
      />
    </FormField>

    <div className='grid grid-cols-2 gap-4'>
      <FormField name='candidate-state' label='State'>
        <Input
          id={fieldId('candidate-state')}
          value={draft.state}
          onChange={(e) => onChange({ ...draft, state: e.target.value })}
          placeholder='CA'
          disabled={disabled}
        />
      </FormField>

      <FormField name='candidate-country' label='Country'>
        <Input
          id={fieldId('candidate-country')}
          value={draft.country}
          onChange={(e) => onChange({ ...draft, country: e.target.value })}
          placeholder='USA'
          disabled={disabled}
        />
      </FormField>
    </div>

    <FormField name='candidate-relocation' label='Open to relocation'>
      <select
        id={fieldId('candidate-relocation')}
        value={draft.openToRelocation}
        onChange={(e) =>
          onChange({ ...draft, openToRelocation: e.target.value as RelocationChoice })
        }
        disabled={disabled}
        className={SELECT_CLASS}
      >
        <option value=''>Not specified</option>
        <option value='yes'>Yes</option>
        <option value='no'>No</option>
      </select>
    </FormField>

    <FormField
      name='candidate-available-from'
      label='Available from'
      error={availableFromError}
    >
      <Input
        id={fieldId('candidate-available-from')}
        type='date'
        autoFocus={focusDate}
        value={draft.availableFrom}
        onChange={(e) => onChange({ ...draft, availableFrom: e.target.value })}
        disabled={disabled}
        aria-invalid={Boolean(availableFromError) || undefined}
      />

      <div className='flex flex-wrap gap-2'>
        {AVAILABILITY_PICKS.map(({ label, getDate }) => (
          <Button
            key={label}
            type='button'
            variant='outline'
            size='sm'
            onClick={() => onChange({ ...draft, availableFrom: getDate() })}
            disabled={disabled}
          >
            {label}
          </Button>
        ))}

        {draft.availableFrom && (
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => onChange({ ...draft, availableFrom: '' })}
            disabled={disabled}
          >
            Clear
          </Button>
        )}
      </div>
    </FormField>
  </>
);
