import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils/cn';

export type StatusTone = 'success' | 'danger' | 'neutral';

const DOT_CLASSES: Record<StatusTone, string> = {
  success: 'from-emerald-400 via-emerald-500 to-emerald-600',
  danger: 'from-red-300 via-red-500 to-red-600',
  neutral: 'from-gray-300 via-gray-400 to-gray-500',
};

interface StatusBadgeProps {
  tone: StatusTone;
  label: string;
}

export const StatusBadge = ({ tone, label }: StatusBadgeProps) => (
  <Badge variant='outline'>
    <span
      className={cn(
        'h-2 w-2 rounded-full bg-gradient-to-br shadow-sm',
        DOT_CLASSES[tone],
      )}
    />
    {label}
  </Badge>
);
