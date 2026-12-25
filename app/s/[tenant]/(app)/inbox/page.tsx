import { PageContainer } from '@/app/s/[tenant]/_components/PageContainer';

const InboxPage = () => (
  <PageContainer>
    <h1 className='text-2xl font-semibold'>Inbox</h1>

    <p className='text-muted-foreground mt-6'>Requests will show here.</p>
  </PageContainer>
);

export default InboxPage;
