// app/api/bookings/[id]/edit/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import connectDB from '@/lib/db';
import { getBookingModel } from '@/models/Booking';
import { authOptions } from '@/lib/auth';

const updateBookingSchema = z.object({
  eventName: z.string().min(1).optional(),
  eventDate: z.string().optional(),
  eventTime: z.string().optional(),
  speakersName: z.string().optional(),
  speakersDesignation: z.string().optional(),
  awarenessEvent: z.string().optional(),
  requirements: z
    .object({
      photography: z.boolean(),
      videography: z.boolean(),
      editingHighlights: z.boolean(),
      editingFull: z.boolean(),
    })
    .optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  permissionForSocialMedia: z.boolean().optional(),
  copyrightRestrictions: z.string().optional(),
  requesterName: z.string().optional(),
  requesterDepartment: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Await params
    const { id } = await params;

    const body = await req.json();
    const validation = updateBookingSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.message },
        { status: 400 }
      );
    }

    await connectDB();

    const Booking = getBookingModel();
    const booking = await Booking.findOne({ id });

    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    // Check if user owns this booking
    if (booking.requesterId.toString() !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Only allow editing if status is Pending
    if (booking.status !== 'Pending') {
      return NextResponse.json(
        { error: 'Cannot edit booking that is not pending' },
        { status: 400 }
      );
    }

    // Update booking
    Object.assign(booking, validation.data);
    await booking.save();

    return NextResponse.json(
      { message: 'Booking updated successfully', booking },
      { status: 200 }
    );
  } catch (error) {
    console.error('Update booking error:', error);
    return NextResponse.json(
      { error: 'Failed to update booking' },
      { status: 500 }
    );
  }
}
