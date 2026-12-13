import { withSharePagesRepo } from '@/lib/repos/sharePages';
import { mapSharePageListRow } from './shareTransforms';

export const getSharePages = async (orgId: string) =>
  (await withSharePagesRepo(orgId, (repo) => repo.getAll())).map(mapSharePageListRow);
