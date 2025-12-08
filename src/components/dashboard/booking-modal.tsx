// components/dashboard/booking-modal.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Camera, Video, Clock } from 'lucide-react';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: Date | undefined;
  selectedSlot: {
    slotIndex: number;
    slotTime: string;
  } | null;
}

export default function BookingModal({
  isOpen,
  onClose,
  selectedDate,
  selectedSlot,
}: BookingModalProps) {
  const router = useRouter();
  const [durationInHours, setDurationInHours] = useState<string>('1');
  const [needsPhotography, setNeedsPhotography] = useState(false);
  const [needsVideography, setNeedsVideography] = useState(false);

  const handleContinue = () => {
    if (!selectedDate || !selectedSlot) return;
    if (!needsPhotography && !needsVideography) return;

    // Create query params for booking page
    const params = new URLSearchParams({
      date: selectedDate.toISOString(),
      slotIndex: selectedSlot.slotIndex.toString(),
      duration: durationInHours,
      photography: needsPhotography.toString(),
      videography: needsVideography.toString(),
    });

    router.push(`/booking/new?${params.toString()}`);
  };

  const maxDuration = selectedSlot ? 8 - selectedSlot.slotIndex : 1;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Book Slot</DialogTitle>
          <DialogDescription>
            Select your requirements and duration for the booking
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Selected Slot Info */}
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4" />
              <span className="font-medium">
                {selectedSlot?.slotTime}
              </span>
            </div>
            <div className="text-sm text-muted-foreground">
              {selectedDate?.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </div>
          </div>

          {/* Duration Selection */}
          <div className="space-y-2">
            <Label htmlFor="duration">Duration (Hours)</Label>
            <Select value={durationInHours} onValueChange={setDurationInHours}>
              <SelectTrigger id="duration">
                <SelectValue placeholder="Select duration" />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: maxDuration }, (_, i) => i + 1).map(
                  (hours) => (
                    <SelectItem key={hours} value={hours.toString()}>
                      {hours} {hours === 1 ? 'hour' : 'hours'}
                    </SelectItem>
                  )
                )}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Maximum {maxDuration} hours available from this slot
            </p>
          </div>

          {/* Service Selection */}
          <div className="space-y-3">
            <Label>Required Services</Label>
            
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setNeedsPhotography(!needsPhotography)}
                className={`w-full p-4 rounded-lg border-2 transition-all ${
                  needsPhotography
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`h-5 w-5 rounded border-2 flex items-center justify-center ${
                      needsPhotography
                        ? 'bg-primary border-primary'
                        : 'border-muted-foreground'
                    }`}
                  >
                    {needsPhotography && (
                      <svg
                        className="h-3 w-3 text-primary-foreground"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={3}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </div>
                  <Camera className="h-5 w-5" />
                  <span className="font-medium">Photography</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setNeedsVideography(!needsVideography)}
                className={`w-full p-4 rounded-lg border-2 transition-all ${
                  needsVideography
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`h-5 w-5 rounded border-2 flex items-center justify-center ${
                      needsVideography
                        ? 'bg-primary border-primary'
                        : 'border-muted-foreground'
                    }`}
                  >
                    {needsVideography && (
                      <svg
                        className="h-3 w-3 text-primary-foreground"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={3}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </div>
                  <Video className="h-5 w-5" />
                  <span className="font-medium">Videography</span>
                </div>
              </button>
            </div>

            {!needsPhotography && !needsVideography && (
              <p className="text-xs text-red-600">
                Please select at least one service
              </p>
            )}
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button
            onClick={handleContinue}
            disabled={!needsPhotography && !needsVideography}
            className="flex-1"
          >
            Continue to Form
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
