'use client';

import { cn } from '@/lib/utils/cn';
import { OTPField as OTPFieldPrimitive } from '@base-ui/react/otp-field';
import { ComponentProps } from 'react';

function OTPField({ className, ...props }: OTPFieldPrimitive.Root.Props) {
  return (
    <OTPFieldPrimitive.Root
      data-slot='otp-field'
      className={cn('flex w-full items-center gap-3', className)}
      {...props}
    />
  );
}

function OTPFieldGroup({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot='otp-field-group'
      className={cn(
        'border-input has-[[aria-invalid=true]]:border-destructive flex flex-1 divide-x overflow-hidden rounded-md border shadow-xs',
        className,
      )}
      {...props}
    />
  );
}

function OTPFieldSlot({ className, ...props }: OTPFieldPrimitive.Input.Props) {
  return (
    <OTPFieldPrimitive.Input
      data-slot='otp-field-slot'
      className={cn(
        'focus:ring-ring h-14 min-w-0 flex-1 bg-transparent text-center text-xl font-medium outline-none read-only:opacity-60 focus:ring-2 focus:ring-inset',
        className,
      )}
      {...props}
    />
  );
}

function OTPFieldSeparator({ className, ...props }: OTPFieldPrimitive.Separator.Props) {
  return (
    <OTPFieldPrimitive.Separator
      data-slot='otp-field-separator'
      className={cn('bg-muted-foreground h-px w-3 shrink-0', className)}
      {...props}
    />
  );
}

export { OTPField, OTPFieldGroup, OTPFieldSeparator, OTPFieldSlot };
