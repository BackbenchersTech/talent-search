import type { ReactNode, Ref } from 'react';

export const ProfileGrid = ({
  children,
  ref,
}: {
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
}) => (
  <div
    ref={ref}
    className='grid w-full grid-cols-[repeat(auto-fill,minmax(min(350px,100%),1fr))] gap-5'
  >
    {children}
  </div>
);
