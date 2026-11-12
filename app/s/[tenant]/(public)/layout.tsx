import { AppShell } from '@/app/s/[tenant]/_components/AppShell';

// TODO: replace with a public layout for signed-out visitors (members keep the app shell)
const PublicLayout = ({ children }: { children: React.ReactNode }) => (
  <AppShell>{children}</AppShell>
);

export default PublicLayout;
