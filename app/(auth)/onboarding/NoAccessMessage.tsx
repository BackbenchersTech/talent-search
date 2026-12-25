import Link from 'next/link';

export const NoAccessMessage = () => (
  <div className='grid w-full max-w-sm gap-4 text-center'>
    <h1 className='text-lg font-semibold'>You don&apos;t have access yet</h1>

    <p className='text-sm'>
      Cruflo is invite only for now. If your agency already uses it, ask your admin for an
      invite.
    </p>

    <Link href='/early-access' className='text-sm font-semibold text-black underline'>
      Request early access
    </Link>
  </div>
);
