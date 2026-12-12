import { ContactUsDialog } from '@/app/s/[tenant]/_components/requests/ContactUsDialog';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { tenantPath } from '@/lib/tenancy/paths';
import Link from 'next/link';

const PublicLayout = async ({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenant: string }>;
}) => {
  const { tenant } = await params;

  return (
    <>
      <div className='flex h-full flex-col'>
        <header className='flex h-14 shrink-0 items-center justify-end gap-6 border-b px-6'>
          <Link
            href={tenantPath(tenant, '/home')}
            className='text-sm font-semibold text-black hover:text-indigo-600 hover:underline'
          >
            Sign in
          </Link>

          <ContactUsDialog>
            <Button>Contact us</Button>
          </ContactUsDialog>
        </header>

        <main className='no-scrollbar min-h-0 flex-1 overflow-auto'>{children}</main>
      </div>

      <Toaster />
    </>
  );
};

export default PublicLayout;
