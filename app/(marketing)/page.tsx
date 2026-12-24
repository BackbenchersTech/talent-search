import { ProductWindow } from '@/app/(marketing)/components/ProductWindow';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function Home() {
  return (
    <main>
      <section className='mx-auto max-w-4xl pt-8 text-center sm:pt-16'>
        <h1 className='text-4xl leading-tight font-medium sm:text-5xl'>
          Your talent pool is your next sales channel
        </h1>

        <p className='mx-auto mt-6 max-w-xl text-gray-800'>
          Publish beautiful, anonymized talent profiles that help potential clients
          discover your consultants, explore their expertise, and request interviews —
          bringing new opportunities directly to your business.
        </p>

        <Button asChild size='lg' className='mt-8 rounded-full'>
          <Link href='/early-access'>Get early access</Link>
        </Button>
      </section>

      <ProductWindow />
    </main>
  );
}
