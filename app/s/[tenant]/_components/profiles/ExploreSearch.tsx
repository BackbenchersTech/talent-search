'use client';

import { Search } from '@/app/components/Search';
import { ChangeEvent } from 'react';

interface ExploreSearchProps {
  value: string;
  onSearch: (text: string) => void;
}

export const ExploreSearch = ({ value, onSearch }: ExploreSearchProps) => {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    onSearch(e.target.value);
  };

  return <Search value={value} onChange={handleChange} onClear={() => onSearch('')} />;
};
