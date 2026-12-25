import { isOrgMember } from '@/lib/auth/isOrgMember';
import { getSearchTerms } from '@/lib/data/candidates/candidateSearch';
import { getSharePageProfiles } from '@/lib/data/profiles/profileData';
import { createProfileId } from '@/lib/data/profiles/profileTransforms';
import { createRequestsRepo, withRequestsRepo } from '@/lib/repos/requests';
import { withSharePageDecisionsRepo } from '@/lib/repos/sharePageDecisions';
import { withSharePageRecipientsRepo } from '@/lib/repos/sharePageRecipients';
import { withSharePagesRepo } from '@/lib/repos/sharePages';
import { auth } from '@clerk/nextjs/server';
import { cache } from 'react';
import {
  getRecipientToken,
  hasAccessCookie,
  saveRecipientToken,
} from './sharePageAccess';
import {
  createRecipientId,
  decodeSharePageId,
  mapProfileSharePageRow,
  mapSharePageListRow,
  mapSharePageProfileRow,
  mapSharePageRecipientRow,
  mapSharePageRowToSharePage,
} from './sharePageTransforms';
import {
  RecipientDecisions,
  RecipientReview,
  SharePageDecisionsByProfile,
  SELECT_PROFILES_PAGE_SIZE,
  SELECT_PROFILES_SEARCH_MAX_LENGTH,
  SelectableSharePageProfilesPage,
  ShareAccess,
  SharePageStatus,
  SharePageView,
} from './sharePageTypes';

export const getSharePages = async (orgId: string) =>
  (await withSharePagesRepo(orgId, (repo) => repo.getAll())).map(mapSharePageListRow);

export const getSharePagesForProfile = async (orgId: string, profileId: string) =>
  (await withSharePagesRepo(orgId, (repo) => repo.getAllForProfile(profileId))).map(
    mapProfileSharePageRow,
  );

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

const mapRecipientReview = (
  row?: Awaited<
    ReturnType<ReturnType<typeof createRequestsRepo>['getLatestReviews']>
  >[number],
): RecipientReview | undefined =>
  row?.outcome
    ? { outcome: row.outcome, note: row.note ?? undefined, sentAt: row.sentAt }
    : undefined;

export const getSharePageRecipients = async (orgId: string, sharePageUrlId: string) => {
  const id = decodeSharePageId(sharePageUrlId);
  if (!id) return { recipients: [], suggestions: [] };

  const [{ recipients, suggestions }, reviews] = await Promise.all([
    withSharePageRecipientsRepo(orgId, async (repo) => {
      const [recipients, suggestions] = await Promise.all([
        repo.getAllByPageId(id),
        repo.getEarlierRecipients(id),
      ]);

      return { recipients, suggestions };
    }),
    withRequestsRepo(orgId, (repo) => repo.getLatestReviews(id)),
  ]);

  return {
    recipients: recipients.map((row) => ({
      ...mapSharePageRecipientRow(row),
      review: mapRecipientReview(reviews.find((r) => r.recipientId === row.id)),
    })),
    suggestions,
  };
};

export const getSharePageDecisions = async (orgId: string, sharePageUrlId: string) => {
  const byProfile: SharePageDecisionsByProfile = {};
  const id = decodeSharePageId(sharePageUrlId);
  if (!id) return byProfile;

  const rows = await withRequestsRepo(orgId, (repo) => repo.getLatestReviewDecisions(id));

  for (const { profileId, recipientId, recipientName, decision } of rows) {
    if (!decision || !profileId) continue;

    (byProfile[createProfileId(profileId)] ??= []).push({
      recipientName,
      decision,
      recipientId: createRecipientId(recipientId),
    });
  }

  return byProfile;
};

export const getSharePageDrafts = async (orgId: string, sharePageUrlId: string) => {
  const id = decodeSharePageId(sharePageUrlId);
  if (!id) return [];

  const rows = await withSharePageDecisionsRepo(orgId, (repo) => repo.getAllByPageId(id));

  return rows.map(({ recipientId, profileId }) => ({
    recipientId: createRecipientId(recipientId),
    profileId: createProfileId(profileId),
  }));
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

// Not getAppContext: it 404s anyone who isn't a member, and visitors are the audience.
const isSignedInMember = async (orgId: string) => {
  const { userId: clerkUserId } = await auth();

  return clerkUserId ? await isOrgMember(clerkUserId, orgId) : false;
};

// A member never reviews as a recipient, so the page they see is the generic one.
const getRecipient = async (orgId: string, pageId: string) => {
  const token = await getRecipientToken(pageId);

  if (!token || (await isSignedInMember(orgId))) return undefined;

  return await withSharePageRecipientsRepo(orgId, (repo) =>
    repo.getByToken(pageId, token),
  );
};

const getOpenablePage = async (orgId: string, slug: string) => {
  const page = await withSharePagesRepo(orgId, (repo) => repo.getBySlug(slug));

  if (!page) return { kind: 'unavailable' } as const;

  const isDraft = page.status !== SharePageStatus.PUBLISHED;
  const isOpen = page.access === ShareAccess.OPEN;
  const recipient = await getRecipient(orgId, page.id);

  if ((isDraft || !isOpen) && !(await isSignedInMember(orgId))) {
    if (isDraft) return { kind: 'unavailable' } as const;

    if (!recipient && !(await hasAccessCookie(page))) return { kind: 'gate' } as const;
  }

  return { kind: 'page', page, isDraft, recipient } as const;
};

// What a recipient's personal link does before it redirects to the page: remember who
// they are and when they came. A member, a draft and an unknown token do nothing, so
// the page then treats the visitor as it would without the link.
export const openSharePageAsRecipient = async (
  orgId: string,
  slug: string,
  token: string,
) => {
  if (await isSignedInMember(orgId)) return;

  const page = await withSharePagesRepo(orgId, (repo) => repo.getBySlug(slug));

  if (page?.status !== SharePageStatus.PUBLISHED) return;

  await withSharePageRecipientsRepo(orgId, async (repo) => {
    const recipient = await repo.getByToken(page.id, token);

    if (!recipient) return;

    await repo.markOpened(recipient.id);
    await saveRecipientToken(page.id, token);
  });
};

const getRecipientDecisions = async (orgId: string, recipientId: string) => {
  const rows = await withSharePageDecisionsRepo(orgId, (repo) =>
    repo.getAllByRecipientId(recipientId),
  );

  return Object.fromEntries(
    rows.map(({ profileId, decision }) => [createProfileId(profileId), decision]),
  );
};

const getSentDecisions = async (
  orgId: string,
  sharePageId: string,
  recipientId: string,
) => {
  const rows = await withRequestsRepo(orgId, (repo) =>
    repo.getLatestSentDecisions(sharePageId, recipientId),
  );
  if (!rows) return undefined;

  const decisions: RecipientDecisions = {};

  for (const { profileId, decision } of rows) {
    if (decision && profileId) decisions[createProfileId(profileId)] = decision;
  }

  return decisions;
};

// A draft or a missing page is unavailable, so a visitor can't tell them apart; a
// published private page shows the gate until the visitor has the passcode cookie or a
// recipient's. Memoized so the page and its metadata share one lookup.
export const getSharePageView = cache(
  async (orgId: string, slug: string): Promise<SharePageView> => {
    const opened = await getOpenablePage(orgId, slug);

    if (opened.kind !== 'page') return opened;

    const { page, isDraft, recipient } = opened;

    return {
      kind: 'page',
      page: { title: page.title, access: page.access },
      profiles: await getSharePageProfiles(orgId, page.id, {
        withNames: page.showCandidateNames,
      }),
      isDraft,
      recipient: recipient && {
        name: recipient.name,
        decisions: await getRecipientDecisions(orgId, recipient.id),
        sentDecisions: await getSentDecisions(orgId, page.id, recipient.id),
      },
    };
  },
);

// For tagging a request with the page it came from: the same rule as the page itself,
// and a member previewing a draft doesn't count.
export const getSharePageForRequest = async (orgId: string, slug: string) => {
  const opened = await getOpenablePage(orgId, slug);

  return opened.kind === 'page' && !opened.isDraft
    ? { sharePageId: opened.page.id, recipient: opened.recipient }
    : undefined;
};

// Only a recipient's own link lets a visitor decide, and only on a published page.
export const getReviewingRecipient = async (orgId: string, slug: string) => {
  const opened = await getSharePageForRequest(orgId, slug);

  return opened?.recipient
    ? { sharePageId: opened.sharePageId, recipientId: opened.recipient.id }
    : undefined;
};
