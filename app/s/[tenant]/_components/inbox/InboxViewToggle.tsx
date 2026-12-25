'use client';

import { Button } from '@/components/ui/button';
import { InboxView } from '@/lib/data/requests/requestTypes';

const VIEW_OPTIONS = [
  { view: InboxView.MINE, label: 'Mine' },
  { view: InboxView.ALL, label: 'All' },
];

interface InboxViewToggleProps {
  view: InboxView;
  onViewChange: (view: InboxView) => void;
}

export const InboxViewToggle = ({ view, onViewChange }: InboxViewToggleProps) => (
  <div className='flex gap-1'>
    {VIEW_OPTIONS.map((option) => (
      <Button
        key={option.view}
        size='sm'
        variant={option.view === view ? 'default' : 'outline'}
        aria-pressed={option.view === view}
        onClick={() => onViewChange(option.view)}
      >
        {option.label}
      </Button>
    ))}
  </div>
);
