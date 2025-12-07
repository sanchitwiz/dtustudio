// app/dashboard/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import SlotCard from '@/components/dashboard/slot-card';
import BookingModal from '@/components/dashboard/booking-modal';
import { toast } from 'sonner';
import axios from 'axios';
import { format } from 'date-fns';
import { CalendarIcon, Loader2 } from 'lucide-react';

export default function DashboardPage() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [slots, setSlots] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{
    slotIndex: number;
    slotTime: string;
  } | null>(null);

  useEffect(() => {
    if (selectedDate) {
      fetchSlotAvailability(selectedDate);
    }
  }, [selectedDate]);

  const fetchSlotAvailability = async (date: Date) => {
    setIsLoading(true);
    try {
      const response = await axios.get(
        `/api/slots/availability?date=${date.toISOString()}`
      );
      setSlots(response.data.slots);
    } catch (error: any) {
      toast.error('Failed to fetch slot availability', {
        description: error.response?.data?.error || 'Please try again',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleBookSlot = (slotIndex: number, slotTime: string) => {
    setSelectedSlot({ slotIndex, slotTime });
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Select a date and book your photography/videography slots
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5" />
              Select Date
            </CardTitle>
            <CardDescription>Choose a date to view available slots</CardDescription>
          </CardHeader>
          <CardContent>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
              className="rounded-md border"
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Available Slots</CardTitle>
            <CardDescription>
              {selectedDate
                ? format(selectedDate, 'EEEE, MMMM d, yyyy')
                : 'Select a date to view slots'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {slots.map((slot) => (
                  <SlotCard
                    key={slot.slotIndex}
                    slot={slot}
                    onBook={handleBookSlot}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <BookingModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedSlot(null);
        }}
        selectedDate={selectedDate || null}
        selectedSlot={selectedSlot}
      />
    </div>
  );
}
