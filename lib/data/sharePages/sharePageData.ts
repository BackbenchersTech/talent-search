import { getSearchTerms } from '@/lib/data/candidates/candidateSearch';
import { withSharePagesRepo } from '@/lib/repos/sharePages';
import {
  decodeSharePageId,
  mapSharePageListRow,
  mapSharePageProfileRow,
  mapSharePageRowToSharePage,
} from './sharePageTransforms';
import {
  SELECT_PROFILES_PAGE_SIZE,
  SELECT_PROFILES_SEARCH_MAX_LENGTH,
  SelectableSharePageProfilesPage,
} from './sharePageTypes';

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

export const searchSelectableProfiles = async (
  orgId: string,
  sharePageUrlId: string,
  { search, offset }: { search: string; offset: number },
): Promise<SelectableSharePageProfilesPage | undefined> => {
  const id = decodeSharePageId(sharePageUrlId);
  if (!id) return undefined;

  return await withSharePagesRepo(orgId, async (repo) => {
    if (!(await repo.getById(id))) return undefined;

    const rows = await repo.searchPublishedProfiles(id, {
      searchTerms: getSearchTerms(search.slice(0, SELECT_PROFILES_SEARCH_MAX_LENGTH)),
      limit: SELECT_PROFILES_PAGE_SIZE + 1,
      offset,
    });

    return {
      profiles: rows
        .slice(0, SELECT_PROFILES_PAGE_SIZE)
        .map((row) => ({ ...mapSharePageProfileRow(row), onPage: row.onPage })),
      hasMore: rows.length > SELECT_PROFILES_PAGE_SIZE,
    };
  });
};
