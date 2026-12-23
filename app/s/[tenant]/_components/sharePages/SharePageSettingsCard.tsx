import { InfoCard } from '@/app/s/[tenant]/_components/InfoCard';
import { InfoItem } from '@/app/s/[tenant]/_components/InfoItem';
import { EditSharePageButton } from '@/app/s/[tenant]/_components/sharePages/EditSharePageButton';
import { SharePagePasscode } from '@/app/s/[tenant]/_components/sharePages/SharePagePasscode';
import { sharePageAddressPrefix } from '@/lib/data/sharePages/shareAddress';
import {
  SHARE_ACCESS_LABELS,
  ShareAccess,
  SharePage,
} from '@/lib/data/sharePages/sharePageTypes';
import { KeyIcon, LinkIcon, LockClosedIcon, UserIcon } from '@heroicons/react/24/outline';

interface SharePageSettingsCardProps {
  tenant: string;
  sharePage: SharePage;
  hasRecipients: boolean;
  className?: string;
}

export const SharePageSettingsCard = ({
  tenant,
  sharePage,
  hasRecipients,
  className,
}: SharePageSettingsCardProps) => {
  const { id, title, slug, showCandidateNames, access, passcode } = sharePage;

  return (
    <InfoCard
      title='Settings'
      action={
        <EditSharePageButton
          sharePage={{ id, title, slug, showCandidateNames, access }}
          hasRecipients={hasRecipients}
        />
      }
      className={className}
    >
      <InfoItem icon={LinkIcon} label='Address'>
        <span className='font-normal text-gray-500'>
          {sharePageAddressPrefix(tenant)}
        </span>
        {slug}
      </InfoItem>

      <div className='mt-3 grid grid-cols-1 gap-4 border-t border-gray-200 pt-3 sm:grid-cols-3'>
        <InfoItem icon={UserIcon} label='Candidate names'>
          {showCandidateNames ? 'Shown' : 'Hidden'}
        </InfoItem>

        <InfoItem
          icon={LockClosedIcon}
          label='Access'
          className='sm:border-l sm:border-gray-200 sm:pl-4'
        >
          {SHARE_ACCESS_LABELS[access]}
        </InfoItem>

        {access === ShareAccess.PRIVATE && passcode && (
          <InfoItem
            icon={KeyIcon}
            label='Passcode'
            className='sm:border-l sm:border-gray-200 sm:pl-4'
          >
            <SharePagePasscode sharePageId={id} passcode={passcode} />
          </InfoItem>
        )}
      </div>
    </InfoCard>
  );
};
