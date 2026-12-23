import { auth } from '@clerk/nextjs/server';
import { CreateOrganizationForm } from './CreateOrganizationForm';

export default async function OnboardingPage() {
  await auth.protect();

  return (
    <div className='flex h-full items-center justify-center'>
      <CreateOrganizationForm />
    </div>
  );
}
