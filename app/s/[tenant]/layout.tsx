import { getOrgBySlug } from '@/lib/auth/getOrgBySlug';
import { notFound } from 'next/navigation';

const TenantLayout = async ({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenant: string }>;
}) => {
  const { tenant } = await params;

  if (!(await getOrgBySlug(tenant))) {
    notFound();
  }

  return children;
};

export default TenantLayout;
