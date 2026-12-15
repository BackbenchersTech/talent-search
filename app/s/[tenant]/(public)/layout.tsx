import { ContactUsDialog } from '@/app/s/[tenant]/_components/requests/ContactUsDialog';
import { ShortlistButton } from '@/app/s/[tenant]/_components/shortlist/ShortlistButton';
import { ShortlistProvider } from '@/app/s/[tenant]/_components/shortlist/ShortlistProvider';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { loadShortlistProfiles } from '@/lib/data/profiles/actions';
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
      <ShortlistProvider tenant={tenant} loadProfiles={loadShortlistProfiles}>
        <div className='flex h-full flex-col'>
          <header className='flex h-14 shrink-0 items-center justify-end gap-4 border-b px-6 sm:gap-6'>
            <Link
              href={tenantPath(tenant, '/candidates')}
              className='text-sm font-semibold text-black hover:text-indigo-600 hover:underline'
            >
              Sign in
            </Link>

            <ShortlistButton />

            <ContactUsDialog>
              <Button>Contact us</Button>
            </ContactUsDialog>
          </header>

          <main className='no-scrollbar min-h-0 flex-1 overflow-auto'>{children}</main>
        </div>
      </ShortlistProvider>

      <Toaster />
    </>
  );
};

export default PublicLayout;
