// app/api/admin/bookings/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import connectDB from '@/lib/db';
import { authOptions } from '@/lib/auth';
import { getBookingModel } from '@/models/Booking';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    // Check if user is admin
    if (!session?.user?.id || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await connectDB();
    
    // Get Booking model after DB connection
    const Booking = getBookingModel();

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const date = searchParams.get('date'); // Optional date filter

    // Build query
    const query: any = {};
    
    if (status && status !== 'all') {
      query.status = status;
    }

    if (date) {
      // Filter by specific date if provided
      const dateISOString = date.split('T')[0] + 'T00:00:00.000Z';
      query.eventDate = dateISOString;
    }

    console.log('📋 Admin fetching bookings with query:', query);

    // Fetch bookings
    const bookings = await Booking.find(query)
      .populate('requesterId', 'email name')
      .sort({ createdAt: -1 })
      .lean();

    console.log('✅ Found', bookings.length, 'bookings');

    return NextResponse.json({ 
      success: true,
      count: bookings.length,
      bookings: bookings.map((booking: any) => ({
        id: booking.id,
        eventName: booking.eventName,
        eventDate: booking.eventDate,
        eventStartTime: booking.eventStartTime,
        eventEndTime: booking.eventEndTime,
        startSlotIndex: booking.startSlotIndex,
        durationInHours: booking.durationInHours,
        
        speakersName: booking.speakersName,
        speakersDesignation: booking.speakersDesignation,
        awarenessEvent: booking.awarenessEvent,
        
        requirements: booking.requirements,
        
        contactEmail: booking.contactEmail,
        contactPhone: booking.contactPhone,
        
        permissionForSocialMedia: booking.permissionForSocialMedia,
        copyrightRestrictions: booking.copyrightRestrictions,
        
        requesterName: booking.requesterName,
        requesterDepartment: booking.requesterDepartment,
        requesterEmail: booking.requesterEmail,
        requesterId: booking.requesterId,
        
        hodApproved: booking.hodApproved,
        photographerAssigned: booking.photographerAssigned,
        videographerAssigned: booking.videographerAssigned,
        editorAssigned: booking.editorAssigned,
        
        status: booking.status,
        reasonForNotApproaval: booking.reasonForNotApproaval,
        
        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt,
      }))
    }, { status: 200 });
  } catch (error: any) {
    console.error('❌ Get all bookings error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch bookings',
        message: error.message 
      },
      { status: 500 }
    );
  }
}
