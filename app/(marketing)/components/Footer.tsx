import { Logo } from '@/components/brand/Logo';

export const Footer = () => {
  return (
    <div className='w-full py-8 sm:py-12 md:py-20'>
      <Logo className='h-[18px] text-gray-950' />

      <div className='mt-2 text-sm text-gray-400'>&copy; 2026 Cruflo</div>
    </div>
  );
};
