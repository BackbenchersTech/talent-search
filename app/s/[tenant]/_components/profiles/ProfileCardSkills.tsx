'use client';

import { Badge } from '@/components/ui/badge';
import { useEffect, useRef, useState } from 'react';

interface ProfileCardSkillsProps {
  skills: string[];
}

export const ProfileCardSkills = ({ skills }: ProfileCardSkillsProps) => {
  const listRef = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState({ count: 0, left: 0 });

  // Skills that don't fit wrap onto a second line, which the fixed height clips. CSS
  // decides what shows; this only counts the rest and places "+N" after the last one.
  // The list's right margin keeps room for "+N", so showing it can't change what fits.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const observer = new ResizeObserver(() => {
      const chips = Array.from(list.children) as HTMLElement[];
      const visible = chips.filter((chip) => chip.offsetTop === chips[0].offsetTop);
      const last = visible[visible.length - 1];

      setOverflow({
        count: chips.length - visible.length,
        left: last.offsetLeft + last.offsetWidth,
      });
    });
    observer.observe(list);

    return () => observer.disconnect();
  }, [skills]);

  if (!skills.length) return null;

  return (
    <div className='relative mt-4'>
      <div
        ref={listRef}
        className='mr-8 flex h-5.5 flex-wrap content-start gap-1.5 overflow-hidden'
      >
        {skills.map((skill) => (
          <Badge
            key={skill}
            className='block max-w-full shrink truncate bg-gray-200 text-black'
          >
            {skill}
          </Badge>
        ))}
      </div>

      {overflow.count > 0 && (
        <span
          className='absolute top-0 pl-1.5 text-xs leading-5.5 text-gray-500'
          style={{ left: overflow.left }}
        >
          +{overflow.count}
        </span>
      )}
    </div>
  );
};
