import { SharePageStatusBadge } from '@/app/s/[tenant]/_components/sharePages/SharePageStatusBadge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  ProfileSharePage,
  SHARE_ACCESS_LABELS,
  SharePageStatus,
} from '@/lib/data/sharePages/sharePageTypes';

interface ShareProfilePageRowProps {
  page: ProfileSharePage;
  isPending: boolean;
  onCheckedChange: (isChecked: boolean) => void;
}

export const ShareProfilePageRow = ({
  page,
  isPending,
  onCheckedChange,
}: ShareProfilePageRowProps) => (
  <li>
    <label className='flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-gray-50'>
      <Checkbox
        checked={page.hasProfile}
        onCheckedChange={onCheckedChange}
        disabled={isPending}
      />

      <div className='flex min-w-0 flex-1 flex-col'>
        <span className='truncate text-sm font-medium'>{page.title}</span>

        <span className='flex items-center gap-2 text-xs text-gray-500'>
          {page.showCandidateNames ? 'Names' : 'Hidden'} ·{' '}
          {SHARE_ACCESS_LABELS[page.access]}
          {page.status === SharePageStatus.DRAFT && (
            <SharePageStatusBadge status={page.status} />
          )}
        </span>
      </div>
    </label>
  </li>
);
