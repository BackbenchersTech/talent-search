import { AppShell } from '@/app/s/[tenant]/_components/AppShell';
import { getAppContext } from '@/lib/auth/getAppContext';

const AppLayout = async ({ children }: { children: React.ReactNode }) => {
  await getAppContext();

  return <AppShell>{children}</AppShell>;
};

export default AppLayout;
