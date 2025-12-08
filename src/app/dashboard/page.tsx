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

const CACHE_PREFIX = 'slotCache_v1:';
const CACHE_TTL_MS = 1000 * 60 * 15; // 15 minutes - adjust if you like
const keyForDate = (d: Date) => d.toISOString().split('T')[0];

export default function DashboardPage() {
  // lazy init selectedDate from localStorage (synchronous on first render)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(() => {
    try {
      if (typeof window === 'undefined') return new Date(); // fallback
      const saved = localStorage.getItem('selectedDate');
      if (saved) return new Date(saved);
    } catch (e) {
      console.warn('read selectedDate error', e);
    }
    return new Date(); // default to today
  });

  // lazy init slots from cache for selectedDate (synchronous)
  const [slots, setSlots] = useState<any[]>(() => {
    try {
      if (typeof window === 'undefined') return [];
      const dateStr = keyForDate(selectedDate ?? new Date());
      const cached = localStorage.getItem(CACHE_PREFIX + dateStr);
      if (cached) {
        const parsed = JSON.parse(cached);
        return parsed.slots || [];
      }
    } catch (e) {
      console.warn('read slots cache error', e);
    }
    return [];
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{ slotIndex: number; slotTime: string } | null>(null);

  // background effect: when selectedDate changes, decide whether to fetch or just refresh in background
  useEffect(() => {
    if (!selectedDate) return;

    const dateStr = keyForDate(selectedDate);
    const cacheKey = CACHE_PREFIX + dateStr;

    // check cache freshness
    let shouldFetch = true;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.fetchedAt && Date.now() - parsed.fetchedAt < CACHE_TTL_MS) {
          // cache is fresh; no need to show loader, but still optionally refresh in background
          shouldFetch = false;
          // but refresh in background without loader
          fetchAndCache(selectedDate, false);
        }
      }
    } catch (e) {
      console.warn('cache parse error', e);
    }

    // If cache missing or stale, fetch and show loader
    if (shouldFetch) fetchAndCache(selectedDate, true);

    // persist selected date for future reloads
    try {
      localStorage.setItem('selectedDate', selectedDate.toISOString());
    } catch (e) {
      console.warn('save selectedDate error', e);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const fetchAndCache = async (date: Date, showLoader: boolean) => {
    const dateString = keyForDate(date);
    const cacheKey = CACHE_PREFIX + dateString;

    if (showLoader) setIsLoading(true);
    try {
      const resp = await axios.get(`/api/slots/availability?date=${dateString}`, { withCredentials: true });
      const fetchedSlots = resp.data.slots || [];
      setSlots(fetchedSlots);

      try {
        localStorage.setItem(cacheKey, JSON.stringify({ slots: fetchedSlots, fetchedAt: Date.now() }));
      } catch (e) {
        console.warn('cache write failed', e);
      }
    } catch (err: any) {
      console.error('fetch error', err);
      toast.error('Failed to fetch slot availability', {
        description: err?.response?.data?.error || 'Please try again',
      });
      // do not forcibly clear cached slots here — keep cache visible if present
      // only clear UI if no cached slots exist
      const cached = localStorage.getItem(cacheKey);
      if (!cached) setSlots([]);
    } finally {
      if (showLoader) setIsLoading(false);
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
        <p className="text-muted-foreground">Select a date and book your photography/videography slots</p>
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
              // some calendar components expect `null` instead of undefined
              selected={selectedDate}
              onSelect={(d) => setSelectedDate(d ?? new Date())}
              disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
              className="rounded-md border"
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Available Slots</CardTitle>
            <CardDescription>
              {selectedDate ? format(selectedDate, 'EEEE, MMMM d, yyyy') : 'Select a date to view slots'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : slots.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {slots.map((slot) => (
                  <SlotCard key={slot.slotIndex} slot={slot} onBook={handleBookSlot} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">No slots available for this date</div>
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
        selectedDate={selectedDate}
        selectedSlot={selectedSlot}
      />
    </div>
  );
}
