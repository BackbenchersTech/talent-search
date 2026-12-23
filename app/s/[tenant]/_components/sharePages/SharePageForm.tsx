'use client';

import { FormField, fieldId } from '@/app/s/[tenant]/_components/forms/FormField';
import { SharePageAddressField } from '@/app/s/[tenant]/_components/sharePages/SharePageAddressField';
import { Button } from '@/components/ui/button';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import {
  createSharePage,
  CreateSharePageForProfileResult,
  createSharePageForProfile,
  SharePageInput,
  updateSharePage,
} from '@/lib/data/sharePages/actions';
import { sharePageAddressPrefix } from '@/lib/data/sharePages/shareAddress';
import {
  getShareSlugError,
  slugifyShareTitle,
} from '@/lib/data/sharePages/sharePageSlug';
import {
  CreatedSharePage,
  SHARE_ACCESS_LABELS,
  SHARE_TITLE_MAX_LENGTH,
  ShareAccess,
  SharePageSettings,
} from '@/lib/data/sharePages/sharePageTypes';
import { tenantPath } from '@/lib/tenancy/paths';
import { useParams, useRouter } from 'next/navigation';
import { SubmitEvent, useState, useTransition } from 'react';
import { toast } from 'sonner';

const ACCESS_OPTIONS = Object.entries(SHARE_ACCESS_LABELS) as [ShareAccess, string][];

const ACCESS_HINTS: Record<ShareAccess, string> = {
  open: 'Anyone with the link can view the page. Visits are not tracked.',
  private:
    'For specific people. Add recipients to send each a personal link and see who opened it. Anyone else needs an auttomatically generated passcode.',
};

const HAS_RECIPIENTS_HINT = 'Remove recipients to make this page open.';

const OPEN_NAMES_WARNING =
  'Anyone visiting this page can see candidate names, and it may appear in search results.';

const ADDRESS_CHANGE_WARNING = 'Links to the old address will stop working.';

interface SharePageFormProps {
  /** The page being edited; without it the form creates a page. */
  sharePage?: SharePageSettings;
  hasRecipients?: boolean;
  /** Creates the page already published with this profile on it. */
  profileId?: string;
  /** With `profileId` it gets the page that was created, instead of the editor opening. */
  onSuccess: (createdPage?: CreatedSharePage) => void;
}

/**
 * This is a separate component so that closing the dialog discards its state
 * (Radix unmounts the content). Don't switch to <form action>: React resets the
 * form after an action, so a failed save would snap the Access select back to
 * Open while the state still says Private.
 */
export const SharePageForm = ({
  sharePage,
  hasRecipients,
  profileId,
  onSuccess,
}: SharePageFormProps) => {
  const router = useRouter();
  const { tenant } = useParams<{ tenant: string }>();
  const [title, setTitle] = useState(sharePage?.title ?? '');
  const [slug, setSlug] = useState(sharePage?.slug ?? '');
  // a saved address never follows the name, or editing the name would break links
  const [isSlugEdited, setIsSlugEdited] = useState(Boolean(sharePage));
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [showCandidateNames, setShowCandidateNames] = useState(
    sharePage?.showCandidateNames ?? false,
  );
  const [access, setAccess] = useState<ShareAccess>(
    sharePage?.access ?? ShareAccess.OPEN,
  );
  const [result, setResult] = useState<CreateSharePageForProfileResult>({});
  // the address the server refused, so its message goes away once the address changes
  const [slugRefusal, setSlugRefusal] = useState<{
    slug: string;
    message: string;
  } | null>(null);
  const [isSaving, startTransition] = useTransition();

  const accessOptions = hasRecipients
    ? ACCESS_OPTIONS.filter(([value]) => value !== ShareAccess.OPEN)
    : ACCESS_OPTIONS;
  const trimmedSlug = slug.trim();
  const slugError =
    (isEditingAddress || trimmedSlug ? getShareSlugError(trimmedSlug) : null) ??
    (slugRefusal?.slug === slug ? slugRefusal.message : null);
  const addressChangeWarning =
    sharePage && trimmedSlug !== sharePage.slug ? ADDRESS_CHANGE_WARNING : null;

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
      setAccess(ShareAccess.PRIVATE);
    }
  };

  const handleErrors = (saved: CreateSharePageForProfileResult) => {
    setResult(saved);

    // with no name yet there is no address to fix
    const slugMessage = saved.errors?.title ? undefined : saved.errors?.slug?.errors?.[0];

    if (slugMessage) {
      setSlugRefusal({ slug, message: slugMessage });
      setIsEditingAddress(true);
    }
  };

  const submit = (values: SharePageInput) => {
    if (sharePage) {
      return updateSharePage(sharePage.id, values);
    }

    if (profileId) {
      return createSharePageForProfile(values, profileId);
    }

    return createSharePage(values);
  };

  const save = () => {
    setResult({});
    const values = { title, slug, showCandidateNames, access };

    startTransition(async () => {
      let saved: CreateSharePageForProfileResult;

      try {
        saved = await submit(values);
      } catch {
        setResult({ error: 'Something went wrong. Please try again.' });
        return;
      }

      if (saved.errors || saved.error) {
        handleErrors(saved);
        return;
      }

      if (profileId) {
        onSuccess(saved.page);
        return;
      }

      toast.success(sharePage ? 'Share page updated' : 'Share page created');

      if (saved.id) {
        router.push(tenantPath(tenant, `/share-pages/${saved.id}`));
      }

      onSuccess();
    });
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    save();
  };

  const { errors, error } = result;
  const [idleLabel, busyLabel] = sharePage
    ? ['Save', 'Saving…']
    : ['Create', 'Creating…'];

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
          addressChangeWarning={addressChangeWarning}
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
            {accessOptions.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>

          <p className='text-sm text-gray-500'>{ACCESS_HINTS[access]}</p>

          {hasRecipients && (
            <p className='text-sm text-gray-500'>{HAS_RECIPIENTS_HINT}</p>
          )}

          {showCandidateNames && access === ShareAccess.OPEN && (
            <p className='text-sm text-amber-600'>{OPEN_NAMES_WARNING}</p>
          )}
        </FormField>

        {error && <p className='text-sm text-red-500'>{error}</p>}

        <DialogFooter>
          {!profileId && (
            <DialogClose asChild>
              <Button type='button' variant='outline' disabled={isSaving}>
                Cancel
              </Button>
            </DialogClose>
          )}

          <Button type='submit' disabled={isSaving || Boolean(slugError)}>
            {isSaving ? busyLabel : idleLabel}
          </Button>
        </DialogFooter>
      </div>
    </form>
  );
};
