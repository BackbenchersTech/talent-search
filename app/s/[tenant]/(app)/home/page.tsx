import { PageContainer } from '@/app/s/[tenant]/_components/PageContainer';

const HomePage = async ({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ query?: string }>;
}) => {
  const { tenant } = await params;
  const queryParams = await searchParams;

  return (
    <PageContainer>
      Home page <br />
      Tenant: {tenant}
      <br />
      Query: {JSON.stringify(queryParams) || 'N/A'}
    </PageContainer>
  );
};

export default HomePage;
