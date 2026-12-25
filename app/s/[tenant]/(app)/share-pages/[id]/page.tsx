import { NotFoundState } from '@/app/s/[tenant]/_components/NotFoundState';
import { PageContainer } from '@/app/s/[tenant]/_components/PageContainer';
import { ManageSharePageProfilesButton } from '@/app/s/[tenant]/_components/sharePages/ManageSharePageProfilesButton';
import { SharePageActionsMenu } from '@/app/s/[tenant]/_components/sharePages/SharePageActionsMenu';
import { SharePageProfiles } from '@/app/s/[tenant]/_components/sharePages/SharePageProfiles';
import { SharePagePublishButton } from '@/app/s/[tenant]/_components/sharePages/SharePagePublishButton';
import { SharePageRecipientsCard } from '@/app/s/[tenant]/_components/sharePages/SharePageRecipientsCard';
import { SharePageSettingsCard } from '@/app/s/[tenant]/_components/sharePages/SharePageSettingsCard';
import { SharePageStatusBadge } from '@/app/s/[tenant]/_components/sharePages/SharePageStatusBadge';
import { WarningNotice } from '@/app/s/[tenant]/_components/WarningNotice';
import { Button } from '@/components/ui/button';
import { getAppContext } from '@/lib/auth/getAppContext';
import {
  getSharePageDecisions,
  getSharePageDrafts,
  getSharePageRecipients,
  getSharePageWithProfiles,
} from '@/lib/data/sharePages/sharePageData';
import { ShareAccess, SharePageStatus } from '@/lib/data/sharePages/sharePageTypes';
import { tenantPath } from '@/lib/tenancy/paths';
import { ArrowLeftIcon, ArrowTopRightOnSquareIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';

const SharePageEditorPage = async (props: {
  params: Promise<{ id: string; tenant: string }>;
}) => {
  const { tenant, id } = await props.params;
  const { orgId } = await getAppContext();
  const [result, { recipients, suggestions }, decisions, drafts] = await Promise.all([
    getSharePageWithProfiles(orgId, id),
    getSharePageRecipients(orgId, id),
    getSharePageDecisions(orgId, id),
    getSharePageDrafts(orgId, id),
  ]);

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
        <div className='flex min-w-0 flex-wrap items-center gap-2'>
          <h1 className='min-w-0 text-2xl font-medium break-words'>{page.title}</h1>

          <SharePageStatusBadge status={page.status} />
        </div>

        <div className='flex shrink-0 items-center gap-1.5'>
          <Button asChild variant='outline' size='sm' className='shadow-none'>
            <Link
              href={tenantPath(tenant, `/share/${page.slug}`)}
              target='_blank'
              rel='noopener noreferrer'
            >
              Open page
              <ArrowTopRightOnSquareIcon className='size-4' />
            </Link>
          </Button>

          <SharePageActionsMenu
            sharePageId={page.id}
            title={page.title}
            status={page.status}
          />

          {page.status === SharePageStatus.DRAFT && (
            <SharePagePublishButton
              sharePageId={page.id}
              profileCount={profiles.length}
            />
          )}
        </div>
      </div>

      {page.status === SharePageStatus.PUBLISHED && profiles.length === 0 && (
        <WarningNotice className='mt-4'>
          This page is live but has no profiles.
        </WarningNotice>
      )}

      <SharePageSettingsCard
        tenant={tenant}
        sharePage={page}
        hasRecipients={recipients.length > 0}
        className='mt-6'
      />

      {page.access === ShareAccess.PRIVATE && (
        <SharePageRecipientsCard
          sharePageId={page.id}
          slug={page.slug}
          recipients={recipients}
          suggestions={suggestions}
          decisions={decisions}
          drafts={drafts}
          profileCount={profiles.length}
          className='mt-6'
        />
      )}

      <section>
        <div className='mt-6 mb-3 flex min-h-9 items-center justify-between gap-4'>
          <h2 className='text-lg font-medium'>
            Profiles
            <span className='ml-1 text-sm font-normal text-gray-500'>
              · {profiles.length}
            </span>
          </h2>

          {profiles.length > 0 && (
            <ManageSharePageProfilesButton
              sharePageId={page.id}
              hasProfiles
              decisions={decisions}
              drafts={drafts}
            />
          )}
        </div>

        <SharePageProfiles
          sharePageId={page.id}
          profiles={profiles}
          decisions={decisions}
          drafts={drafts}
        />
      </section>
    </PageContainer>
  );
};

export default SharePageEditorPage;
