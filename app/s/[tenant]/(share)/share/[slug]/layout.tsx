import { ContactUsDialog } from '@/app/s/[tenant]/_components/requests/ContactUsDialog';
import { ReviewProgress } from '@/app/s/[tenant]/_components/review/ReviewProgress';
import { ReviewProvider } from '@/app/s/[tenant]/_components/review/ReviewProvider';
import { SubmitReviewButton } from '@/app/s/[tenant]/_components/review/SubmitReviewButton';
import { UnsentChangesNotice } from '@/app/s/[tenant]/_components/review/UnsentChangesNotice';
import { ShortlistButton } from '@/app/s/[tenant]/_components/shortlist/ShortlistButton';
import { ShortlistProvider } from '@/app/s/[tenant]/_components/shortlist/ShortlistProvider';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { getOrgIdBySlug } from '@/lib/auth/getOrgIdBySlug';
import { loadSharePageShortlist } from '@/lib/data/sharePages/actions';
import { getSharePageView } from '@/lib/data/sharePages/sharePageData';
import { getOrganizationName } from '@/lib/repos/organizations';
import { notFound } from 'next/navigation';

const ShareLayout = async ({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenant: string; slug: string }>;
}) => {
  const { tenant, slug } = await params;
  const orgId = await getOrgIdBySlug(tenant);

  if (!orgId) {
    notFound();
  }

  const view = await getSharePageView(orgId, slug);

  return (
    <ShortlistProvider
      tenant={tenant}
      sharePageSlug={slug}
      loadProfiles={loadSharePageShortlist.bind(null, slug)}
    >
      <ReviewProvider
        sharePageSlug={slug}
        profiles={
          view.kind === 'page'
            ? view.profiles.map(({ id, title }) => ({ id, title }))
            : []
        }
        initialDecisions={view.kind === 'page' ? view.recipient?.decisions : undefined}
        initialSentDecisions={
          view.kind === 'page' ? view.recipient?.sentDecisions : undefined
        }
      >
        <div className='flex h-full flex-col'>
          <header className='flex h-14 shrink-0 items-center justify-between gap-4 border-b px-6 sm:gap-6'>
            <span className='min-w-0 truncate text-lg font-semibold'>
              {await getOrganizationName(orgId)}
            </span>

            {view.kind === 'page' && (
              <div className='flex shrink-0 items-center gap-4 sm:gap-6'>
                {view.recipient && (
                  <span className='hidden max-w-48 truncate text-sm text-gray-500 sm:block'>
                    Reviewing as {view.recipient.name}
                  </span>
                )}

                <ReviewProgress />

                {!view.recipient && (
                  <>
                    <ShortlistButton />

                    <ContactUsDialog>
                      <Button>Contact us</Button>
                    </ContactUsDialog>
                  </>
                )}

                <SubmitReviewButton />
              </div>
            )}
          </header>

          <UnsentChangesNotice />

          <main className='no-scrollbar min-h-0 flex-1 overflow-auto'>{children}</main>
        </div>
      </ReviewProvider>

      <Toaster />
    </ShortlistProvider>
  );
};

export default ShareLayout;
