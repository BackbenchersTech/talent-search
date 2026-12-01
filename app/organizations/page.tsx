import { auth } from '@clerk/nextjs/server';
import Link from 'next/link';
import { OrganizationPicker } from './OrganizationPicker';

export default async function OrganizationsPage() {
  await auth.protect();

  return (
    <div className='flex h-full flex-col items-center justify-center gap-4'>
      <OrganizationPicker />

      <Link href='/onboarding' className='text-sm font-semibold text-black underline'>
        Create organization
      </Link>
    </div>
  );
}
