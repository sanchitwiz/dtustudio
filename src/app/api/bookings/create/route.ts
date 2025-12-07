// app/api/bookings/create/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { z } from 'zod';
import connectDB from '@/lib/db';
// import { Booking } from '@/models/Booking';
import { authOptions } from '@/lib/auth';
import {
  checkConsecutiveSlotsAvailability,
  generateBookingId,
} from '@/lib/slots-utils';

import { getBookingModel } from '@/models/Booking';

// Inside the POST function:
const Booking = getBookingModel();

const bookingSchema = z.object({
  // Slot info
  bookingDate: z.string(),
  startSlotIndex: z.number().min(0).max(7),
  durationInHours: z.number().min(1).max(8),

  // Core fields
  eventName: z.string().min(1, 'Event name is required'),
  eventDate: z.string().min(1, 'Event date is required'),
  eventTime: z.string().min(1, 'Event time is required'),

  // Speakers (optional)
  speakersName: z.string().optional(),
  speakersDesignation: z.string().optional(),

  // Awareness event (optional)
  awarenessEvent: z.string().optional(),

  // Requirements
  requirements: z.object({
    photography: z.boolean(),
    videography: z.boolean(),
    editingHighlights: z.boolean(),
    editingFull: z.boolean(),
  }),

  // Contact
  contactEmail: z.string().email('Invalid email address'),
  contactPhone: z.string().min(10, 'Invalid phone number'),

  // Permissions
  permissionForSocialMedia: z.boolean(),
  copyrightRestrictions: z.string().optional(),

  // Requester
  requesterName: z.string().min(1, 'Requester name is required'),
  requesterDepartment: z.string().min(1, 'Department is required'),
});

export async function POST(req: NextRequest) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const userSession = await getServerSession(authOptions);

    if (!userSession?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const validation = bookingSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.message },
        { status: 400 }
      );
    }

    const data = validation.data;

    // Validate at least one service is selected
    if (!data.requirements.photography && !data.requirements.videography) {
      return NextResponse.json(
        { error: 'Please select at least one service (Photography or Videography)' },
        { status: 400 }
      );
    }

    await connectDB();

    // Check slot availability
    const bookingDate = new Date(data.bookingDate);
    const availability = await checkConsecutiveSlotsAvailability(
      bookingDate,
      data.startSlotIndex,
      data.durationInHours,
      data.requirements.photography,
      data.requirements.videography
    );

    if (!availability.available) {
      await session.abortTransaction();
      return NextResponse.json(
        { error: availability.reason || 'Slots not available' },
        { status: 400 }
      );
    }

    // Generate unique booking ID
    const bookingId = generateBookingId();

    // Normalize booking date
    const normalizedDate = new Date(bookingDate);
    normalizedDate.setHours(0, 0, 0, 0);

    // Create booking
    const booking = new Booking({
      id: bookingId,
      bookingDate: normalizedDate,
      startSlotIndex: data.startSlotIndex,
      durationInHours: data.durationInHours,
      eventName: data.eventName,
      eventDate: data.eventDate,
      eventTime: data.eventTime,
      speakersName: data.speakersName,
      speakersDesignation: data.speakersDesignation,
      awarenessEvent: data.awarenessEvent,
      requirements: data.requirements,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone,
      permissionForSocialMedia: data.permissionForSocialMedia,
      copyrightRestrictions: data.copyrightRestrictions,
      requesterName: data.requesterName,
      requesterDepartment: data.requesterDepartment,
      requesterId: userSession.user.id,
      status: 'Pending',
    });

    await booking.save({ session });

    await session.commitTransaction();

    return NextResponse.json(
      {
        message: 'Booking created successfully',
        bookingId: booking.id,
      },
      { status: 201 }
    );
  } catch (error: any) {
    await session.abortTransaction();
    console.error('Create booking error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create booking' },
      { status: 500 }
    );
  } finally {
    session.endSession();
  }
}
