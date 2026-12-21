import { createCandidateId } from '@/lib/data/candidates/candidateTransforms';
import { ExploreCandidate } from '@/lib/data/candidates/candidateTypes';
import { Candidates, Profiles } from '@/lib/db/schema';
import { decodeUUID, encodeUUID } from '@/lib/utils/base62';
import { createUrlIdDecoder } from '@/lib/utils/createUrlIdDecoder';
import { normalize } from '@/lib/utils/normalize';
import { InferSelectModel } from 'drizzle-orm';
import { ProfileCardData, REF_CODE_LENGTH } from './profileTypes';

export const PROFILE_ID_PREFIX = 'prof_';
export const createProfileId = (id: string) => `${PROFILE_ID_PREFIX}${encodeUUID(id)}`;
export const decodeProfileId = createUrlIdDecoder(PROFILE_ID_PREFIX);
export const createRefCode = (id: string) => id.slice(-REF_CODE_LENGTH).toUpperCase();

// Opaque keyset cursor: ms-precision ISO timestamp + '_' + encoded uuid.
// Neither side contains '_' so the split is unambiguous.
export const encodeProfileCursor = (createdAt: Date, id: string) =>
  `${createdAt.toISOString()}_${encodeUUID(id)}`;

export const decodeProfileCursor = (cursor: string) => {
  const separatorIndex = cursor.indexOf('_');
  if (separatorIndex === -1) return null;

  const createdAt = new Date(cursor.slice(0, separatorIndex));
  const id = decodeUUID(cursor.slice(separatorIndex + 1));

  if (Number.isNaN(createdAt.getTime()) || !id) return null;

  return { createdAt, id };
};

// --- Main mapper ---
export function mapProfileRowToProfileWithCandidate(
  row: InferSelectModel<typeof Profiles> & {
    candidate: Pick<InferSelectModel<typeof Candidates>, keyof ExploreCandidate>;
  },
) {
  const {
    id,
    candidateId,
    candidate: { ...candidateFields },
    ...profileFields
  } = row;
  return {
    id: createProfileId(id),
    candidateId: createCandidateId(candidateId),
    refCode: createRefCode(id),
    ...normalize(profileFields),
    candidate: {
      ...normalize(candidateFields),
      id: createCandidateId(candidateId),
    },
  };
}

export function mapProfileRowToProfileCard(
  row: Pick<
    InferSelectModel<typeof Profiles>,
    'id' | 'title' | 'skills' | 'billRateMin' | 'billRateMax'
  > & {
    candidate: Pick<
      InferSelectModel<typeof Candidates>,
      keyof ProfileCardData['candidate']
    >;
  },
): Omit<ProfileCardData, 'yearsOfExperience'> {
  // Explore sends this to the browser, so fields are listed rather than spread
  return {
    id: createProfileId(row.id),
    ...normalize({
      title: row.title,
      skills: row.skills,
      billRateMin: row.billRateMin,
      billRateMax: row.billRateMax,
    }),
    candidate: normalize({
      city: row.candidate.city,
      state: row.candidate.state,
      country: row.candidate.country,
      availableFrom: row.candidate.availableFrom,
    }),
  };
}

export const mapProfileRowToProfile = (row: InferSelectModel<typeof Profiles>) => {
  const { id, candidateId, ...profileFields } = row;

  return {
    id: createProfileId(id),
    candidateId: createCandidateId(candidateId),
    refCode: createRefCode(id),
    ...normalize(profileFields),
  };
};
