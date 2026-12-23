'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  createOrganization,
  CreateOrganizationState,
} from '@/lib/data/organizations/actions';
import { tenantHomeUrl } from '@/lib/tenancy/redirects';
import { slugify } from '@/lib/tenancy/slug';
import { useOrganizationList } from '@clerk/nextjs';
import { useActionState, useState } from 'react';

const INITIAL_STATE: CreateOrganizationState = { message: null, errors: {} };

export const CreateOrganizationForm = () => {
  const { setActive } = useOrganizationList();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);

  const handleSubmit = async (
    prevState: CreateOrganizationState,
    formData: FormData,
  ): Promise<CreateOrganizationState> => {
    const result = await createOrganization(prevState, formData);

    if (result.success && result.clerkOrgId && result.slug) {
      await setActive?.({ organization: result.clerkOrgId });
      window.location.href = tenantHomeUrl(result.slug, window.location);
    }

    return result;
  };

  const [state, formAction, isPending] = useActionState(handleSubmit, INITIAL_STATE);

  return (
    <form action={formAction} className='grid w-full max-w-sm gap-4'>
      <div className='grid gap-3'>
        <Label htmlFor='name'>Organization name</Label>
        <Input
          id='name'
          name='name'
          value={name}
          onChange={(event) => {
            setName(event.target.value);

            if (!slugEdited) setSlug(slugify(event.target.value));
          }}
          disabled={isPending}
        />

        <div aria-live='polite' aria-atomic='true'>
          {state.errors?.name && (
            <p className='text-sm text-red-500'>{state.errors.name}</p>
          )}
        </div>
      </div>

      <div className='grid gap-3'>
        <Label htmlFor='slug'>Organization URL</Label>
        <Input
          id='slug'
          name='slug'
          value={slug}
          onChange={(event) => {
            setSlug(event.target.value);
            setSlugEdited(true);
          }}
          disabled={isPending}
        />

        <div aria-live='polite' aria-atomic='true'>
          {state.errors?.slug && (
            <p className='text-sm text-red-500'>{state.errors.slug}</p>
          )}
        </div>
      </div>

      <div aria-live='polite' aria-atomic='true'>
        {state.message && !state.errors?.name && !state.errors?.slug && (
          <p className='text-sm text-red-500'>{state.message}</p>
        )}
      </div>

      <Button type='submit' disabled={isPending}>
        Create organization
      </Button>
    </form>
  );
};
