import { withProfilesRepo } from '@/lib/repos/profiles';
import { withCandidatesRepo } from '@/lib/repos/candidates';
import { withCandidateSdrsRepo } from '@/lib/repos/candidateSdrs';
import { withMembershipsRepo } from '@/lib/repos/memberships';
import {
  Candidate,
  CandidateSdr,
  CandidateStatus,
  CandidateWithProfiles,
  CandidateProfileSummary,
  CandidatesSort,
} from './candidateTypes';
import { createProfileId, createRefCode } from '@/lib/data/profiles/profileTransforms';
import { ProfileStatus } from '@/lib/data/profiles/profileTypes';
import { decodeCandidateId, mapCandidateRowToCandidate } from './candidateTransforms';
import { getSearchTerms, sortProfilesBySearchMatch } from './candidateSearch';

export type CandidatesPage = {
  rows: CandidateWithProfiles[];
  total: number;
  page: number;
  totalPages: number;
};

const attachProfilesAndSdrs = async (
  orgId: string,
  candidates: Candidate[],
  searchTerms: string[],
) => {
  // profiles are fetched only for the candidates on this page
  const rawCandidateIds = candidates.map((c) => decodeCandidateId(c.id)!);
  const [profileRows, sdrRows] = await Promise.all([
    withProfilesRepo(orgId, (repo) => repo.getByCandidateIds(rawCandidateIds)),
    withCandidateSdrsRepo(orgId, (repo) =>
      repo.getWithUsersByCandidateIds(rawCandidateIds),
    ),
  ]);

  const profilesByCandidateId = new Map<string, CandidateProfileSummary[]>();
  for (const { id, candidateId, title } of profileRows) {
    const profileSummaries = profilesByCandidateId.get(candidateId) ?? [];
    profileSummaries.push({ id: createProfileId(id), title, refCode: createRefCode(id) });
    profilesByCandidateId.set(candidateId, profileSummaries);
  }

  const sdrLabelByCandidateId = new Map(
    sdrRows.map(({ candidateId, name, email }) => [candidateId, name || email]),
  );

  return candidates.map<CandidateWithProfiles>((candidate) => ({
    ...candidate,
    profiles: sortProfilesBySearchMatch(
      profilesByCandidateId.get(decodeCandidateId(candidate.id)!) ?? [],
      candidate,
      searchTerms,
    ),
    sdrLabel: sdrLabelByCandidateId.get(decodeCandidateId(candidate.id)!),
  }));
};

export const getCandidatesWithProfilesPage = async (
  orgId: string,
  {
    page,
    pageSize,
    sort,
    status,
    search,
  }: {
    page: number;
    pageSize: number;
    sort?: CandidatesSort;
    status?: CandidateStatus;
    search?: string;
  },
) => {
  const searchTerms = getSearchTerms(search);
  const { rows, total } = await withCandidatesRepo(orgId, (repo) =>
    repo.getPaginated({
      limit: pageSize,
      offset: (page - 1) * pageSize,
      sort,
      status,
      searchTerms,
    }),
  );

  const candidates = rows.map(mapCandidateRowToCandidate);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    rows: await attachProfilesAndSdrs(orgId, candidates, searchTerms),
    total,
    page,
    totalPages,
  } satisfies CandidatesPage;
};

export async function getCandidateById(orgId: string, candidateUrlId: string) {
  const candidateId = decodeCandidateId(candidateUrlId);
  if (!candidateId) return null;

  const candidate = await withCandidatesRepo(orgId, (repo) => repo.getById(candidateId));

  if (!candidate) return null;

  return mapCandidateRowToCandidate(candidate);
}

export const getCandidateSdr = async (
  orgId: string,
  candidateUrlId: string,
): Promise<CandidateSdr> => {
  const candidateId = decodeCandidateId(candidateUrlId)!;
  const [userId, members] = await Promise.all([
    withCandidateSdrsRepo(orgId, (repo) => repo.getUserId(candidateId)),
    withMembershipsRepo(orgId, (repo) => repo.listWithUsers()),
  ]);

  const options = members
    .map(({ userId, name, email }) => ({ userId, label: name || email }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return { userId, options };
};

// only an existing date is protected, so the other fields stay editable without one
export const isAvailabilityInUse = async (orgId: string, candidateId: string) => {
  const candidate = await withCandidatesRepo(orgId, (repo) => repo.getById(candidateId));
  if (!candidate?.availableFrom) return false;

  const profiles = await withProfilesRepo(orgId, (repo) =>
    repo.getByCandidateId(candidateId),
  );

  return profiles.some((profile) => profile.status === ProfileStatus.PUBLISHED);
};
