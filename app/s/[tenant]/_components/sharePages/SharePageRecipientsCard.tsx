import { InfoCard } from '@/app/s/[tenant]/_components/InfoCard';
import { AddSharePageRecipientButton } from '@/app/s/[tenant]/_components/sharePages/AddSharePageRecipientButton';
import { SharePageRecipients } from '@/app/s/[tenant]/_components/sharePages/SharePageRecipients';
import {
  RecipientSuggestion,
  SharePageDecisionsByProfile,
  SharePageRecipient,
} from '@/lib/data/sharePages/sharePageTypes';

interface SharePageRecipientsCardProps {
  sharePageId: string;
  slug: string;
  recipients: SharePageRecipient[];
  suggestions: RecipientSuggestion[];
  decisions: SharePageDecisionsByProfile;
  className?: string;
}

export const SharePageRecipientsCard = ({
  sharePageId,
  slug,
  recipients,
  suggestions,
  decisions,
  className,
}: SharePageRecipientsCardProps) => (
  <InfoCard
    title='Recipients'
    action={
      <AddSharePageRecipientButton sharePageId={sharePageId} suggestions={suggestions} />
    }
    className={className}
  >
    <SharePageRecipients
      sharePageId={sharePageId}
      slug={slug}
      recipients={recipients}
      decisions={decisions}
    />
  </InfoCard>
);
