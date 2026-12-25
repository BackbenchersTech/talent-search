import { ORG_CREATION_BLOCKED } from '@/lib/constants/access';
import { auth } from '@clerk/nextjs/server';
import Link from 'next/link';
import { OrganizationPicker } from './OrganizationPicker';

export default async function OrganizationsPage() {
  await auth.protect();

  return (
    <div className='flex h-full flex-col items-center justify-center gap-4'>
      <OrganizationPicker />

      {!ORG_CREATION_BLOCKED && (
        <Link href='/onboarding' className='text-sm font-semibold text-black underline'>
          Create organization
        </Link>
      )}
    </div>
  );
}
