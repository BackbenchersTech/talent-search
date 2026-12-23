'use client';

import { FormField, fieldId } from '@/app/s/[tenant]/_components/forms/FormField';
import { Button } from '@/components/ui/button';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  addSharePageRecipient,
  SharePageRecipientResult,
} from '@/lib/data/sharePages/actions';
import { REQUEST_MAX_LENGTHS } from '@/lib/data/requests/requestTypes';
import { RecipientSuggestion } from '@/lib/data/sharePages/sharePageTypes';
import { SubmitEvent, useId, useState, useTransition } from 'react';
import { toast } from 'sonner';

interface AddSharePageRecipientFormProps {
  sharePageId: string;
  suggestions: RecipientSuggestion[];
  onSuccess: () => void;
}

/**
 * This is a separate component so that closing the dialog discards its state
 * (Radix unmounts the content).
 */
export const AddSharePageRecipientForm = ({
  sharePageId,
  suggestions,
  onSuccess,
}: AddSharePageRecipientFormProps) => {
  const suggestionsId = useId();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  // a name that was typed is never replaced by a suggestion's
  const [isNameEdited, setIsNameEdited] = useState(false);
  const [result, setResult] = useState<SharePageRecipientResult>({});
  const [isSaving, startTransition] = useTransition();

  const handleEmailChange = (value: string) => {
    setEmail(value);

    const suggestion = suggestions.find(
      (candidate) => candidate.email === value.trim().toLowerCase(),
    );

    if (suggestion && !isNameEdited) {
      setName(suggestion.name);
    }
  };

  const handleNameChange = (value: string) => {
    setName(value);
    setIsNameEdited(true);
  };

  const save = () => {
    setResult({});

    startTransition(async () => {
      let saved: SharePageRecipientResult;

      try {
        saved = await addSharePageRecipient(sharePageId, { name, email });
      } catch {
        setResult({ error: 'Something went wrong. Please try again.' });
        return;
      }

      if (saved.errors || saved.error) {
        setResult(saved);
        return;
      }

      toast.success('Recipient added');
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
          name='recipient-email'
          label='Email'
          required
          error={errors?.email?.errors?.[0]}
        >
          <Input
            id={fieldId('recipient-email')}
            inputMode='email'
            autoComplete='off'
            autoFocus={true}
            list={suggestionsId}
            maxLength={REQUEST_MAX_LENGTHS.email}
            value={email}
            onChange={(event) => handleEmailChange(event.target.value)}
            disabled={isSaving}
            aria-invalid={Boolean(errors?.email) || undefined}
          />

          <datalist id={suggestionsId}>
            {suggestions.map((suggestion) => (
              <option key={suggestion.email} value={suggestion.email}>
                {suggestion.name}
              </option>
            ))}
          </datalist>
        </FormField>

        <FormField
          name='recipient-name'
          label='Name'
          required
          error={errors?.name?.errors?.[0]}
        >
          <Input
            id={fieldId('recipient-name')}
            autoComplete='off'
            maxLength={REQUEST_MAX_LENGTHS.name}
            value={name}
            onChange={(event) => handleNameChange(event.target.value)}
            disabled={isSaving}
            aria-invalid={Boolean(errors?.name) || undefined}
          />
        </FormField>

        {error && <p className='text-sm text-red-500'>{error}</p>}

        <DialogFooter>
          <DialogClose asChild>
            <Button type='button' variant='outline' disabled={isSaving}>
              Cancel
            </Button>
          </DialogClose>

          <Button type='submit' disabled={isSaving}>
            {isSaving ? 'Adding…' : 'Add'}
          </Button>
        </DialogFooter>
      </div>
    </form>
  );
};
