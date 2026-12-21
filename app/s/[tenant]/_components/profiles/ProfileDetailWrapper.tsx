import { getPublishedProfileDetails } from '@/lib/data/profiles/profileData';
import { ProfileDetailClient } from './ProfileDetailClient';

// Props to a client component are serialized into the page, so only the candidate's
// location, relocation and availability are passed (plus the name on a share page that
// shows names), not the full record.
export const ProfileDetailWrapper = async ({
  orgId,
  profileId,
  candidateName,
}: {
  orgId: string;
  profileId: string;
  candidateName?: string;
}) => {
  const { profile, candidate, education, experiences } = await getPublishedProfileDetails(
    orgId,
    profileId,
  );

  return (
    <ProfileDetailClient
      profile={
        profile && {
          id: profile.id,
          refCode: profile.refCode,
          title: profile.title,
          bio: profile.bio,
          skills: profile.skills,
          billRateMin: profile.billRateMin,
          billRateMax: profile.billRateMax,
        }
      }
      candidate={
        candidate && {
          city: candidate.city,
          state: candidate.state,
          country: candidate.country,
          availableFrom: candidate.availableFrom,
          openToRelocation: candidate.openToRelocation,
        }
      }
      candidateName={candidateName}
      education={education.map(({ id, school, degree, fieldOfStudy }) => ({
        id,
        school,
        degree,
        fieldOfStudy,
      }))}
      experiences={experiences.map((experience) => ({
        id: experience.id,
        title: experience.title,
        company: experience.company,
        startDate: experience.startDate,
        endDate: experience.endDate,
        isCurrent: experience.isCurrent,
        description: experience.description,
        locationText: experience.locationText,
        locationType: experience.locationType,
      }))}
    />
  );
};
