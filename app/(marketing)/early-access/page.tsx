import { EarlyAccessForm } from '@/app/(marketing)/components/EarlyAccessForm';

export default function EarlyAccessPage() {
  return (
    <main>
      <section className='mx-auto max-w-lg pt-8 sm:pt-16'>
        <EarlyAccessForm>
          <h1 className='text-center text-3xl leading-tight font-medium sm:text-4xl'>
            Get early access
          </h1>

          <p className='mt-4 text-center text-gray-800'>
            We&rsquo;re onboarding organizations one at a time. Tell us a little about
            yours and we&rsquo;ll be in touch.
          </p>
        </EarlyAccessForm>
      </section>
    </main>
  );
}
