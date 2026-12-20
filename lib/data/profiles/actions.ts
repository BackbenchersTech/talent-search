'use server';

import { getAppContext } from '@/lib/auth/getAppContext';
import { isEmailTaken, withCandidatesRepo } from '@/lib/repos/candidates';
import { withEducationRepo } from '@/lib/repos/education';
import { withExperiencesRepo } from '@/lib/repos/experiences';
import { withProfilesRepo } from '@/lib/repos/profiles';
import { isAvailabilityInUse } from '@/lib/data/candidates/candidateData';
import {
  AVAILABILITY_IN_USE_ERROR,
  LocationAndAvailabilitySchema,
  revalidateLocationAndAvailabilityPages,
  toLocationAndAvailabilityValues,
} from '@/lib/data/candidates/locationAndAvailability';
import {
  MAX_BIO_LENGTH,
  MAX_TITLE_LENGTH,
  ProfileStatus,
} from '@/lib/data/profiles/profileTypes';
import { createCandidateId } from '@/lib/data/candidates/candidateTransforms';
import {
  CandidateStatus,
  CandidateUpdate,
  EmailHolder,
} from '@/lib/data/candidates/candidateTypes';
import {
  EducationFieldErrors,
  EducationInput,
  EducationSchema,
} from '@/lib/data/education/educationRules';
import {
  ExperienceFieldErrors,
  ExperienceInput,
  ExperienceSchema,
  reconcileEndDate,
  validateExperienceDates,
} from '@/lib/data/experiences/experienceRules';
import {
  getFullProfileDetails,
  getProfilesPage,
  getPublishedProfilesByIds,
  ProfilesPage,
} from './profileData';
import { getMissingPublishRequirements } from './publishRules';
import { EXPLORE_PAGE_SIZE, ProfileWithCandidate } from './profileTypes';
import { MAX_REQUEST_PROFILES } from '@/lib/data/requests/requestTypes';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { getOrgIdBySlug } from '@/lib/auth/getOrgIdBySlug';
import { TENANT_HEADER } from '@/lib/tenancy/config';
import { z } from 'zod';
import { decodeCandidateId } from '@/lib/data/candidates/candidateTransforms';
import { createProfileId, decodeProfileId } from './profileTransforms';
import {
  MAX_RESUME_BYTES,
  RESUME_TOO_LARGE_ERROR,
  RESUME_UNSUPPORTED_TYPE_ERROR,
} from './resumeFile';
import { detectResumeFormat } from '@/lib/resumes/detectResumeFormat';
import { extractResumeProfile } from '@/lib/resumes/extractResumeProfile';
import {
  MAX_NAME_LENGTH,
  MAX_PLACE_LENGTH,
  MAX_RESUME_EXPERIENCES,
  MAX_RESUME_SKILLS,
  MAX_SKILL_LENGTH,
  ScrubbedResumeProfile,
  scrubResumeProfile,
} from '@/lib/resumes/scrubResumeProfile';
import { tenantPath, tenantRoute, tenantRoutePattern } from '@/lib/tenancy/paths';

const TITLE_TOO_LONG_ERROR = `Title must be ${MAX_TITLE_LENGTH} characters or fewer.`;

const FormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { error: 'Please enter a title.' })
    .max(MAX_TITLE_LENGTH, { error: TITLE_TOO_LONG_ERROR }),
});

const COPY_SOURCE_NOT_FOUND = 'The profile to copy was not found.';

const ADD_INACTIVE_CANDIDATE_ERROR = 'Activate the candidate before adding a profile.';

const getActiveCandidate = async (orgId: string, candidateId: string) => {
  const candidate = await withCandidatesRepo(orgId, (repo) => repo.getById(candidateId));
  if (!candidate) {
    return { error: 'Candidate not found.' } as const;
  }

  if (candidate.status !== CandidateStatus.ACTIVE) {
    return { error: ADD_INACTIVE_CANDIDATE_ERROR } as const;
  }

  return { candidate } as const;
};

export type State = {
  errors?: {
    title?: { errors?: string[] };
  };
  message?: string | null;
  fields?: {
    title?: string;
  };
  success?: boolean;
};

// The public page grid's "load more": returns the rows immediately after `cursor`,
// with profile/candidate ids already in their public URL form (prof_/cand_) —
// the same identifiers shareable links already carry.
export async function loadMoreProfiles(
  cursor: string | null,
  limit = EXPLORE_PAGE_SIZE,
): Promise<ProfilesPage> {
  const tenant = (await headers()).get(TENANT_HEADER);
  const orgId = tenant ? await getOrgIdBySlug(tenant) : null;

  if (!orgId) {
    notFound();
  }

  return getProfilesPage(orgId, { cursor, limit });
}

// Public: the cards for a visitor's shortlist, which lives in their browser. Ids that
// aren't valid, aren't published any more or belong to another agency are left out.
export async function loadShortlistProfiles(
  profileUrlIds: string[],
): Promise<ProfileWithCandidate[]> {
  const tenant = (await headers()).get(TENANT_HEADER);
  const orgId = tenant ? await getOrgIdBySlug(tenant) : null;

  if (!orgId) {
    notFound();
  }

  const profileIds = [
    ...new Set(
      profileUrlIds
        .slice(0, MAX_REQUEST_PROFILES)
        .map(decodeProfileId)
        .filter((id): id is string => !!id),
    ),
  ];
  const rows = await getPublishedProfilesByIds(orgId, profileIds);

  // in the order the visitor shortlisted them
  return profileIds.flatMap(
    (id) => rows.find((row) => row.id === createProfileId(id)) ?? [],
  );
}

export async function createProfile(
  candidateUrlId: string,
  tenant: string,
  prevState: State,
  formData: FormData,
) {
  const candidateId = decodeCandidateId(candidateUrlId);
  if (!candidateId) {
    return { message: 'Candidate not found.', success: false };
  }

  const rawFormData = {
    title: formData.get('title'),
  };

  const validatedFields = FormSchema.safeParse(rawFormData);
  if (!validatedFields.success) {
    return {
      errors: z.treeifyError(validatedFields.error).properties || {},
      message: 'Please correct the errors in the form.',
      fields: {
        title: rawFormData.title?.toString() ?? '',
      },
      success: false,
    };
  }

  const { title } = validatedFields.data;

  const copyFromUrlId = formData.get('copyFromProfileId')?.toString();
  const copyFromId = copyFromUrlId ? decodeProfileId(copyFromUrlId) : undefined;
  if (copyFromUrlId && !copyFromId) {
    return { message: COPY_SOURCE_NOT_FOUND, success: false };
  }

  let createdProfileId: string | undefined;

  try {
    const { orgId } = await getAppContext();

    const active = await getActiveCandidate(orgId, candidateId);
    if ('error' in active) {
      return { message: active.error, success: false };
    }

    if (copyFromId) {
      const copy = await withProfilesRepo(orgId, (repo) =>
        repo.copy(copyFromId, { candidateId, title }),
      );
      if (!copy) {
        return { message: COPY_SOURCE_NOT_FOUND, success: false };
      }

      createdProfileId = createProfileId(copy.id);
    } else {
      const profile = await withProfilesRepo(orgId, (repo) =>
        repo.create({ candidateId, title }),
      );

      createdProfileId = createProfileId(profile.id);
    }
  } catch {
    return {
      message: 'Database error: Failed to create profile.',
      success: false,
    };
  }

  revalidatePath(tenantRoute(tenant, `/candidates/${candidateUrlId}`));

  // redirect() throws NEXT_REDIRECT, so it must live outside the try/catch.
  redirect(
    tenantPath(tenant, `/candidates/${candidateUrlId}/profiles/${createdProfileId}`),
  );
}

// Invalidate every route this profile can render on — detail page and the
// public-page slide-over — without needing the concrete URL segments.
const revalidateProfileRoutes = (profileUrlId: string) => {
  revalidatePath(tenantRoutePattern(`/candidates/[id]/profiles/${profileUrlId}`), 'page');
  revalidatePath(tenantRoutePattern(), 'page');
};

const getProfileForUpdate = async (profileUrlId: string) => {
  const { orgId } = await getAppContext();

  const profileId = decodeProfileId(profileUrlId);
  if (!profileId) {
    return { error: 'Profile not found.' } as const;
  }

  const profile = await withProfilesRepo(orgId, (repo) => repo.getById(profileId));
  if (!profile) {
    return { error: 'Profile not found.' } as const;
  }

  return { orgId, profileId, profile } as const;
};

const ARCHIVED_PROFILE_ERROR =
  'This profile is archived. Restore it to draft to make changes.';

// only content edits use this: setProfileStatus and deleteProfile call
// getProfileForUpdate, so they still work on archived profiles
const getEditableProfile = async (profileUrlId: string) => {
  const existing = await getProfileForUpdate(profileUrlId);
  if ('error' in existing) {
    return existing;
  }

  if (existing.profile.status === ProfileStatus.ARCHIVED) {
    revalidateProfileRoutes(profileUrlId);
    return { error: ARCHIVED_PROFILE_ERROR } as const;
  }

  return existing;
};

export async function duplicateProfile(
  profileUrlId: string,
): Promise<{ profileId?: string; error?: string }> {
  let candidateUrlId: string;
  let duplicateProfileId: string;

  try {
    const existing = await getProfileForUpdate(profileUrlId);
    if ('error' in existing) {
      return existing;
    }

    const { candidateId, title } = existing.profile;

    const active = await getActiveCandidate(existing.orgId, candidateId);
    if ('error' in active) {
      return active;
    }

    const duplicate = await withProfilesRepo(existing.orgId, (repo) =>
      repo.copy(existing.profileId, { candidateId, title: `${title} (copy)` }),
    );
    if (!duplicate) {
      return { error: 'Profile not found.' };
    }

    candidateUrlId = createCandidateId(candidateId);
    duplicateProfileId = createProfileId(duplicate.id);
  } catch {
    return { error: 'Database error: Failed to duplicate profile.' };
  }

  revalidatePath(tenantRoutePattern(`/candidates/${candidateUrlId}`), 'page');

  return { profileId: duplicateProfileId };
}

const PLACEHOLDER_PROFILE_TITLE = 'Untitled profile';

const RESUME_UNREADABLE_ERROR =
  'The resume could not be read. Try again, or create the profile manually.';

const ResumePlaceSchema = z.string().min(1).max(MAX_PLACE_LENGTH).optional();

const ResumeNamePartSchema = z.string().min(1).max(MAX_NAME_LENGTH);

const AcceptedUpdatesSchema = z.array(z.string());

// The draft goes to the browser and comes back, so it is checked again before it is written.
const ResumeDraftSchema = z.object({
  name: z
    .object({
      firstName: ResumeNamePartSchema,
      lastName: ResumeNamePartSchema,
      nickname: ResumeNamePartSchema.optional(),
    })
    .optional(),
  email: z.email().optional(),
  title: z.string().max(MAX_TITLE_LENGTH),
  summary: z.string().max(MAX_BIO_LENGTH),
  skills: z.array(z.string().min(1).max(MAX_SKILL_LENGTH)).max(MAX_RESUME_SKILLS),
  experiences: z
    .array(
      ExperienceSchema.transform(reconcileEndDate).refine(
        (experience) => !Object.keys(validateExperienceDates(experience)).length,
      ),
    )
    .max(MAX_RESUME_EXPERIENCES),
  education: z.array(EducationSchema),
  location: z.object({
    city: ResumePlaceSchema,
    state: ResumePlaceSchema,
    country: ResumePlaceSchema,
  }),
});

export async function readResume(
  candidateUrlId: string,
  formData: FormData,
): Promise<{
  draft?: ScrubbedResumeProfile;
  updates?: CandidateUpdate[];
  emailHolder?: EmailHolder;
  /** The candidate's name, set when neither the name nor the email on the resume matches. */
  unmatchedName?: string;
  error?: string;
}> {
  const candidateId = decodeCandidateId(candidateUrlId);
  if (!candidateId) {
    return { error: 'Candidate not found.' };
  }

  const file = formData.get('resume');
  if (!(file instanceof File)) {
    return { error: 'Choose a resume to upload.' };
  }

  if (file.size > MAX_RESUME_BYTES) {
    return { error: RESUME_TOO_LARGE_ERROR };
  }

  const format = await detectResumeFormat(file);
  if (!format) {
    return { error: RESUME_UNSUPPORTED_TYPE_ERROR };
  }

  try {
    const { orgId } = await getAppContext();

    const active = await getActiveCandidate(orgId, candidateId);
    if ('error' in active) {
      return active;
    }

    const extracted = await extractResumeProfile(
      Buffer.from(await file.arrayBuffer()),
      format,
    );
    if (!extracted) {
      return { error: RESUME_UNREADABLE_ERROR };
    }

    const { candidate } = active;
    const draft = scrubResumeProfile(extracted, candidate);
    const found = await withProfilesRepo(orgId, (repo) =>
      repo.findCandidateUpdates(candidate, draft),
    );

    const { email } = draft;
    const isSameEmail = email?.toLowerCase() === candidate.email.toLowerCase();
    const holder =
      email && !isSameEmail
        ? await withCandidatesRepo(orgId, (repo) => repo.getByEmail(email))
        : undefined;
    const isNewName = found.some((update) => update.field === 'name');

    return {
      draft,
      // an address another candidate has can't be saved, so it is reported, not offered
      updates: holder ? found.filter((update) => update.field !== 'email') : found,
      emailHolder:
        email && holder
          ? { email, name: `${holder.firstName} ${holder.lastName}` }
          : undefined,
      unmatchedName:
        isNewName && !isSameEmail
          ? `${candidate.firstName} ${candidate.lastName}`
          : undefined,
    };
  } catch {
    return { error: RESUME_UNREADABLE_ERROR };
  }
}

export async function createProfileFromResume(
  candidateUrlId: string,
  draft: ScrubbedResumeProfile,
  acceptedUpdates: string[],
): Promise<{ profileId?: string; error?: string }> {
  const candidateId = decodeCandidateId(candidateUrlId);
  if (!candidateId) {
    return { error: 'Candidate not found.' };
  }

  const parsed = ResumeDraftSchema.safeParse(draft);
  const accepted = AcceptedUpdatesSchema.safeParse(acceptedUpdates);
  if (!parsed.success || !accepted.success) {
    console.error('Resume draft failed validation:', parsed.error ?? accepted.error);
    return { error: RESUME_UNREADABLE_ERROR };
  }

  let createdProfileId: string;

  try {
    const { orgId } = await getAppContext();

    const active = await getActiveCandidate(orgId, candidateId);
    if ('error' in active) {
      return active;
    }

    const { name, email, title, summary, skills, experiences, education, location } =
      parsed.data;

    const profile = await withProfilesRepo(orgId, (repo) =>
      repo.create({
        candidateId,
        title: title || PLACEHOLDER_PROFILE_TITLE,
        bio: summary || undefined,
        skills,
        experiences: experiences.map((experience) => ({
          ...experience,
          source: 'RESUME',
        })),
        candidateUpdates: {
          name,
          email,
          education,
          location,
          accepted: accepted.data,
        },
      }),
    );

    createdProfileId = createProfileId(profile.id);
  } catch (error) {
    if (isEmailTaken(error)) {
      return {
        error: 'Another candidate now has that email address. Untick it and try again.',
      };
    }

    return { error: 'Database error: Failed to create profile.' };
  }

  revalidateLocationAndAvailabilityPages();

  return { profileId: createdProfileId };
}

const BioSchema = z.string().max(MAX_BIO_LENGTH, {
  error: `Summary must be ${MAX_BIO_LENGTH} characters or fewer.`,
});

export type UpdateSummaryResult = {
  bio?: string;
  error?: string;
};

export async function updateProfileSummary(
  profileUrlId: string,
  bio: string,
): Promise<UpdateSummaryResult> {
  const validatedFields = BioSchema.safeParse(bio.trim());

  if (!validatedFields.success) {
    return { error: validatedFields.error.issues[0]?.message };
  }

  try {
    const existing = await getEditableProfile(profileUrlId);
    if ('error' in existing) {
      return existing;
    }

    await withProfilesRepo(existing.orgId, (repo) =>
      repo.update(existing.profileId, { bio: validatedFields.data }),
    );
  } catch {
    return { error: 'Database error: Failed to update summary.' };
  }

  revalidateProfileRoutes(profileUrlId);

  return { bio: validatedFields.data };
}

export type UpdateSkillsResult = {
  skills?: string[];
  error?: string;
};

const parseSkillsInput = (input: string) =>
  input
    .split(',')
    .map((skill) => skill.trim())
    .filter(Boolean);

export async function addProfileSkills(
  profileUrlId: string,
  input: string,
): Promise<UpdateSkillsResult> {
  const parsed = [...new Set(parseSkillsInput(input))];

  if (!parsed.length) {
    return { error: 'Enter at least one skill.' };
  }

  try {
    const existing = await getEditableProfile(profileUrlId);
    if ('error' in existing) {
      return existing;
    }

    const existingSkills = existing.profile.skills ?? [];
    const skills = [...new Set([...existingSkills, ...parsed])];

    await withProfilesRepo(existing.orgId, (repo) =>
      repo.update(existing.profileId, { skills }),
    );

    revalidateProfileRoutes(profileUrlId);

    return { skills };
  } catch {
    return { error: 'Database error: Failed to add skills.' };
  }
}

export async function removeProfileSkill(
  profileUrlId: string,
  skill: string,
): Promise<UpdateSkillsResult> {
  try {
    const existing = await getEditableProfile(profileUrlId);
    if ('error' in existing) {
      return existing;
    }

    const existingSkills = existing.profile.skills ?? [];
    const skills = existingSkills.filter((s) => s !== skill);

    await withProfilesRepo(existing.orgId, (repo) =>
      repo.update(existing.profileId, { skills }),
    );

    revalidateProfileRoutes(profileUrlId);

    return { skills };
  } catch {
    return { error: 'Database error: Failed to remove skill.' };
  }
}

const ProfileDetailsSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, { error: 'Please enter a title.' })
      .max(MAX_TITLE_LENGTH, { error: TITLE_TOO_LONG_ERROR }),
    // null means "cleared" (set the column to null); absent means "don't touch".
    billRateMin: z
      .number()
      .int('Rate must be a whole number.')
      .positive('Rate must be greater than 0.')
      .nullish(),
    billRateMax: z
      .number()
      .int('Rate must be a whole number.')
      .positive('Rate must be greater than 0.')
      .nullish(),
    ...LocationAndAvailabilitySchema.shape,
  })
  .refine((details) => details.billRateMax == null || details.billRateMin != null, {
    error: 'Add a min rate. For a flat rate, fill in only the min.',
    path: ['billRateMax'],
  })
  .refine(
    (details) =>
      details.billRateMin == null ||
      details.billRateMax == null ||
      details.billRateMax > details.billRateMin,
    {
      error: 'Max rate must be greater than min rate.',
      path: ['billRateMax'],
    },
  );

export type ProfileDetailsInput = z.input<typeof ProfileDetailsSchema>;
export type ProfileDetailsFieldErrors = Partial<
  Record<keyof ProfileDetailsInput, string>
>;
export type UpdateProfileDetailsResult = {
  errors?: ProfileDetailsFieldErrors;
  error?: string;
};

const BILL_RATE_IN_USE_ERROR =
  'A published profile needs a bill rate. Unpublish it before clearing the rate.';

export async function updateProfileDetails(
  profileUrlId: string,
  input: ProfileDetailsInput,
): Promise<UpdateProfileDetailsResult> {
  const validatedFields = ProfileDetailsSchema.safeParse(input);

  if (!validatedFields.success) {
    const fieldErrors: ProfileDetailsFieldErrors = {};

    for (const issue of validatedFields.error.issues) {
      const field = issue.path[0] as keyof ProfileDetailsInput | undefined;

      if (field && !fieldErrors[field]) {
        fieldErrors[field] = issue.message;
      }
    }

    return { errors: fieldErrors };
  }

  try {
    const existing = await getEditableProfile(profileUrlId);
    if ('error' in existing) {
      return existing;
    }

    const { title, billRateMin, billRateMax, ...locationAndAvailability } =
      validatedFields.data;
    const { candidateId } = existing.profile;

    if (
      existing.profile.status === ProfileStatus.PUBLISHED &&
      existing.profile.billRateMin != null &&
      billRateMin == null
    ) {
      revalidateProfileRoutes(profileUrlId);
      return { errors: { billRateMin: BILL_RATE_IN_USE_ERROR } };
    }

    if (
      !locationAndAvailability.availableFrom &&
      (await isAvailabilityInUse(existing.orgId, candidateId))
    ) {
      return { errors: { availableFrom: AVAILABILITY_IN_USE_ERROR } };
    }

    // `undefined` keys are dropped by the repo's Partial update; expand them to
    // explicit nulls so a field the dialog always sends is cleared, not kept.
    await withProfilesRepo(existing.orgId, (repo) =>
      repo.update(existing.profileId, {
        title,
        billRateMin: billRateMin ?? null,
        billRateMax: billRateMax ?? null,
      }),
    );

    const updatedCandidate = await withCandidatesRepo(existing.orgId, (repo) =>
      repo.update(candidateId, toLocationAndAvailabilityValues(locationAndAvailability)),
    );
    if (!updatedCandidate) {
      return { error: 'Candidate not found.' };
    }
  } catch {
    return { error: 'Database error: Failed to update profile details.' };
  }

  revalidateLocationAndAvailabilityPages();

  return {};
}

const RESTORE_INACTIVE_CANDIDATE_ERROR =
  'Activate the candidate before restoring this profile.';

export type ProfileStatusResult = {
  error?: string;
  removedFromSharePages?: number;
};

export async function setProfileStatus(
  profileUrlId: string,
  status: ProfileStatus,
): Promise<ProfileStatusResult> {
  let removedFromSharePages = 0;

  try {
    const existing = await getProfileForUpdate(profileUrlId);
    if ('error' in existing) {
      return existing;
    }

    if (
      status === ProfileStatus.DRAFT &&
      existing.profile.status === ProfileStatus.ARCHIVED
    ) {
      const active = await getActiveCandidate(
        existing.orgId,
        existing.profile.candidateId,
      );
      if ('error' in active) {
        revalidateProfileRoutes(profileUrlId);
        return { error: RESTORE_INACTIVE_CANDIDATE_ERROR };
      }
    }

    if (status === ProfileStatus.PUBLISHED) {
      if (existing.profile.status !== ProfileStatus.DRAFT) {
        revalidateProfileRoutes(profileUrlId);
        return { error: 'Only draft profiles can be published.' };
      }

      const { profile, candidate, experiences } = await getFullProfileDetails(
        existing.orgId,
        profileUrlId,
      );
      if (
        !profile ||
        getMissingPublishRequirements({ profile, candidate, experiences }).length
      ) {
        revalidateProfileRoutes(profileUrlId);
        return { error: 'This profile is missing details it needs to be published.' };
      }
    }

    removedFromSharePages = await withProfilesRepo(existing.orgId, async (repo) => {
      const isLeavingPublished =
        existing.profile.status === ProfileStatus.PUBLISHED &&
        status !== ProfileStatus.PUBLISHED;
      const sharePageCount = isLeavingPublished
        ? await repo.countSharePages(existing.profileId)
        : 0;

      await repo.update(existing.profileId, { status });

      return sharePageCount;
    });
  } catch {
    return { error: 'Database error: Failed to update profile status.' };
  }

  revalidateProfileRoutes(profileUrlId);

  return { removedFromSharePages };
}

export async function deleteProfile(profileUrlId: string): Promise<ProfileStatusResult> {
  let candidateUrlId: string | undefined;
  let removedFromSharePages = 0;

  try {
    const existing = await getProfileForUpdate(profileUrlId);
    if ('error' in existing) {
      return existing;
    }

    candidateUrlId = createCandidateId(existing.profile.candidateId);

    removedFromSharePages = await withProfilesRepo(existing.orgId, async (repo) => {
      const sharePageCount = await repo.countSharePages(existing.profileId);

      await repo.delete(existing.profileId);

      return sharePageCount;
    });
  } catch {
    return { error: 'Database error: Failed to delete profile.' };
  }

  revalidatePath(tenantRoutePattern(`/candidates/${candidateUrlId}`), 'page');
  revalidatePath(tenantRoutePattern(), 'page');

  return { removedFromSharePages };
}

export type EducationMutationResult = {
  errors?: EducationFieldErrors;
  error?: string;
};

const collectEducationFieldErrors = (
  error: z.ZodError<EducationInput>,
): EducationFieldErrors => {
  const fieldErrors: EducationFieldErrors = {};

  for (const issue of error.issues) {
    const field = issue.path[0] as keyof EducationInput | undefined;

    if (field && !fieldErrors[field]) {
      fieldErrors[field] = issue.message;
    }
  }

  return fieldErrors;
};

export async function addProfileEducation(
  profileUrlId: string,
  input: EducationInput,
): Promise<EducationMutationResult> {
  const validatedFields = EducationSchema.safeParse(input);

  if (!validatedFields.success) {
    return { errors: collectEducationFieldErrors(validatedFields.error) };
  }

  try {
    const existing = await getEditableProfile(profileUrlId);
    if ('error' in existing) {
      return existing;
    }

    const { school, degree, fieldOfStudy } = validatedFields.data;

    await withEducationRepo(existing.profile.candidateId, async (repo) => {
      const education = await repo.getAll();

      await repo.create({
        school,
        degree,
        fieldOfStudy,
        orderIndex: education.length,
      });
    });
  } catch {
    return { error: 'Database error: Failed to add education.' };
  }

  revalidateProfileRoutes(profileUrlId);

  return {};
}

export async function updateProfileEducation(
  profileUrlId: string,
  educationId: string,
  input: EducationInput,
): Promise<EducationMutationResult> {
  const validatedFields = EducationSchema.safeParse(input);

  if (!validatedFields.success) {
    return { errors: collectEducationFieldErrors(validatedFields.error) };
  }

  try {
    const existing = await getEditableProfile(profileUrlId);
    if ('error' in existing) {
      return existing;
    }

    const { school, degree, fieldOfStudy } = validatedFields.data;

    const updated = await withEducationRepo(existing.profile.candidateId, (repo) =>
      repo.update(educationId, {
        school,
        degree,
        fieldOfStudy,
      }),
    );

    if (!updated) {
      return { error: 'Education not found.' };
    }
  } catch {
    return { error: 'Database error: Failed to update education.' };
  }

  revalidateProfileRoutes(profileUrlId);

  return {};
}

export async function removeProfileEducation(
  profileUrlId: string,
  educationId: string,
): Promise<EducationMutationResult> {
  try {
    const existing = await getEditableProfile(profileUrlId);
    if ('error' in existing) {
      return existing;
    }

    const removed = await withEducationRepo(existing.profile.candidateId, (repo) =>
      repo.remove(educationId),
    );

    if (!removed) {
      return { error: 'Education not found.' };
    }
  } catch {
    return { error: 'Database error: Failed to remove education.' };
  }

  revalidateProfileRoutes(profileUrlId);

  return {};
}

// Array position becomes the new orderIndex, so the payload stays minimal
// (IDs only) and can't express duplicate or missing indices.
export async function reorderProfileEducation(
  profileUrlId: string,
  educationIds: string[],
): Promise<EducationMutationResult> {
  const existing = await getEditableProfile(profileUrlId);
  if ('error' in existing) {
    return existing;
  }

  const currentIds = await withEducationRepo(existing.profile.candidateId, (repo) =>
    repo.getAll().then((rows) => rows.map((education) => education.id)),
  );
  const isSameSet =
    educationIds.length === currentIds.length &&
    currentIds.every((id) => educationIds.includes(id));

  if (!isSameSet) {
    return {
      error:
        'This education list has changed since it was loaded. Refresh the page and try again.',
    };
  }

  try {
    await withEducationRepo(existing.profile.candidateId, (repo) =>
      repo.reorder(educationIds),
    );
  } catch {
    return { error: 'Database error: Failed to reorder education.' };
  }

  revalidateProfileRoutes(profileUrlId);

  return {};
}

export type ExperienceMutationResult = {
  errors?: ExperienceFieldErrors;
  error?: string;
};

const collectExperienceFieldErrors = (
  error: z.ZodError<ExperienceInput>,
): ExperienceFieldErrors => {
  const fieldErrors: ExperienceFieldErrors = {};

  for (const issue of error.issues) {
    const field = issue.path[0] as keyof ExperienceInput | undefined;

    if (field && !fieldErrors[field]) {
      fieldErrors[field] = issue.message;
    }
  }

  return fieldErrors;
};

// The form always submits the full record, so absent optional fields mean
// "cleared" — write null rather than leaving the column untouched (drizzle
// skips undefined keys in .set()).
const nullClearedFields = (input: ExperienceInput) => ({
  ...input,
  description: input.description ?? null,
  locationText: input.locationText ?? null,
  locationType: input.locationType ?? null,
});

export async function addProfileExperience(
  profileUrlId: string,
  input: ExperienceInput,
): Promise<ExperienceMutationResult> {
  const validatedFields = ExperienceSchema.safeParse(input);

  if (!validatedFields.success) {
    return { errors: collectExperienceFieldErrors(validatedFields.error) };
  }

  const dateErrors = validateExperienceDates(validatedFields.data);
  if (Object.keys(dateErrors).length) {
    return { errors: dateErrors };
  }

  try {
    const existing = await getEditableProfile(profileUrlId);
    if ('error' in existing) {
      return existing;
    }

    const { endDate, ...values } = reconcileEndDate(validatedFields.data);

    await withExperiencesRepo(existing.profileId, (repo) =>
      repo.create({
        ...values,
        endDate,
        // Manually created experiences come from the SDR flow; RESUME is
        // set by createProfileFromResume.
        source: 'SDR',
      }),
    );
  } catch {
    return { error: 'Database error: Failed to add experience.' };
  }

  revalidateProfileRoutes(profileUrlId);

  return {};
}

export async function updateProfileExperience(
  profileUrlId: string,
  experienceId: string,
  input: ExperienceInput,
): Promise<ExperienceMutationResult> {
  const validatedFields = ExperienceSchema.safeParse(input);

  if (!validatedFields.success) {
    return { errors: collectExperienceFieldErrors(validatedFields.error) };
  }

  const dateErrors = validateExperienceDates(validatedFields.data);
  if (Object.keys(dateErrors).length) {
    return { errors: dateErrors };
  }

  try {
    const existing = await getEditableProfile(profileUrlId);
    if ('error' in existing) {
      return existing;
    }

    const { endDate, ...values } = nullClearedFields(
      reconcileEndDate(validatedFields.data),
    );

    const updated = await withExperiencesRepo(existing.profileId, (repo) =>
      repo.update(experienceId, {
        ...values,
        endDate: endDate ?? null,
      }),
    );

    if (!updated) {
      return { error: 'Experience not found.' };
    }
  } catch {
    return { error: 'Database error: Failed to update experience.' };
  }

  revalidateProfileRoutes(profileUrlId);

  return {};
}

const LAST_EXPERIENCE_ERROR =
  'A published profile needs at least one experience. Add another or unpublish it first.';

export async function removeProfileExperience(
  profileUrlId: string,
  experienceId: string,
): Promise<ExperienceMutationResult> {
  try {
    const existing = await getEditableProfile(profileUrlId);
    if ('error' in existing) {
      return existing;
    }

    if (existing.profile.status === ProfileStatus.PUBLISHED) {
      const experiences = await withExperiencesRepo(existing.profileId, (repo) =>
        repo.getAll(),
      );

      if (experiences.length <= 1) {
        revalidateProfileRoutes(profileUrlId);
        return { error: LAST_EXPERIENCE_ERROR };
      }
    }

    const removed = await withExperiencesRepo(existing.profileId, (repo) =>
      repo.remove(experienceId),
    );

    if (!removed) {
      return { error: 'Experience not found.' };
    }
  } catch {
    return { error: 'Database error: Failed to remove experience.' };
  }

  revalidateProfileRoutes(profileUrlId);

  return {};
}
