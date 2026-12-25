const MAX_SHOWN_COUNT = 99;

export const NavUnreadBadge = ({ count }: { count: number }) => (
  <span className='bg-brand absolute -top-0.5 -right-1 min-w-4 rounded-full px-1 text-center text-[10px] leading-4 font-medium text-white'>
    {count > MAX_SHOWN_COUNT ? `${MAX_SHOWN_COUNT}+` : count}
    <span className='sr-only'> unread</span>
  </span>
);
