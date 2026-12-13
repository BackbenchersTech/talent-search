import { NotFoundState } from '@/app/s/[tenant]/_components/NotFoundState';
import { PageContainer } from '@/app/s/[tenant]/_components/PageContainer';
import { ManageSharePageProfilesButton } from '@/app/s/[tenant]/_components/sharePages/ManageSharePageProfilesButton';
import { SharePageActionsMenu } from '@/app/s/[tenant]/_components/sharePages/SharePageActionsMenu';
import { SharePageProfiles } from '@/app/s/[tenant]/_components/sharePages/SharePageProfiles';
import { SharePageSettingsCard } from '@/app/s/[tenant]/_components/sharePages/SharePageSettingsCard';
import { getAppContext } from '@/lib/auth/getAppContext';
import { getSharePageWithProfiles } from '@/lib/data/sharePages/sharePageData';
import { tenantPath } from '@/lib/tenancy/paths';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';

const SharePageEditorPage = async (props: {
  params: Promise<{ id: string; tenant: string }>;
}) => {
  const { tenant, id } = await props.params;
  const { orgId } = await getAppContext();
  const result = await getSharePageWithProfiles(orgId, id);

  if (!result) {
    return (
      <PageContainer>
        <NotFoundState
          primaryText='Couldn&lsquo;t find what you were looking for'
          secondaryText='This share page doesn&lsquo;t exist or may have been deleted.'
          backHref={tenantPath(tenant, '/share-pages')}
          backLabel='View all share pages'
        />
      </PageContainer>
    );
  }

  const { page, profiles } = result;

  return (
    <PageContainer>
      <Link
        href={tenantPath(tenant, '/share-pages')}
        className='mb-2 inline-flex items-center gap-1 transition-opacity duration-200 hover:opacity-50'
      >
        <ArrowLeftIcon className='size-4 stroke-2' />
        <span className='font-medium'>View all share pages</span>
      </Link>

      <div className='flex items-start justify-between gap-4'>
        <h1 className='min-w-0 text-2xl font-medium break-words'>{page.title}</h1>

        <SharePageActionsMenu sharePageId={page.id} title={page.title} />
      </div>

      <SharePageSettingsCard tenant={tenant} sharePage={page} className='mt-6' />

      <section>
        <div className='mt-6 mb-3 flex min-h-9 items-center justify-between gap-4'>
          <h2 className='text-lg font-medium'>
            Profiles
            <span className='ml-1 text-sm font-normal text-gray-500'>
              · {profiles.length}
            </span>
          </h2>

          {profiles.length > 0 && (
            <ManageSharePageProfilesButton sharePageId={page.id} hasProfiles />
          )}
        </div>

        <SharePageProfiles sharePageId={page.id} profiles={profiles} />
      </section>
    </PageContainer>
  );
};

export default SharePageEditorPage;
