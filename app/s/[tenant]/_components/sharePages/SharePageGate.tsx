'use client';

import {
  OTPField,
  OTPFieldGroup,
  OTPFieldSeparator,
  OTPFieldSlot,
} from '@/components/ui/otp-field';
import { UnlockSharePageResult, unlockSharePage } from '@/lib/data/sharePages/actions';
import { PASSCODE_ALPHABET, PASSCODE_LENGTH } from '@/lib/data/sharePages/sharePageTypes';
import { cn } from '@/lib/utils/cn';
import { Ref, useId, useRef, useState, useTransition } from 'react';

// Matches how the passcode is shown to the page's owner: K7M2-9QX4
const GROUP_SIZE = PASSCODE_LENGTH / 2;

const keepPasscodeCharacters = (value: string) =>
  [...value.toUpperCase()].filter((char) => PASSCODE_ALPHABET.includes(char)).join('');

interface PasscodeSlotsProps {
  firstIndex: number;
  isInvalid: boolean;
  firstSlot: Ref<HTMLInputElement>;
}

const PasscodeSlots = ({ firstIndex, isInvalid, firstSlot }: PasscodeSlotsProps) => (
  <OTPFieldGroup>
    {Array.from({ length: GROUP_SIZE }, (_, i) => (
      <OTPFieldSlot
        key={firstIndex + i}
        ref={firstIndex + i === 0 ? firstSlot : undefined}
        autoFocus={firstIndex + i === 0}
        aria-invalid={isInvalid || undefined}
      />
    ))}
  </OTPFieldGroup>
);

export const SharePageGate = ({ slug }: { slug: string }) => {
  const labelId = useId();
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string>();
  const [isChecking, startTransition] = useTransition();
  const firstSlot = useRef<HTMLInputElement>(null);

  const unlock = (code: string) => {
    startTransition(async () => {
      let result: UnlockSharePageResult;

      try {
        result = await unlockSharePage(slug, code);
      } catch {
        result = { error: 'Something went wrong. Please try again.' };
      }

      // On success the page swaps by itself: Next re-renders it when an action sets a cookie.
      if (result.error) {
        setError(result.error);
        setPasscode('');
        firstSlot.current?.focus();
      }
    });
  };

  return (
    <div className='mx-auto mt-24 max-w-md px-6 text-center'>
      <h1 className='text-xl font-medium text-gray-900'>This page is protected</h1>

      <p id={labelId} className='mt-2 text-sm text-gray-600'>
        Enter the passcode sent with the link.
      </p>

      <OTPField
        className='mt-8'
        length={PASSCODE_LENGTH}
        validationType='alphanumeric'
        normalizeValue={keepPasscodeCharacters}
        aria-labelledby={labelId}
        value={passcode}
        readOnly={isChecking}
        onValueChange={(value) => {
          setPasscode(value);
          setError(undefined);
        }}
        onValueComplete={unlock}
      >
        <PasscodeSlots firstIndex={0} isInvalid={!!error} firstSlot={firstSlot} />

        <OTPFieldSeparator />

        <PasscodeSlots
          firstIndex={GROUP_SIZE}
          isInvalid={!!error}
          firstSlot={firstSlot}
        />
      </OTPField>

      <p
        aria-live='polite'
        className={cn('mt-3 min-h-5 text-sm', error ? 'text-red-500' : 'text-gray-500')}
      >
        {error ?? (isChecking ? 'Checking…' : '')}
      </p>
    </div>
  );
};
