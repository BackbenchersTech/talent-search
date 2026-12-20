'use client';

import { Button } from '@/components/ui/button';
import { CandidateUpdate, EmailHolder } from '@/lib/data/candidates/candidateTypes';
import { createProfileFromResume, readResume } from '@/lib/data/profiles/actions';
import { ProfileOption } from '@/lib/data/profiles/profileTypes';
import { MAX_RESUME_BYTES, RESUME_TOO_LARGE_ERROR } from '@/lib/data/profiles/resumeFile';
import type { ScrubbedResumeProfile } from '@/lib/resumes/scrubResumeProfile';
import { tenantPath } from '@/lib/tenancy/paths';
import { cn } from '@/lib/utils/cn';
import { ArrowUpTrayIcon } from '@heroicons/react/24/outline';
import { useParams, useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { CreateProfileDialog } from './CreateProfileDialog';
import { ResumeUpdatesDialog } from './ResumeUpdatesDialog';

interface AddProfileCardProps {
  /** The candidate's existing profiles, offered as a starting point for a new one. */
  profiles: ProfileOption[];
}

interface ResumeReview {
  draft: ScrubbedResumeProfile;
  updates: CandidateUpdate[];
  emailHolder?: EmailHolder;
  unmatchedName?: string;
}

export const AddProfileCard = ({ profiles }: AddProfileCardProps) => {
  const router = useRouter();
  const { tenant, id } = useParams<{ tenant: string; id: string }>();
  const [isDragging, setIsDragging] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [review, setReview] = useState<ResumeReview | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const createProfile = async (
    draft: ScrubbedResumeProfile,
    acceptedUpdates: string[],
  ) => {
    const result = await createProfileFromResume(id, draft, acceptedUpdates);

    if (result.error) {
      toast.error(result.error);
      return;
    }

    setReview(null);
    router.push(tenantPath(tenant, `/candidates/${id}/profiles/${result.profileId}`));
  };

  const handleFiles = (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;

    if (isPending || review) return;

    if (list.length > 1) {
      toast.error('Drop one resume at a time.');
      return;
    }

    const [file] = list;
    if (file.size > MAX_RESUME_BYTES) {
      toast.error(RESUME_TOO_LARGE_ERROR);
      return;
    }

    const formData = new FormData();
    formData.append('resume', file);

    startTransition(async () => {
      const read = await readResume(id, formData);

      if (!read.draft) {
        toast.error(read.error);
        return;
      }

      if (read.updates?.length || read.emailHolder) {
        setReview({
          draft: read.draft,
          updates: read.updates ?? [],
          emailHolder: read.emailHolder,
          unmatchedName: read.unmatchedName,
        });
        return;
      }

      await createProfile(read.draft, []);
    });
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);
        handleFiles(event.dataTransfer.files);
      }}
      className={cn(
        'group flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-md border border-dashed border-gray-300 p-4 text-center text-gray-500 transition-all',
        isDragging
          ? 'border-gray-600 bg-gray-50'
          : 'hover:border-gray-500 hover:bg-gray-50',
      )}
    >
      <input
        ref={inputRef}
        type='file'
        accept='application/pdf,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx'
        className='hidden'
        onChange={(event) => {
          if (event.target.files) {
            handleFiles(event.target.files);
          }
          event.target.value = '';
        }}
      />
      <span className='text-sm text-gray-600'>
        {isPending ? 'Reading the resume…' : 'Upload a resume to create a profile'}
      </span>
      {!isDragging && (
        <>
          <Button
            type='button'
            disabled={isPending}
            onClick={() => inputRef.current?.click()}
          >
            <ArrowUpTrayIcon className='size-4' />
            Upload
          </Button>

          <CreateProfileDialog profiles={profiles}>
            <button
              type='button'
              className='cursor-pointer text-sm text-gray-600 underline-offset-2 transition-colors hover:text-gray-900 hover:underline'
            >
              or create manually
            </button>
          </CreateProfileDialog>
        </>
      )}

      {review && (
        <ResumeUpdatesDialog
          updates={review.updates}
          emailHolder={review.emailHolder}
          unmatchedName={review.unmatchedName}
          isSaving={isPending}
          onSave={(acceptedUpdates) =>
            startTransition(() => createProfile(review.draft, acceptedUpdates))
          }
          onClose={() => setReview(null)}
        />
      )}
    </div>
  );
};
