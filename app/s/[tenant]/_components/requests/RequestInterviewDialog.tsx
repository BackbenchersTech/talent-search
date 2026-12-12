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
import { Textarea } from '@/components/ui/textarea';
import {
  CreateRequestResult,
  RequestInput,
  createRequest,
} from '@/lib/data/requests/actions';
import { REQUEST_MAX_LENGTHS } from '@/lib/data/requests/requestTypes';
import { EnvelopeIcon } from '@heroicons/react/24/outline';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

const TITLE = 'Request interview';

/**
 * This is a separate component so that closing the dialog discards its state
 * (Radix unmounts the content). Don't switch to <form action>: React resets the
 * form after an action, so a failed send would clear what the visitor typed.
 */
const RequestInterviewForm = ({
  profileId,
  onSuccess,
}: {
  profileId: string;
  onSuccess: () => void;
}) => {
  const [draft, setDraft] = useState<RequestInput>({
    profileId,
    name: '',
    email: '',
    company: '',
    note: '',
    hpField: '',
  });
  const [result, setResult] = useState<CreateRequestResult>({});
  const [isSending, startTransition] = useTransition();

  const send = () => {
    setResult({});

    startTransition(async () => {
      try {
        const sent = await createRequest(draft);

        if (sent.errors || sent.error) {
          setResult(sent);
          return;
        }
      } catch {
        setResult({ error: 'Something went wrong. Please try again.' });
        return;
      }

      toast.success('Request sent');
      onSuccess();
    });
  };

  const { errors, error } = result;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <div className='grid gap-4'>
        <FormField
          name='request-name'
          label='Name'
          required
          error={errors?.name?.errors?.[0]}
        >
          <Input
            id={fieldId('request-name')}
            autoComplete='name'
            maxLength={REQUEST_MAX_LENGTHS.name}
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            disabled={isSending}
            aria-invalid={Boolean(errors?.name) || undefined}
          />
        </FormField>

        <FormField
          name='request-email'
          label='Work email'
          required
          error={errors?.email?.errors?.[0]}
        >
          <Input
            id={fieldId('request-email')}
            inputMode='email'
            autoComplete='email'
            maxLength={REQUEST_MAX_LENGTHS.email}
            value={draft.email}
            onChange={(e) => setDraft({ ...draft, email: e.target.value })}
            disabled={isSending}
            aria-invalid={Boolean(errors?.email) || undefined}
          />
        </FormField>

        <FormField
          name='request-company'
          label='Company'
          error={errors?.company?.errors?.[0]}
        >
          <Input
            id={fieldId('request-company')}
            autoComplete='organization'
            maxLength={REQUEST_MAX_LENGTHS.company}
            value={draft.company}
            onChange={(e) => setDraft({ ...draft, company: e.target.value })}
            disabled={isSending}
            aria-invalid={Boolean(errors?.company) || undefined}
          />
        </FormField>

        <FormField name='request-note' label='Note' error={errors?.note?.errors?.[0]}>
          <Textarea
            id={fieldId('request-note')}
            className='max-h-40'
            placeholder='The role, timing, or times that work for you'
            maxLength={REQUEST_MAX_LENGTHS.note}
            value={draft.note}
            onChange={(e) => setDraft({ ...draft, note: e.target.value })}
            disabled={isSending}
            aria-invalid={Boolean(errors?.note) || undefined}
          />
        </FormField>

        <input
          className='sr-only'
          aria-hidden='true'
          tabIndex={-1}
          autoComplete='off'
          data-1p-ignore
          data-lpignore='true'
          value={draft.hpField}
          onChange={(e) => setDraft({ ...draft, hpField: e.target.value })}
        />

        {error && <p className='text-sm text-red-500'>{error}</p>}

        <DialogFooter>
          <DialogClose asChild>
            <Button type='button' variant='outline' disabled={isSending}>
              Cancel
            </Button>
          </DialogClose>

          <Button type='submit' disabled={isSending}>
            {isSending ? 'Sending…' : 'Send request'}
          </Button>
        </DialogFooter>
      </div>
    </form>
  );
};

export const RequestInterviewDialog = ({
  profileId,
  title,
  refCode,
  className,
}: {
  profileId: string;
  title: string;
  refCode: string;
  className?: string;
}) => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className={className}>
          <EnvelopeIcon className='size-4' />
          {TITLE}
        </Button>
      </DialogTrigger>

      <DialogContent className='sm:max-w-[425px]'>
        <DialogHeader>
          <DialogTitle>{TITLE}</DialogTitle>
          <DialogDescription>
            {title} · Ref: {refCode}
          </DialogDescription>
        </DialogHeader>

        <RequestInterviewForm profileId={profileId} onSuccess={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
};
