'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface RequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const RequestDialog = ({ open, onOpenChange }: RequestDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Request</DialogTitle>
        <DialogDescription>Request details will show here.</DialogDescription>
      </DialogHeader>
    </DialogContent>
  </Dialog>
);
