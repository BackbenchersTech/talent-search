'use client';

import { FormField, fieldId } from '@/app/s/[tenant]/_components/forms/FormField';
import { TurnstileWidget } from '@/app/s/[tenant]/_components/requests/TurnstileWidget';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import {
  EarlyAccessInput,
  EarlyAccessResult,
  requestEarlyAccess,
} from '@/lib/data/earlyAccess/actions';
import {
  EARLY_ACCESS_AUDIENCES,
  EARLY_ACCESS_AUDIENCE_LABELS,
  EARLY_ACCESS_CONSULTANT_COUNTS,
  EARLY_ACCESS_MAX_LENGTHS,
} from '@/lib/data/earlyAccess/earlyAccessTypes';
import { useEffect, useRef, useState, useTransition } from 'react';

interface EarlyAccessFormProps {
  // the heading and intro, which the thank-you message replaces
  children: React.ReactNode;
}

/**
 * Don't switch to <form action>: React resets the form after an action, so a failed
 * send would clear what the visitor typed.
 */
export const EarlyAccessForm = ({ children }: EarlyAccessFormProps) => {
  const [draft, setDraft] = useState<Omit<EarlyAccessInput, 'turnstileToken'>>({
    name: '',
    email: '',
    company: '',
    consultantCount: '',
    audience: '',
    hpField: '',
  });
  const [result, setResult] = useState<EarlyAccessResult>({});
  const [sentTo, setSentTo] = useState('');
  const [isSending, startTransition] = useTransition();
  const [turnstileToken, setTurnstileToken] = useState('');
  const [widgetKey, setWidgetKey] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The submit button had focus and is gone once the thank-you shows, so focus would
  // fall back to the top of the page and a screen reader would hear nothing.
  useEffect(() => {
    if (sentTo) headingRef.current?.focus();
  }, [sentTo]);

  // A token works once, so after a failed send a new widget makes a new one.
  const renewToken = () => {
    // nothing was spent, and restarting would throw away a check that's still running
    if (!turnstileToken) return;

    setTurnstileToken('');
    setWidgetKey((key) => key + 1);
  };

  const send = () => {
    setResult({});

    startTransition(async () => {
      let sent: EarlyAccessResult;

      try {
        sent = await requestEarlyAccess({ ...draft, turnstileToken });
      } catch {
        setResult({ error: 'Something went wrong. Please try again.' });
        renewToken();

        return;
      }

      if (sent.errors || sent.error) {
        setResult(sent);
        renewToken();

        return;
      }

      setSentTo(draft.email.trim());
    });
  };

  const { errors, error } = result;

  if (sentTo) {
    return (
      <div className='flex min-h-[40vh] flex-col items-center justify-center'>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className='text-center text-3xl leading-tight font-medium outline-none sm:text-4xl'
        >
          Thank you, we&rsquo;ve got your request
        </h1>

        <p className='mt-4 text-center text-gray-800'>
          We&rsquo;ll email {sentTo} to get you started.
        </p>
      </div>
    );
  }

  return (
    <>
      {children}

      <form
        className='mt-10'
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <div className='grid gap-4'>
          <FormField
            name='early-access-name'
            label='Name'
            required
            error={errors?.name?.errors?.[0]}
          >
            <Input
              id={fieldId('early-access-name')}
              autoComplete='name'
              maxLength={EARLY_ACCESS_MAX_LENGTHS.name}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              disabled={isSending}
              aria-invalid={Boolean(errors?.name) || undefined}
            />
          </FormField>

          <FormField
            name='early-access-email'
            label='Work email'
            required
            error={errors?.email?.errors?.[0]}
          >
            <Input
              id={fieldId('early-access-email')}
              inputMode='email'
              autoComplete='email'
              maxLength={EARLY_ACCESS_MAX_LENGTHS.email}
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              disabled={isSending}
              aria-invalid={Boolean(errors?.email) || undefined}
            />
          </FormField>

          <FormField
            name='early-access-company'
            label='Company Name'
            required
            error={errors?.company?.errors?.[0]}
          >
            <Input
              id={fieldId('early-access-company')}
              autoComplete='organization'
              maxLength={EARLY_ACCESS_MAX_LENGTHS.company}
              value={draft.company}
              onChange={(e) => setDraft({ ...draft, company: e.target.value })}
              disabled={isSending}
              aria-invalid={Boolean(errors?.company) || undefined}
            />
          </FormField>

          <FormField
            name='early-access-consultant-count'
            label='How many consultants do you have available?'
            required
            error={errors?.consultantCount?.errors?.[0]}
          >
            <NativeSelect
              id={fieldId('early-access-consultant-count')}
              value={draft.consultantCount}
              onChange={(e) => setDraft({ ...draft, consultantCount: e.target.value })}
              disabled={isSending}
              aria-invalid={Boolean(errors?.consultantCount) || undefined}
            >
              <option value=''>Select one</option>
              {EARLY_ACCESS_CONSULTANT_COUNTS.map((count) => (
                <option key={count} value={count}>
                  {count}
                </option>
              ))}
            </NativeSelect>
          </FormField>

          <FormField
            name='early-access-audience'
            label='Who do you send profiles to?'
            required
            error={errors?.audience?.errors?.[0]}
          >
            <NativeSelect
              id={fieldId('early-access-audience')}
              value={draft.audience}
              onChange={(e) => setDraft({ ...draft, audience: e.target.value })}
              disabled={isSending}
              aria-invalid={Boolean(errors?.audience) || undefined}
            >
              <option value=''>Select one</option>
              {EARLY_ACCESS_AUDIENCES.map((audience) => (
                <option key={audience} value={audience}>
                  {EARLY_ACCESS_AUDIENCE_LABELS[audience]}
                </option>
              ))}
            </NativeSelect>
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

          <TurnstileWidget key={widgetKey} onToken={setTurnstileToken} />

          {error && <p className='text-sm text-red-500'>{error}</p>}

          <Button
            type='submit'
            size='lg'
            className='w-full rounded-full'
            disabled={isSending}
          >
            {isSending ? 'Sending…' : 'Get early access'}
          </Button>
        </div>
      </form>
    </>
  );
};
