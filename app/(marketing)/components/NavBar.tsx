import Link from 'next/link';

export const NavBar = () => {
  return (
    <div className='fixed top-0 left-0 h-[64px] w-full bg-white text-[14px]'>
      <div className='mx-auto flex h-full w-full max-w-[1600px] flex-row items-center justify-between gap-4 px-6 md:px-8 lg:px-14'>
        <Link href='/' className='text-base font-semibold'>
          Cruflo
        </Link>

        <Link
          href='/login'
          className='rounded-full bg-gray-100/80 px-4 py-2 duration-300 hover:bg-gray-200/80'
        >
          Log in
        </Link>
      </div>
    </div>
  );
};
