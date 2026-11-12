import { AppShell } from '@/app/s/[tenant]/_components/AppShell';

const AppLayout = ({ children }: { children: React.ReactNode }) => (
  <AppShell>{children}</AppShell>
);

export default AppLayout;
