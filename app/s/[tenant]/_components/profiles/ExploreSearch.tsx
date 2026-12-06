'use client';

import { Search } from '@/app/components/Search';
import { ChangeEvent } from 'react';

export const ExploreSearch = () => {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    // TODO: implement search functionality
    console.log('Search query:', e.target.value);
  };

  return <Search onChange={handleChange} />;
};
