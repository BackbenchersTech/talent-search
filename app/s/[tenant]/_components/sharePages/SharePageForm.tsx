'use client';

import { FormField, fieldId } from '@/app/s/[tenant]/_components/forms/FormField';
import { SharePageAddressField } from '@/app/s/[tenant]/_components/sharePages/SharePageAddressField';
import { Button } from '@/components/ui/button';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { createSharePage, SharePageResult } from '@/lib/data/sharePages/actions';
import { sharePageAddressPrefix } from '@/lib/data/sharePages/shareAddress';
import { getShareSlugError, slugifyShareTitle } from '@/lib/data/sharePages/shareSlug';
import {
  SHARE_ACCESS_LABELS,
  SHARE_TITLE_MAX_LENGTH,
  ShareAccess,
} from '@/lib/data/sharePages/shareTypes';
import { useParams } from 'next/navigation';
import { SubmitEvent, useState, useTransition } from 'react';
import { toast } from 'sonner';

const ACCESS_OPTIONS = Object.entries(SHARE_ACCESS_LABELS) as [ShareAccess, string][];

const ACCESS_HINTS: Record<ShareAccess, string> = {
  open: 'Anyone with the link can view the page.',
  passcode: 'Viewers need an automatically generated passcode to view the page.',
};

const OPEN_NAMES_WARNING = 'Anyone visiting this page can see candidate names.';

interface SharePageFormProps {
  onSuccess: () => void;
}

/**
 * This is a separate component so that closing the dialog discards its state
 * (Radix unmounts the content). Don't switch to <form action>: React resets the
 * form after an action, so a failed save would snap the Access select back to
 * Open while the state still says Passcode.
 */
export const SharePageForm = ({ onSuccess }: SharePageFormProps) => {
  const { tenant } = useParams<{ tenant: string }>();
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [isSlugEdited, setIsSlugEdited] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [showCandidateNames, setShowCandidateNames] = useState(false);
  const [access, setAccess] = useState<ShareAccess>(ShareAccess.OPEN);
  const [result, setResult] = useState<SharePageResult>({});
  // the address the server refused, so its message goes away once the address changes
  const [slugRefusal, setSlugRefusal] = useState<{
    slug: string;
    message: string;
  } | null>(null);
  const [isSaving, startTransition] = useTransition();

  const trimmedSlug = slug.trim();
  const slugError =
    (isEditingAddress || trimmedSlug ? getShareSlugError(trimmedSlug) : null) ??
    (slugRefusal?.slug === slug ? slugRefusal.message : null);

  const handleTitleChange = (value: string) => {
    setTitle(value);
    setResult((previous) => ({
      ...previous,
      errors: { ...previous.errors, title: undefined },
    }));

    if (!isSlugEdited) {
      setSlug(slugifyShareTitle(value));
    }
  };

  const handleSlugChange = (value: string) => {
    setSlug(value);
    setIsSlugEdited(true);
  };

  const handleShowNamesChange = (checked: boolean) => {
    setShowCandidateNames(checked);

    if (checked) {
      setAccess(ShareAccess.PASSCODE);
    }
  };

  const handleErrors = (saved: SharePageResult) => {
    setResult(saved);

    // with no name yet there is no address to fix
    const slugMessage = saved.errors?.title ? undefined : saved.errors?.slug?.errors?.[0];

    if (slugMessage) {
      setSlugRefusal({ slug, message: slugMessage });
      setIsEditingAddress(true);
    }
  };

  const save = () => {
    setResult({});
    const values = { title, slug, showCandidateNames, access };

    startTransition(async () => {
      try {
        const saved = await createSharePage(values);

        if (saved.errors || saved.error) {
          handleErrors(saved);
          return;
        }
      } catch {
        setResult({ error: 'Something went wrong. Please try again.' });
        return;
      }

      toast.success('Share page created');
      onSuccess();
    });
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    save();
  };

  const { errors, error } = result;

  return (
    <form onSubmit={handleSubmit}>
      <div className='grid gap-4'>
        <FormField
          name='title'
          label='Page name'
          required
          error={errors?.title?.errors?.[0]}
        >
          <Input
            id={fieldId('title')}
            value={title}
            onChange={(event) => handleTitleChange(event.target.value)}
            placeholder='Fintech Java shortlist'
            maxLength={SHARE_TITLE_MAX_LENGTH}
            autoComplete='off'
            autoFocus={true}
            disabled={isSaving}
            aria-invalid={Boolean(errors?.title) || undefined}
          />
          <p className='text-sm text-gray-500'>Shown as the heading of the page.</p>
        </FormField>

        <SharePageAddressField
          prefix={sharePageAddressPrefix(tenant)}
          slug={slug}
          isEditing={isEditingAddress}
          error={slugError}
          disabled={isSaving}
          onEdit={() => setIsEditingAddress(true)}
          onSlugChange={handleSlugChange}
        />

        <div className='flex items-start justify-between gap-4'>
          <div className='grid gap-1'>
            <Label htmlFor={fieldId('showCandidateNames')}>Show candidate names</Label>
            <p className='text-sm text-gray-500'>
              Shows each candidate&apos;s first and last name. Email, phone and pay are
              never shown.
            </p>
          </div>

          <Switch
            id={fieldId('showCandidateNames')}
            checked={showCandidateNames}
            onCheckedChange={handleShowNamesChange}
            disabled={isSaving}
          />
        </div>

        <FormField name='access' label='Access'>
          <NativeSelect
            id={fieldId('access')}
            value={access}
            onChange={(event) => setAccess(event.target.value as ShareAccess)}
            disabled={isSaving}
          >
            {ACCESS_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>

          <p className='text-sm text-gray-500'>{ACCESS_HINTS[access]}</p>

          {showCandidateNames && access === ShareAccess.OPEN && (
            <p className='text-sm text-amber-600'>{OPEN_NAMES_WARNING}</p>
          )}
        </FormField>

        {error && <p className='text-sm text-red-500'>{error}</p>}

        <DialogFooter>
          <DialogClose asChild>
            <Button type='button' variant='outline' disabled={isSaving}>
              Cancel
            </Button>
          </DialogClose>

          <Button type='submit' disabled={isSaving || Boolean(slugError)}>
            {isSaving ? 'Creating…' : 'Create'}
          </Button>
        </DialogFooter>
      </div>
    </form>
  );
};
