import styles from '@/app/s/[tenant]/dashboard.module.css';

const SharePage = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params;

  return (
    <div className={styles['dashboard-page-container']}>
      <h1 className='text-2xl font-semibold'>Share page</h1>

      <p className='mt-2 text-sm text-gray-600'>Placeholder content for {slug}.</p>
    </div>
  );
};

export default SharePage;
