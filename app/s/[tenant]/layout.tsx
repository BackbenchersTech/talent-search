import { getOrgIdBySlug } from '@/lib/auth/getOrgIdBySlug';
import { notFound } from 'next/navigation';

const TenantLayout = async ({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenant: string }>;
}) => {
  const { tenant } = await params;

  if (!(await getOrgIdBySlug(tenant))) {
    notFound();
  }

  return children;
};

export default TenantLayout;
