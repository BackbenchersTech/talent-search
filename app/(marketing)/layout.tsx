import { Footer } from '@/app/(marketing)/components/Footer';
import { NavBar } from '@/app/(marketing)/components/NavBar';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cruflo',
  description:
    'Cruflo is a tool for IT and consulting agencies to showcase their available consultants to clients.',
};

const MarketingLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <>
      <NavBar />

      <div className='flex flex-row pt-16'>
        <div className='mx-auto w-full max-w-[1600px] px-6 duration-300 md:px-8 lg:px-14 2xl:mt-16'>
          {children}

          <Footer />
        </div>
      </div>
    </>
  );
};

export default MarketingLayout;
