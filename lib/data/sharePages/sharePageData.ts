import { withSharePagesRepo } from '@/lib/repos/sharePages';
import {
  decodeSharePageId,
  mapSharePageListRow,
  mapSharePageProfileRow,
  mapSharePageRowToSharePage,
} from './sharePageTransforms';

export const getSharePages = async (orgId: string) =>
  (await withSharePagesRepo(orgId, (repo) => repo.getAll())).map(mapSharePageListRow);

export const getSharePageWithProfiles = async (orgId: string, sharePageUrlId: string) => {
  const id = decodeSharePageId(sharePageUrlId);
  if (!id) return undefined;

  return await withSharePagesRepo(orgId, async (repo) => {
    const [page, profiles] = await Promise.all([repo.getById(id), repo.getProfiles(id)]);

    return page
      ? {
          page: mapSharePageRowToSharePage(page),
          profiles: profiles.map(mapSharePageProfileRow),
        }
      : undefined;
  });
};
