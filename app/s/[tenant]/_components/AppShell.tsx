import { SideNav } from '@/app/s/[tenant]/_components/navigation/SideNav';
import { Toaster } from '@/components/ui/sonner';
import { MobileBottomNav } from './navigation/MobileBottomNav';
import { MobileTopNav } from './navigation/MobileTopNav';

interface AppShellProps {
  unreadCount: number;
  children: React.ReactNode;
}

export const AppShell = ({ unreadCount, children }: AppShellProps) => (
  <>
    <div className='h-full'>
      <MobileTopNav />

      <MobileBottomNav unreadCount={unreadCount} />

      {/* layout with sidenav (sidenav hides in mobile size) */}
      <div className='relative flex h-full'>
        <SideNav unreadCount={unreadCount} />

        <div className='h-full w-full flex-1'>
          <main className='no-scrollbar h-full w-full overflow-auto py-0 pt-16 sm:pt-0'>
            {children}
          </main>
        </div>
      </div>
    </div>

    <Toaster />
  </>
);
