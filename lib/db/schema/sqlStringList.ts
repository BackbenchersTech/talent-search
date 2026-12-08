import { sql } from 'drizzle-orm';

// Interpolating an array into sql`` creates query parameters ($1, $2), which end up
// as-is in migration files and make them fail. Only pass constants: nothing is escaped.
export const sqlStringList = (values: readonly string[]) =>
  sql.raw(values.map((value) => `'${value}'`).join(', '));
