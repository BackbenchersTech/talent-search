'use client';

import { FilterButton } from '@/app/s/[tenant]/_components/FilterButton';
import { fieldId } from '@/app/s/[tenant]/_components/forms/FormField';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

interface OpenToRelocationFilterProps {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}

export const OpenToRelocationFilter = ({
  isOn,
  onChange,
}: OpenToRelocationFilterProps) => (
  <FilterButton
    title='Open to relocation'
    isTitleHidden
    label='Open to relocation'
    isApplied={isOn}
    onClear={() => onChange(false)}
  >
    <div className='flex items-center justify-between gap-4'>
      <Label htmlFor={fieldId('openToRelocation')}>Only open to relocation</Label>

      <Switch
        id={fieldId('openToRelocation')}
        checked={isOn}
        onCheckedChange={onChange}
      />
    </div>
  </FilterButton>
);
