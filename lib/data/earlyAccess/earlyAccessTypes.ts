export const EARLY_ACCESS_MAX_LENGTHS = {
  name: 100,
  email: 254,
  company: 100,
} as const;

export const EARLY_ACCESS_CONSULTANT_COUNTS = [
  '1-10',
  '11-25',
  '26-50',
  '51-100',
  'More than 100',
] as const;

export const EARLY_ACCESS_AUDIENCES = ['clients', 'vendors', 'both'] as const;

export type EarlyAccessAudience = (typeof EARLY_ACCESS_AUDIENCES)[number];

export const EARLY_ACCESS_AUDIENCE_LABELS: Record<EarlyAccessAudience, string> = {
  clients: 'End clients',
  vendors: 'Vendors',
  both: 'Both',
};
