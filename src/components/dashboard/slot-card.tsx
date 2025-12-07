// components/dashboard/slot-card.tsx
'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Camera, Video, Clock, CheckCircle2, XCircle } from 'lucide-react';

interface SlotCardProps {
  slot: {
    slotIndex: number;
    slotTime: string;
    photographerBooked: boolean;
    videographerBooked: boolean;
  };
  onBook: (slotIndex: number, slotTime: string) => void;
}

export default function SlotCard({ slot, onBook }: SlotCardProps) {
  const isFullyBooked = slot.photographerBooked && slot.videographerBooked;
  const isPartiallyAvailable = !slot.photographerBooked || !slot.videographerBooked;

  return (
    <Card className={`${isFullyBooked ? 'opacity-60' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{slot.slotTime}</span>
          </div>
          {isFullyBooked && (
            <Badge variant="destructive" className="text-xs">
              Fully Booked
            </Badge>
          )}
          {isPartiallyAvailable && !isFullyBooked && (
            <Badge variant="secondary" className="text-xs">
              Available
            </Badge>
          )}
        </div>

        <div className="space-y-2 mb-4">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-muted-foreground" />
              <span>Photographer</span>
            </div>
            {slot.photographerBooked ? (
              <div className="flex items-center gap-1 text-red-600">
                <XCircle className="h-4 w-4" />
                <span className="text-xs">Booked</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-green-600">
                <CheckCircle2 className="h-4 w-4" />
                <span className="text-xs">Available</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <Video className="h-4 w-4 text-muted-foreground" />
              <span>Videographer</span>
            </div>
            {slot.videographerBooked ? (
              <div className="flex items-center gap-1 text-red-600">
                <XCircle className="h-4 w-4" />
                <span className="text-xs">Booked</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-green-600">
                <CheckCircle2 className="h-4 w-4" />
                <span className="text-xs">Available</span>
              </div>
            )}
          </div>
        </div>

        <Button
          className="w-full"
          onClick={() => onBook(slot.slotIndex, slot.slotTime)}
          disabled={isFullyBooked}
        >
          {isFullyBooked ? 'Unavailable' : 'Book Slot'}
        </Button>
      </CardContent>
    </Card>
  );
}
