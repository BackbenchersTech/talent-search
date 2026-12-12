'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ProfileOption } from '@/lib/data/profiles/profileTypes';
import { ReactNode } from 'react';
import { CreateProfileForm } from './CreateProfileForm';

interface CreateProfileDialogProps {
  /** Element that opens the dialog (button, link, etc.). */
  children: ReactNode;
  /** The candidate's existing profiles, offered as a starting point. */
  profiles: ProfileOption[];
}

export const CreateProfileDialog = ({ children, profiles }: CreateProfileDialogProps) => {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent className='sm:max-w-[425px]'>
        <DialogHeader>
          <DialogTitle>New profile</DialogTitle>
          <DialogDescription>
            Enter a title for the new job profile. Everything else can be filled in on the
            profile page.
          </DialogDescription>
        </DialogHeader>

        <CreateProfileForm profiles={profiles} />
      </DialogContent>
    </Dialog>
  );
};
