import { CandidateActionsMenu } from '@/app/s/[tenant]/_components/candidates/CandidateActionsMenu';
import { CandidateInfoCard } from '@/app/s/[tenant]/_components/candidates/CandidateInfoCard';
import { CandidateStatusBadge } from '@/app/s/[tenant]/_components/candidates/CandidateStatusBadge';
import { EditCandidateDialog } from '@/app/s/[tenant]/_components/candidates/EditCandidateDialog';
import { LocationAndAvailabilityLine } from '@/app/s/[tenant]/_components/candidates/LocationAndAvailabilityLine';
import { NotFoundState } from '@/app/s/[tenant]/_components/NotFoundState';
import { PageContainer } from '@/app/s/[tenant]/_components/PageContainer';
import { AddProfileCard } from '@/app/s/[tenant]/_components/profiles/AddProfileCard';
import { ProfileCard } from '@/app/s/[tenant]/_components/profiles/ProfileCard';
import { ProfileGrid } from '@/app/s/[tenant]/_components/profiles/ProfileGrid';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getAppContext } from '@/lib/auth/getAppContext';
import { getCandidateById, getCandidateSdr } from '@/lib/data/candidates/candidateData';
import { CandidateStatus } from '@/lib/data/candidates/candidateTypes';
import {
  getCandidateProfiles,
  getCandidateSharePageCount,
} from '@/lib/data/profiles/profileData';
import { ProfileStatus } from '@/lib/data/profiles/profileTypes';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import { tenantPath } from '@/lib/tenancy/paths';

// Server actions on this page, such as the resume upload, run for as long as the page does
export const maxDuration = 60;

const CandidateDetailPage = async (props: {
  params: Promise<{ id: string; tenant: string }>;
}) => {
  const { tenant, id } = await props.params;
  const { orgId } = await getAppContext();
  const candidate = await getCandidateById(orgId, id);
  const [jobProfiles, sharePageCount] = await Promise.all([
    getCandidateProfiles(orgId, id),
    getCandidateSharePageCount(orgId, id),
  ]);

  if (!candidate) {
    return (
      <PageContainer>
        <NotFoundState
          primaryText='Couldn&lsquo;t find what you were looking for'
          secondaryText='This candidate doesn&lsquo;t exist or may have been deleted.'
          backHref={tenantPath(tenant, '/candidates')}
          backLabel='View all candidates'
        />
      </PageContainer>
    );
  }

  const sdr = await getCandidateSdr(orgId, id);

  const profilesWithCandidate = jobProfiles.map((jp) => ({
    ...jp,
    candidate: {
      id: candidate.id,
      city: candidate.city,
      state: candidate.state,
      country: candidate.country,
      availableFrom: candidate.availableFrom,
      openToRelocation: candidate.openToRelocation,
    },
  }));

  const { firstName, lastName, profileImageUrl, status } = candidate;

  return (
    <PageContainer>
      <Link
        href={tenantPath(tenant, '/candidates')}
        className='mb-2 inline-flex items-center gap-1 transition-opacity duration-200 hover:opacity-50'
      >
        <ArrowLeftIcon className='size-4 stroke-2' />
        <span className='font-medium'>View all candidates</span>
      </Link>

      {/* TODO: add linkedin link as icon in header */}
      <div className='flex justify-between'>
        <div className='flex items-center gap-4'>
          <Avatar className='size-13'>
            <AvatarImage src={profileImageUrl || undefined} alt='' />
            <AvatarFallback className='bg-black text-white'>
              {firstName.at(0)}
              {lastName.at(0)}
            </AvatarFallback>
          </Avatar>

          <div className='flex flex-col'>
            <div className='flex items-center gap-2'>
              <h1 className='text-2xl font-medium'>
                {firstName} {lastName}
              </h1>

              <CandidateStatusBadge status={status} />

              <EditCandidateDialog candidate={candidate} />
            </div>

            <LocationAndAvailabilityLine
              candidate={candidate}
              addAvailability={
                <EditCandidateDialog candidate={candidate} trigger='addAvailability' />
              }
            />
          </div>
        </div>

        <div>
          <CandidateActionsMenu
            candidate={candidate}
            profilesToArchive={jobProfiles
              .filter((p) => p.status !== ProfileStatus.ARCHIVED)
              .map((p) => ({ id: p.id, title: p.title }))}
            sharePageCount={sharePageCount}
          />
        </div>
      </div>

      <section>
        <CandidateInfoCard candidate={candidate} sdr={sdr} className='mt-6' />

        <h2 className='mt-6 mb-3 text-lg font-medium'>Job profiles</h2>
        <ProfileGrid>
          {profilesWithCandidate.map((p) => (
            <ProfileCard
              key={p.id}
              profileWithCandidate={p}
              href={tenantPath(tenant, `/candidates/${id}/profiles/${p.id}`)}
              showStatus
            />
          ))}
          {status === CandidateStatus.ACTIVE && (
            <AddProfileCard
              profiles={jobProfiles.map(({ id, title, status }) => ({
                id,
                title,
                status,
              }))}
            />
          )}
        </ProfileGrid>
      </section>
    </PageContainer>
  );
};

export default CandidateDetailPage;
