'use client';

import { Search } from '@/app/components/Search';
import { CANDIDATES_SEARCH_MAX_LENGTH } from '@/app/s/[tenant]/_utils/candidateTable';
import { useEffect, useState } from 'react';

const DEBOUNCE_MS = 300;

interface CandidatesSearchProps {
  search: string;
  onSearchChange: (search: string) => void;
}

export const CandidatesSearch = ({ search, onSearchChange }: CandidatesSearchProps) => {
  // typed text that `search` hasn't caught up with; null means the box shows `search`
  const [draft, setDraft] = useState<string | null>(null);

  useEffect(() => {
    if (draft === null) return;

    const timeout = setTimeout(
      () => {
        onSearchChange(draft);
        setDraft(null);
      },
      draft ? DEBOUNCE_MS : 0,
    );

    return () => clearTimeout(timeout);
  }, [draft, onSearchChange]);

  return (
    <Search
      aria-label='Search candidates by name, title or ref code'
      placeholder='Search by name, title or ref code'
      maxLength={CANDIDATES_SEARCH_MAX_LENGTH}
      value={draft ?? search}
      onChange={(e) => setDraft(e.target.value)}
      onClear={() => setDraft('')}
    />
  );
};
