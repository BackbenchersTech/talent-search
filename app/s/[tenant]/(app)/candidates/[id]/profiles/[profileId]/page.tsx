import { NotFoundState } from '@/app/s/[tenant]/_components/NotFoundState';
import { PageContainer } from '@/app/s/[tenant]/_components/PageContainer';
import { ProfileActionsMenu } from '@/app/s/[tenant]/_components/profiles/ProfileActionsMenu';
import { ProfileDetailContent } from '@/app/s/[tenant]/_components/profiles/ProfileDetailContent';
import { ProfileHeader } from '@/app/s/[tenant]/_components/profiles/ProfileHeader';
import { Button } from '@/components/ui/button';
import { getAppContext } from '@/lib/auth/getAppContext';
import { getFullProfileDetails } from '@/lib/data/profiles/profileData';
import { ArrowLeftIcon, EyeIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import { tenantPath } from '@/lib/tenancy/paths';

const ProfileDetailPage = async (props: {
  params: Promise<{ tenant: string; id: string; profileId: string }>;
}) => {
  const { tenant, id, profileId } = await props.params;
  const { orgId } = await getAppContext();
  const { profile, candidate, education, experiences } = await getFullProfileDetails(
    orgId,
    profileId,
  );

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
          candidate={candidate}
          editable
          actions={
            <Button>
              <EyeIcon className='size-4' /> Preview Resume
            </Button>
          }
          endActions={<ProfileActionsMenu profile={profile} />}
        />

        <ProfileDetailContent
          profile={profile}
          education={education}
          experiences={experiences}
          editable
        />
      </article>
    </PageContainer>
  );
};

export default ProfileDetailPage;
