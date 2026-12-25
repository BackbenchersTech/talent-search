import { DecisionStatusBadge } from '@/app/s/[tenant]/_components/review/DecisionStatusBadge';
import { SharePageProfileDecision } from '@/lib/data/sharePages/sharePageTypes';

export const RecipientDecisionList = ({
  decisions,
}: {
  decisions: SharePageProfileDecision[];
}) => (
  <ul className='flex flex-wrap gap-1.5'>
    {decisions.map(({ recipientId, recipientName, decision }) => (
      <li key={recipientId}>
        <DecisionStatusBadge decision={decision} name={recipientName} />
      </li>
    ))}
  </ul>
);
