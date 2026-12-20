import { NotFoundState } from '@/app/s/[tenant]/_components/NotFoundState';
import { PageContainer } from '@/app/s/[tenant]/_components/PageContainer';
import { ProfileActionsMenu } from '@/app/s/[tenant]/_components/profiles/ProfileActionsMenu';
import { ProfileDetailContent } from '@/app/s/[tenant]/_components/profiles/ProfileDetailContent';
import { ProfileHeader } from '@/app/s/[tenant]/_components/profiles/ProfileHeader';
import { ProfileStatusButton } from '@/app/s/[tenant]/_components/profiles/ProfileStatusButton';
import { ShareProfileButton } from '@/app/s/[tenant]/_components/profiles/ShareProfileButton';
import { Button } from '@/components/ui/button';
import { getAppContext } from '@/lib/auth/getAppContext';
import { CandidateStatus } from '@/lib/data/candidates/candidateTypes';
import {
  getFullProfileDetails,
  getProfileSharePageCount,
} from '@/lib/data/profiles/profileData';
import { ProfileStatus } from '@/lib/data/profiles/profileTypes';
import { getMissingPublishRequirements } from '@/lib/data/profiles/publishRules';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import { tenantPath } from '@/lib/tenancy/paths';

const ProfileDetailPage = async (props: {
  params: Promise<{ tenant: string; id: string; profileId: string }>;
}) => {
  const { tenant, id, profileId } = await props.params;
  const { orgId } = await getAppContext();
  const [{ profile, candidate, education, experiences }, sharePageCount] =
    await Promise.all([
      getFullProfileDetails(orgId, profileId),
      getProfileSharePageCount(orgId, profileId),
    ]);

  if (!profile || profile.candidateId !== id) {
    return (
      <PageContainer>
        <NotFoundState
          primaryText='Couldn&lsquo;t find what you were looking for'
          secondaryText='This profile doesn&lsquo;t exist or may have been deleted.'
          backHref={tenantPath(tenant, `/candidates/${id}`)}
          backLabel='Go back to candidate'
        />
      </PageContainer>
    );
  }

  const { firstName, lastName } = candidate || {};
  const isArchived = profile.status === ProfileStatus.ARCHIVED;
  const missingRequirements = getMissingPublishRequirements({
    profile,
    candidate,
    experiences,
  });
  // client components get only what they show, not the whole candidate record
  const headerCandidate = candidate && {
    firstName,
    city: candidate.city,
    state: candidate.state,
    country: candidate.country,
    openToRelocation: candidate.openToRelocation,
    availableFrom: candidate.availableFrom,
  };

  return (
    <PageContainer>
      <Link
        href={tenantPath(tenant, `/candidates/${id}`)}
        className='mb-2 inline-flex items-center gap-1 transition-opacity duration-200 hover:opacity-50'
      >
        <ArrowLeftIcon className='size-4 stroke-2' />
        <span className='font-medium'>
          Back to {firstName} {lastName}
        </span>
      </Link>

      <article className='max-w-3xl'>
        <ProfileHeader
          profile={profile}
          candidate={headerCandidate}
          editable={!isArchived}
          actions={
            profile.status === ProfileStatus.PUBLISHED && (
              <Button asChild variant='outline' size='sm' className='shadow-none'>
                <Link href={`${tenantPath(tenant)}?profileId=${profile.id}`}>
                  View public page
                </Link>
              </Button>
            )
          }
          endActions={
            <>
              <ProfileActionsMenu
                profile={profile}
                sharePageCount={sharePageCount}
                canDuplicate={candidate?.status === CandidateStatus.ACTIVE}
              />
              <ProfileStatusButton
                profile={profile}
                candidate={headerCandidate}
                missingRequirements={missingRequirements}
              />
              {profile.status === ProfileStatus.PUBLISHED && (
                <ShareProfileButton profileId={profile.id} title={profile.title} />
              )}
            </>
          }
        />

        {isArchived && (
          <p className='mt-4 text-sm text-gray-500'>Restore to draft to make changes.</p>
        )}

        <ProfileDetailContent
          profile={profile}
          education={education}
          experiences={experiences}
          editable={!isArchived}
        />
      </article>
    </PageContainer>
  );
};

export default ProfileDetailPage;
