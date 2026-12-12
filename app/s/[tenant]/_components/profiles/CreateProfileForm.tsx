'use client';

import { FormField, fieldId } from '@/app/s/[tenant]/_components/forms/FormField';
import { Button } from '@/components/ui/button';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { createProfile, State } from '@/lib/data/profiles/actions';
import { PROFILE_STATUS_LABELS, ProfileOption } from '@/lib/data/profiles/profileTypes';
import { useParams } from 'next/navigation';
import { startTransition, SubmitEvent, useActionState, useState } from 'react';

interface CreateProfileFormProps {
  /** The candidate's existing profiles, offered as a starting point. */
  profiles: ProfileOption[];
}

export const CreateProfileForm = ({ profiles }: CreateProfileFormProps) => {
  const { tenant, id } = useParams<{ tenant: string; id: string }>();
  const initialState: State = { message: null, errors: {} };
  const createProfileBound = createProfile.bind(null, id, tenant);
  const [state, formAction, isPending] = useActionState(createProfileBound, initialState);
  const [title, setTitle] = useState('');
  const [isTitleEdited, setIsTitleEdited] = useState(false);
  const [copyFromId, setCopyFromId] = useState('');

  // On success the action redirects to the new profile, which unmounts the dialog —
  // no explicit close handling needed.
  const handleCopyFromChange = (profileId: string) => {
    setCopyFromId(profileId);

    if (!isTitleEdited) {
      setTitle(profiles.find((profile) => profile.id === profileId)?.title ?? '');
    }
  };

  // Submitted by hand because an `action` makes React reset the form afterwards, which
  // puts the select back on Blank while the state still says a profile is chosen.
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(() => formAction(formData));
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className='grid gap-4'>
        <FormField
          name='title'
          label='Title'
          required
          error={state.errors?.title?.errors?.[0]}
        >
          <Input
            id={fieldId('title')}
            name='title'
            placeholder='Senior Backend Engineer'
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              setIsTitleEdited(true);
            }}
            disabled={isPending}
            autoFocus={true}
            aria-invalid={Boolean(state.errors?.title) || undefined}
          />
        </FormField>

        {profiles.length > 0 && (
          <FormField name='copyFromProfileId' label='Start from'>
            <NativeSelect
              id={fieldId('copyFromProfileId')}
              name='copyFromProfileId'
              value={copyFromId}
              onChange={(event) => handleCopyFromChange(event.target.value)}
              disabled={isPending}
            >
              <option value=''>Blank</option>
              {profiles.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {`${profile.title} · ${PROFILE_STATUS_LABELS[profile.status]}`}
                </option>
              ))}
            </NativeSelect>

            {copyFromId && (
              <p className='text-sm text-gray-500'>
                Copies the rate, summary, skills and experiences. Starts as a draft.
              </p>
            )}
          </FormField>
        )}

        {state.message && !state.errors?.title && (
          <p className='text-sm text-red-500'>{state.message}</p>
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button variant='outline'>Cancel</Button>
          </DialogClose>

          <Button type='submit' disabled={isPending}>
            Create
          </Button>
        </DialogFooter>
      </div>
    </form>
  );
};
