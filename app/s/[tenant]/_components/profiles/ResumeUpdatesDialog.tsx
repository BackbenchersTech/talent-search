'use client';

import { WarningNotice } from '@/app/s/[tenant]/_components/WarningNotice';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  CandidateLocation,
  CandidateName,
  CandidateUpdate,
  EmailHolder,
} from '@/lib/data/candidates/candidateTypes';
import { DEGREE_LABELS, Education } from '@/lib/data/education/educationTypes';
import { useState } from 'react';

const formatName = ({ firstName, lastName }: CandidateName) => `${firstName} ${lastName}`;

const formatLocation = ({ city, state, country }: CandidateLocation) =>
  [city, state, country].filter(Boolean).join(', ');

const formatEducation = ({
  degree,
  fieldOfStudy,
  school,
}: {
  degree: Education['degree'];
  fieldOfStudy?: string;
  school?: string;
}) => {
  const credential = [DEGREE_LABELS[degree], fieldOfStudy].filter(Boolean).join(' · ');

  return [credential, school].filter(Boolean).join(', ');
};

const describeUpdate = (update: CandidateUpdate) => {
  if (update.field === 'name') {
    return {
      heading: 'Change name',
      value: formatName(update.to),
      notes: [`Currently ${formatName(update.from)}`],
    };
  }

  if (update.field === 'email') {
    return {
      heading: 'Change email',
      value: update.to,
      notes: [`Currently ${update.from}`],
    };
  }

  if (update.field === 'location') {
    const previous = formatLocation(update.from);

    return {
      heading: previous ? 'Change location' : 'Add location',
      value: formatLocation(update.to),
      notes: previous ? [`Currently ${previous}`] : [],
    };
  }

  const value = formatEducation(update.to);

  if (update.id) {
    const previous = update.previousFieldOfStudy;

    return {
      heading: 'Change education',
      value,
      notes: previous ? [`Currently ${previous}`] : [],
    };
  }

  return {
    heading: 'Add education',
    value,
    notes: (update.existing ?? []).map(
      (entry) => `Already has ${formatEducation(entry)}`,
    ),
  };
};

interface UpdateRowProps {
  update: CandidateUpdate;
  isChecked: boolean;
  onCheckedChange: (isChecked: boolean) => void;
}

const UpdateRow = ({ update, isChecked, onCheckedChange }: UpdateRowProps) => {
  const { heading, value, notes } = describeUpdate(update);

  return (
    <li>
      <label className='flex cursor-pointer items-start gap-3 py-2'>
        <Checkbox
          className='mt-0.5'
          checked={isChecked}
          onCheckedChange={onCheckedChange}
        />

        <span className='flex min-w-0 flex-col text-sm break-words'>
          <span className='font-medium text-black'>{heading}</span>
          <span className='text-black'>{value}</span>
          {notes.map((note, index) => (
            <span key={index} className='text-gray-600'>
              {note}
            </span>
          ))}
        </span>
      </label>
    </li>
  );
};

interface ResumeUpdatesDialogProps {
  updates: CandidateUpdate[];
  emailHolder?: EmailHolder;
  unmatchedName?: string;
  isSaving: boolean;
  onSave: (acceptedUpdates: string[]) => void;
  onClose: () => void;
}

export const ResumeUpdatesDialog = ({
  updates,
  emailHolder,
  unmatchedName,
  isSaving,
  onSave,
  onClose,
}: ResumeUpdatesDialogProps) => {
  const hasUpdates = updates.length > 0;
  // Changing the name, the email or an education entry can lose something real, such as
  // what the SDR typed or half of a double major, so it has to be ticked on purpose.
  const [skippedKeys, setSkippedKeys] = useState<string[]>(() =>
    updates
      .filter(
        (update) =>
          Boolean(unmatchedName) ||
          update.field === 'name' ||
          update.field === 'email' ||
          (update.field === 'education' && update.id),
      )
      .map((update) => update.key),
  );
  const acceptedKeys = updates
    .map((update) => update.key)
    .filter((key) => !skippedKeys.includes(key));

  const toggle = (key: string, isChecked: boolean) => {
    setSkippedKeys((keys) =>
      isChecked ? keys.filter((skipped) => skipped !== key) : [...keys, key],
    );
  };

  const getSaveLabel = () => {
    if (isSaving) return 'Saving…';
    if (acceptedKeys.length === updates.length) return 'Update all';

    return 'Update selected';
  };

  return (
    <Dialog
      open={true}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSaving) onClose();
      }}
    >
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-[480px]'>
        <DialogHeader>
          <DialogTitle>
            {hasUpdates ? 'Update the candidate?' : 'Create the profile?'}
          </DialogTitle>
          <DialogDescription>
            {hasUpdates
              ? 'These are saved on the candidate, so they affect all of their profiles. The new profile is created whether you update or skip.'
              : 'Nothing on the candidate will change.'}
          </DialogDescription>
        </DialogHeader>

        {unmatchedName && (
          <WarningNotice>
            <span className='font-medium'>Is this the right resume?</span> Neither the
            name nor the email on it matches {unmatchedName}. A profile is created even if
            you skip the updates.
          </WarningNotice>
        )}

        {hasUpdates && (
          <ul>
            {updates.map((update) => (
              <UpdateRow
                key={update.key}
                update={update}
                isChecked={!skippedKeys.includes(update.key)}
                onCheckedChange={(isChecked) => toggle(update.key, isChecked)}
              />
            ))}
          </ul>
        )}

        {emailHolder && (
          <p className='text-sm break-words text-gray-600'>
            {emailHolder.email} on the resume belongs to {emailHolder.name}, so the email
            can&apos;t be changed.
          </p>
        )}

        <DialogFooter>
          {hasUpdates ? (
            <Button variant='outline' onClick={() => onSave([])} disabled={isSaving}>
              Skip updates
            </Button>
          ) : (
            <Button onClick={() => onSave([])} disabled={isSaving}>
              {isSaving ? 'Saving…' : 'Create profile'}
            </Button>
          )}

          {acceptedKeys.length > 0 && (
            <Button onClick={() => onSave(acceptedKeys)} disabled={isSaving}>
              {getSaveLabel()}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
