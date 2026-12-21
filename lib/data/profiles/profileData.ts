import {
  decodeCandidateId,
  mapCandidateRowToCandidate,
} from '@/lib/data/candidates/candidateTransforms';
import { mapEducationRowToEducation } from '@/lib/data/education/educationTransforms';
import { mapExperienceRowToExperience } from '@/lib/data/experiences/experienceTransforms';
import { getYearsOfExperience } from '@/lib/data/experiences/yearsOfExperience';
import { withCandidatesRepo } from '@/lib/repos/candidates';
import { withEducationRepo } from '@/lib/repos/education';
import { withExperiencesRepo } from '@/lib/repos/experiences';
import { withProfilesRepo } from '@/lib/repos/profiles';
import {
  decodeProfileId,
  mapProfileRowToProfile,
  mapProfileRowToProfileCard,
  mapProfileRowToProfileWithCandidate,
} from './profileTransforms';
import { ProfileStatus, type ProfileWithCandidate } from './profileTypes';

export type ProfilesPage = {
  rows: ProfileWithCandidate[];
  nextCursor: string | null;
  total: number;
};

const mapWithYearsOfExperience = async <Row extends { id: string }, Mapped>(
  orgId: string,
  rows: Row[],
  mapRow: (row: Row) => Mapped,
) => {
  const experiences = await withProfilesRepo(orgId, (repo) =>
    repo.getExperienceDates(rows.map((row) => row.id)),
  );

  const experiencesByProfileId = Map.groupBy(
    experiences,
    (experience) => experience.profileId,
  );

  return rows.map((row) => ({
    ...mapRow(row),
    yearsOfExperience: getYearsOfExperience(experiencesByProfileId.get(row.id) ?? []),
  }));
};

export async function getPublishedProfileCards(orgId: string) {
  const rows = await withProfilesRepo(orgId, (repo) => repo.getPublishedCards());

  return mapWithYearsOfExperience(orgId, rows, mapProfileRowToProfileCard);
}

export async function getProfilesPage(
  orgId: string,
  { cursor, limit = 24 }: { cursor?: string | null; limit?: number } = {},
): Promise<ProfilesPage> {
  const { rows, nextCursor, total } = await withProfilesRepo(orgId, async (repo) => {
    const [page, total] = await Promise.all([
      repo.getAllWithCandidate({ limit, cursor }),
      repo.countAll(),
    ]);

    return { ...page, total };
  });

  return {
    rows: await mapWithYearsOfExperience(
      orgId,
      rows,
      mapProfileRowToProfileWithCandidate,
    ),
    nextCursor,
    total,
  };
}

export async function getPublishedProfilesByIds(orgId: string, profileIds: string[]) {
  const rows = await withProfilesRepo(orgId, (repo) =>
    repo.getPublishedWithCandidateByIds(profileIds),
  );

  return mapWithYearsOfExperience(orgId, rows, mapProfileRowToProfileWithCandidate);
}

export async function getSharePageProfiles(
  orgId: string,
  sharePageId: string,
  { withNames }: { withNames: boolean },
) {
  const rows = await withProfilesRepo(orgId, (repo) =>
    repo.getPublishedForSharePage(sharePageId, { withNames }),
  );

  return mapWithYearsOfExperience(orgId, rows, (row) => {
    if ('firstName' in row) {
      const { firstName, lastName, ...profileRow } = row;

      return {
        ...mapProfileRowToProfileWithCandidate(profileRow),
        candidateName: `${firstName} ${lastName}`,
      };
    }

    return mapProfileRowToProfileWithCandidate(row);
  });
}

export async function getCandidateProfiles(orgId: string, candidateUrlId: string) {
  const candidateId = decodeCandidateId(candidateUrlId);
  if (!candidateId) return [];

  const rows = await withProfilesRepo(orgId, (repo) =>
    repo.getByCandidateId(candidateId),
  );

  return mapWithYearsOfExperience(orgId, rows, mapProfileRowToProfile);
}

export async function getFullProfileDetails(
  orgId: string,
  profileUrlId: string,
  { status }: { status?: ProfileStatus } = {},
) {
  const profileId = decodeProfileId(profileUrlId);
  if (!profileId) {
    return { profile: undefined, candidate: undefined, education: [], experiences: [] };
  }

  const profileRow = await withProfilesRepo(orgId, (repo) =>
    repo.getById(profileId, { status }),
  );

  if (!profileRow) {
    return { profile: undefined, candidate: undefined, education: [], experiences: [] };
  }

  const candidateRow = await withCandidatesRepo(orgId, (repo) =>
    repo.getById(profileRow.candidateId),
  );
  const education = (
    await withEducationRepo(profileRow.candidateId, (repo) => repo.getAll())
  ).map(mapEducationRowToEducation);
  const experiences = (
    await withExperiencesRepo(profileRow.id, (repo) => repo.getAll())
  ).map(mapExperienceRowToExperience);

  const profile = profileRow ? mapProfileRowToProfile(profileRow) : undefined;
  const candidate = candidateRow ? mapCandidateRowToCandidate(candidateRow) : undefined;

  return { profile, candidate, education, experiences };
}

export async function getProfileSharePageCount(orgId: string, profileUrlId: string) {
  const profileId = decodeProfileId(profileUrlId);
  if (!profileId) {
    return 0;
  }

  return await withProfilesRepo(orgId, (repo) => repo.countSharePages(profileId));
}

export async function getCandidateSharePageCount(orgId: string, candidateUrlId: string) {
  const candidateId = decodeCandidateId(candidateUrlId);
  if (!candidateId) {
    return 0;
  }

  return await withProfilesRepo(orgId, (repo) =>
    repo.countSharePagesByCandidateId(candidateId),
  );
}

export const getPublishedProfileDetails = (orgId: string, profileUrlId: string) =>
  getFullProfileDetails(orgId, profileUrlId, { status: ProfileStatus.PUBLISHED });
