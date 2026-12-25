import { ORG_CREATION_BLOCKED } from '@/lib/constants/access';
import { auth } from '@clerk/nextjs/server';
import { CreateOrganizationForm } from './CreateOrganizationForm';
import { NoAccessMessage } from './NoAccessMessage';

export default async function OnboardingPage() {
  await auth.protect();

  if (ORG_CREATION_BLOCKED) {
    return (
      <div className='flex h-full items-center justify-center'>
        <NoAccessMessage />
      </div>
    );
  }

  return (
    <div className='flex h-full items-center justify-center'>
      <CreateOrganizationForm />
    </div>
  );
}
