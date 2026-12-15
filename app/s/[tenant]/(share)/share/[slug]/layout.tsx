import { ShortlistProvider } from '@/app/s/[tenant]/_components/shortlist/ShortlistProvider';
import { getOrgIdBySlug } from '@/lib/auth/getOrgIdBySlug';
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

  return (
    <ShortlistProvider tenant={tenant} sharePageSlug={slug}>
      <div className='flex h-full flex-col'>
        <header className='flex h-14 shrink-0 items-center border-b px-6'>
          <span className='text-lg font-semibold'>
            {await getOrganizationName(orgId)}
          </span>
        </header>

        <main className='no-scrollbar min-h-0 flex-1 overflow-auto'>{children}</main>
      </div>
    </ShortlistProvider>
  );
};

export default ShareLayout;
