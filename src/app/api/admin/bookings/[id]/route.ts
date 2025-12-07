// app/api/admin/bookings/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import connectDB from '@/lib/db';
import { getBookingModel } from '@/models/Booking';
import { authOptions } from '@/lib/auth';

const adminUpdateSchema = z.object({
  status: z.enum(['Pending', 'Approved', 'Rejected', 'Cancelled']).optional(),
  hodApproved: z.boolean().optional(),
  photographerAssigned: z.string().optional(),
  videographerAssigned: z.string().optional(),
  editorAssigned: z.string().optional(),
  adminReason: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Await params
    const { id } = await params;

    const body = await req.json();
    const validation = adminUpdateSchema.safeParse(body);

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

    // Update booking with admin fields
    Object.assign(booking, validation.data);
    await booking.save();

    return NextResponse.json(
      { message: 'Booking updated successfully', booking },
      { status: 200 }
    );
  } catch (error) {
    console.error('Admin update booking error:', error);
    return NextResponse.json(
      { error: 'Failed to update booking' },
      { status: 500 }
    );
  }
}
