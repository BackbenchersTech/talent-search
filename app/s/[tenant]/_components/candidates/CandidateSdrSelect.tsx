'use client';

import { NativeSelect } from '@/components/ui/native-select';
import { updateCandidateSdr } from '@/lib/data/candidates/actions';
import { CandidateSdr } from '@/lib/data/candidates/candidateTypes';
import { cn } from '@/lib/utils/cn';
import { useParams } from 'next/navigation';
import { useOptimistic, useTransition } from 'react';
import { toast } from 'sonner';

export const CandidateSdrSelect = ({ sdr }: { sdr: CandidateSdr }) => {
  const { id } = useParams<{ id: string }>();
  // falls back to the saved value when the transition ends, so a failed save undoes itself
  const [selected, setSelected] = useOptimistic(sdr.userId ?? '');
  const [isSaving, startTransition] = useTransition();

  const save = (userId: string) => {
    startTransition(async () => {
      setSelected(userId);

      try {
        const { error } = await updateCandidateSdr(id, userId || null);

        if (error) {
          toast.error(error);
          return;
        }
      } catch {
        toast.error('Something went wrong. Please try again.');
        return;
      }

      toast.success('Assignment updated');
    });
  };

  return (
    <NativeSelect
      aria-label='Assigned to'
      // reads as a value like its neighbors; the negative margins keep its text aligned
      className={cn(
        '-my-1 -ml-[9px] w-fit max-w-full',
        '[&_select]:block [&_select]:[field-sizing:content] [&_select]:h-7 [&_select]:cursor-pointer [&_select]:border-transparent [&_select]:py-0 [&_select]:pr-8 [&_select]:pl-2 [&_select]:shadow-none [&_select]:hover:bg-gray-100',
      )}
      value={selected}
      onChange={(e) => save(e.target.value)}
      disabled={isSaving}
    >
      <option value=''>Unassigned</option>
      {sdr.options.map(({ userId, label }) => (
        <option key={userId} value={userId}>
          {label}
        </option>
      ))}
    </NativeSelect>
  );
};
