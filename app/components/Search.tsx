'use client';

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group';
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { ChangeEventHandler, ComponentProps, useRef } from 'react';

type SearchProps = Omit<ComponentProps<'input'>, 'ref'> & {
  onChange: ChangeEventHandler<HTMLInputElement>;
  onClear?: () => void;
};

export const Search = ({ onClear, onKeyDown, ...inputProps }: SearchProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const canClear = Boolean(onClear && inputProps.value);

  const handleClear = () => {
    onClear?.();
    inputRef.current?.focus();
  };

  return (
    <InputGroup className='w-full shadow-none'>
      <InputGroupInput
        ref={inputRef}
        placeholder='Type to search'
        {...inputProps}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (e.key === 'Escape' && canClear) {
            e.preventDefault();
            handleClear();
          }
        }}
      />

      <InputGroupAddon>
        <MagnifyingGlassIcon className='size-4' />
      </InputGroupAddon>

      {canClear && (
        <InputGroupAddon align='inline-end'>
          <InputGroupButton
            size='icon-xs'
            aria-label='Clear search'
            onClick={handleClear}
          >
            <XMarkIcon className='size-4' />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
};
