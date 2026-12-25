'use client';

import { SentRequest } from '@/app/s/[tenant]/_components/requests/RequestForm';
import { Button } from '@/components/ui/button';
import { DialogClose, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { CheckCircleIcon } from '@heroicons/react/24/outline';
import { ReactNode } from 'react';

export const RequestSent = ({
  email,
  unavailableCount,
  children,
}: SentRequest & { children?: ReactNode }) => (
  <div className='flex flex-col items-center gap-4 py-4 text-center'>
    <CheckCircleIcon className='size-12 text-green-600' />

    <DialogTitle className='sr-only'>Request submitted</DialogTitle>
    <DialogDescription className='text-foreground text-base'>
      Your request was submitted. A team member will contact you soon
      {email && (
        <>
          {' '}
          at <span className='font-medium break-all'>{email}</span>
        </>
      )}
      .
    </DialogDescription>

    {unavailableCount > 0 && (
      <p className='text-sm text-gray-500'>
        {unavailableCount === 1
          ? 'One profile you selected couldn’t be found, so it wasn’t included.'
          : `${unavailableCount} profiles you selected couldn’t be found, so they weren’t included.`}
      </p>
    )}

    {children}

    <DialogClose asChild>
      <Button>Close</Button>
    </DialogClose>
  </div>
);
