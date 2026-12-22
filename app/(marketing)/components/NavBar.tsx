import Link from 'next/link';

export const NavBar = () => {
  return (
    <div className='fixed top-0 left-0 flex h-[64px] w-full flex-row items-center justify-between gap-4 bg-white px-6 text-[14px] sm:px-6 md:px-5'>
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
  );
};
