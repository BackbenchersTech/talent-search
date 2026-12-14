import { SharePageUnavailable } from '@/app/s/[tenant]/_components/sharePages/SharePageUnavailable';
import styles from '@/app/s/[tenant]/dashboard.module.css';
import { getOrgIdBySlug } from '@/lib/auth/getOrgIdBySlug';
import { getSharePageView } from '@/lib/data/sharePages/sharePageData';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

interface SharePageRouteProps {
  params: Promise<{ tenant: string; slug: string }>;
}

export const generateMetadata = async ({
  params,
}: SharePageRouteProps): Promise<Metadata> => {
  const { tenant, slug } = await params;
  const orgId = await getOrgIdBySlug(tenant);
  const view = orgId ? await getSharePageView(orgId, slug) : null;

  if (view?.kind !== 'page') {
    return { title: 'Page not available', robots: { index: false, follow: false } };
  }

  return { title: view.page.title };
};

const SharePage = async ({ params }: SharePageRouteProps) => {
  const { tenant, slug } = await params;
  const orgId = await getOrgIdBySlug(tenant);

  if (!orgId) {
    notFound();
  }

  const view = await getSharePageView(orgId, slug);

  if (view.kind === 'unavailable') {
    return <SharePageUnavailable />;
  }

  return (
    <div className={styles['dashboard-page-container']}>
      <h1 className='text-2xl font-semibold'>{view.page.title}</h1>
    </div>
  );
};

export default SharePage;
