import { AppShell } from '@/app/s/[tenant]/_components/AppShell';
import { getAppContext } from '@/lib/auth/getAppContext';
import { ClerkProvider } from '@clerk/nextjs';

const AppLayout = async ({ children }: { children: React.ReactNode }) => {
  await getAppContext();

  return (
    <ClerkProvider>
      <AppShell>{children}</AppShell>
    </ClerkProvider>
  );
};

export default AppLayout;
