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
  reasonForNotApproaval: z.string().optional(), // Fixed typo from adminReason
});

// GET - Fetch single booking details
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;

    await connectDB();
    const Booking = getBookingModel();
    
    const booking = await Booking.findOne({ id })
      .populate('requesterId', 'email name')
      .lean();

    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    return NextResponse.json({ 
      success: true,
      booking 
    }, { status: 200 });
  } catch (error: any) {
    console.error('❌ Get booking error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch booking' },
      { status: 500 }
    );
  }
}

// PATCH - Admin update booking
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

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

    const previousStatus = booking.status;
    const newStatus = validation.data.status;

    console.log('🔄 Admin updating booking:', {
      id: booking.id,
      previousStatus,
      newStatus,
      updates: validation.data,
    });

    // Check if status is changing to Rejected or Cancelled
    const isBeingCancelled = 
      newStatus && 
      (newStatus === 'Rejected' || newStatus === 'Cancelled') &&
      previousStatus !== 'Rejected' && 
      previousStatus !== 'Cancelled';

    if (isBeingCancelled) {
      console.log('🚫 Booking is being cancelled/rejected - slots will be freed');
      console.log('  📅 Date:', booking.eventDate);
      console.log('  🕐 Slots:', booking.startSlotIndex, 'to', booking.startSlotIndex + booking.durationInHours - 1);
      console.log('  📷 Photography:', booking.requirements?.photography);
      console.log('  🎥 Videography:', booking.requirements?.videography);
    }

    // Update booking with admin fields
    Object.assign(booking, validation.data);
    
    // Set updatedAt timestamp
    booking.updatedAt = new Date();
    
    await booking.save();

    console.log('✅ Booking updated successfully:', {
      id: booking.id,
      newStatus: booking.status,
      slotsFreed: isBeingCancelled,
    });

    // Return success with slot availability info
    return NextResponse.json(
      { 
        success: true,
        message: isBeingCancelled 
          ? 'Booking cancelled - slots are now available for other bookings'
          : 'Booking updated successfully',
        booking: {
          id: booking.id,
          eventName: booking.eventName,
          eventDate: booking.eventDate,
          status: booking.status,
          startSlotIndex: booking.startSlotIndex,
          durationInHours: booking.durationInHours,
          requirements: booking.requirements,
          photographerAssigned: booking.photographerAssigned,
          videographerAssigned: booking.videographerAssigned,
          editorAssigned: booking.editorAssigned,
          hodApproved: booking.hodApproved,
          reasonForNotApproaval: booking.reasonForNotApproaval,
          updatedAt: booking.updatedAt,
        },
        slotsFreed: isBeingCancelled,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('❌ Admin update booking error:', error);
    return NextResponse.json(
      { error: 'Failed to update booking', message: error.message },
      { status: 500 }
    );
  }
}
