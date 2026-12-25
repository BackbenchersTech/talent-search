import { SideNav } from '@/app/s/[tenant]/_components/navigation/SideNav';
import { UnreadCountProvider } from '@/app/s/[tenant]/_components/navigation/UnreadCountProvider';
import { Toaster } from '@/components/ui/sonner';
import { MobileBottomNav } from './navigation/MobileBottomNav';
import { MobileTopNav } from './navigation/MobileTopNav';

export const AppShell = ({ children }: { children: React.ReactNode }) => (
  <UnreadCountProvider>
    <div className='h-full'>
      <MobileTopNav />

      <MobileBottomNav />

      {/* layout with sidenav (sidenav hides in mobile size) */}
      <div className='relative flex h-full'>
        <SideNav />

        <div className='h-full w-full flex-1'>
          <main className='no-scrollbar relative h-full w-full overflow-auto py-0 pt-16 sm:pt-0'>
            {children}
          </main>
        </div>
      </div>
    </div>

    <Toaster />
  </UnreadCountProvider>
);
