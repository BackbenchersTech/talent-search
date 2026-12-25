import { AppShell } from '@/app/s/[tenant]/_components/AppShell';
import { getAppContext } from '@/lib/auth/getAppContext';
import { getUnreadCount } from '@/lib/data/requests/requestData';
import { getOrCreateUserId } from '@/lib/data/users/userData';
import { ClerkProvider } from '@clerk/nextjs';

const AppLayout = async ({ children }: { children: React.ReactNode }) => {
  const { clerkUserId, orgId } = await getAppContext();
  const userId = await getOrCreateUserId(clerkUserId);
  const unreadCount = await getUnreadCount(orgId, userId);

  return (
    <ClerkProvider>
      <AppShell unreadCount={unreadCount}>{children}</AppShell>
    </ClerkProvider>
  );
};

export default AppLayout;
