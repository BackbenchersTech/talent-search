import { SignIn } from '@clerk/nextjs';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect_url?: string }>;
}) {
  const { redirect_url: returnUrl } = await searchParams;

  const verifyUrl = returnUrl
    ? `/login-verify?${new URLSearchParams({ redirect_url: returnUrl })}`
    : '/login-verify';

  const { userId: clerkUserId } = await auth();

  if (clerkUserId) {
    redirect(verifyUrl);
  }

  return (
    <div className='flex h-full items-center justify-center'>
      <SignIn forceRedirectUrl={verifyUrl} />
    </div>
  );
}
