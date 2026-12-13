'use client';

import { FormField, fieldId } from '@/app/s/[tenant]/_components/forms/FormField';
import { Button } from '@/components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';
import { PencilIcon } from '@heroicons/react/24/outline';

const EDIT_LABEL = 'Edit address';

interface SharePageAddressFieldProps {
  /** The address up to the slug, such as `acme.cruflo.com/share/`. */
  prefix: string;
  slug: string;
  isEditing: boolean;
  error?: string | null;
  addressChangeWarning?: string | null;
  disabled: boolean;
  onEdit: () => void;
  onSlugChange: (slug: string) => void;
}

export const SharePageAddressField = ({
  prefix,
  slug,
  isEditing,
  error,
  addressChangeWarning,
  disabled,
  onEdit,
  onSlugChange,
}: SharePageAddressFieldProps) => (
  <FormField name='slug' label='Address' error={error ?? undefined}>
    {isEditing ? (
      <InputGroup>
        <InputGroupAddon className='pr-0 text-sm font-normal'>{prefix}</InputGroupAddon>
        <InputGroupInput
          id={fieldId('slug')}
          value={slug}
          onChange={(event) => onSlugChange(event.target.value)}
          autoComplete='off'
          autoCapitalize='none'
          spellCheck={false}
          autoFocus={true}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          className='pl-0!'
        />
      </InputGroup>
    ) : (
      <div className='flex items-center gap-1'>
        <p className='min-w-0 text-sm break-all text-gray-500'>
          {prefix}
          <span className={slug ? 'text-gray-900' : undefined}>
            {slug || 'page-name'}
          </span>
        </p>

        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          className='shrink-0 text-gray-500 hover:bg-gray-200 hover:text-gray-700'
          aria-label={EDIT_LABEL}
          title={EDIT_LABEL}
          onClick={onEdit}
          disabled={disabled}
        >
          <PencilIcon className='size-4' />
        </Button>
      </div>
    )}

    {addressChangeWarning && !error && (
      <p className='text-sm text-amber-600'>{addressChangeWarning}</p>
    )}
  </FormField>
);
