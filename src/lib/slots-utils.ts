// lib/slot-utils.ts
import { getBookingModel } from '@/models/Booking';

export const TIME_SLOTS = [
  { index: 0, time: '9:30 AM - 10:30 AM', start: '09:30', end: '10:30' },
  { index: 1, time: '10:30 AM - 11:30 AM', start: '10:30', end: '11:30' },
  { index: 2, time: '11:30 AM - 12:30 PM', start: '11:30', end: '12:30' },
  { index: 3, time: '12:30 PM - 1:30 PM', start: '12:30', end: '13:30' },
  { index: 4, time: '1:30 PM - 2:30 PM', start: '13:30', end: '14:30' },
  { index: 5, time: '2:30 PM - 3:30 PM', start: '14:30', end: '15:30' },
  { index: 6, time: '3:30 PM - 4:30 PM', start: '15:30', end: '16:30' },
  { index: 7, time: '4:30 PM - 5:30 PM', start: '16:30', end: '17:30' },
];

export function generateBookingId(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `BK-${timestamp}-${random}`;
}

export function getConsecutiveSlotIndices(
  startSlotIndex: number,
  durationInHours: number
): number[] {
  const indices: number[] = [];
  
  for (let i = 0; i < durationInHours; i++) {
    const index = startSlotIndex + i;
    if (index > 7) break;
    indices.push(index);
  }
  
  return indices;
}

export async function getSlotAvailability(date: Date) {
  const Booking = getBookingModel();
  const normalizedDate = new Date(date);
  normalizedDate.setHours(0, 0, 0, 0);

  const bookings = await Booking.find({
    bookingDate: normalizedDate,
    status: { $ne: 'Cancelled' },
  }).lean();

  const slotAvailability = TIME_SLOTS.map(slot => ({
    slotIndex: slot.index,
    slotTime: slot.time,
    photographerBooked: false,
    videographerBooked: false,
    photographerBookingId: null as string | null,
    videographerBookingId: null as string | null,
  }));

  bookings.forEach((booking: any) => {
    const slotIndices = getConsecutiveSlotIndices(
      booking.startSlotIndex,
      booking.durationInHours
    );

    slotIndices.forEach(index => {
      if (index >= 0 && index <= 7) {
        if (booking.requirements.photography) {
          slotAvailability[index].photographerBooked = true;
          slotAvailability[index].photographerBookingId = booking.id;
        }
        if (booking.requirements.videography) {
          slotAvailability[index].videographerBooked = true;
          slotAvailability[index].videographerBookingId = booking.id;
        }
      }
    });
  });

  return slotAvailability;
}

export async function checkConsecutiveSlotsAvailability(
  date: Date,
  startSlotIndex: number,
  durationInHours: number,
  needsPhotography: boolean,
  needsVideography: boolean
): Promise<{ available: boolean; reason?: string; slotIndices: number[] }> {
  const slotIndices = getConsecutiveSlotIndices(startSlotIndex, durationInHours);
  
  if (slotIndices.length < durationInHours) {
    return {
      available: false,
      reason: 'Not enough consecutive slots available (extends beyond 5:30 PM)',
      slotIndices,
    };
  }

  const slotAvailability = await getSlotAvailability(date);

  for (const index of slotIndices) {
    const slot = slotAvailability[index];
    
    if (needsPhotography && slot.photographerBooked) {
      return {
        available: false,
        reason: `Photographer not available for slot ${slot.slotTime}`,
        slotIndices,
      };
    }
    
    if (needsVideography && slot.videographerBooked) {
      return {
        available: false,
        reason: `Videographer not available for slot ${slot.slotTime}`,
        slotIndices,
      };
    }
  }

  return { available: true, slotIndices };
}

export function normalizeDate(date: Date): Date {
  const normalized = new Date(date);
  normalized.setHours(0, 0, 0, 0);
  return normalized;
}
