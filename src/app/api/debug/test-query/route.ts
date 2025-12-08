// app/api/debug/test-query/route.ts
import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import { getBookingModel } from '@/models/Booking';

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const Booking = getBookingModel();

    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get('date') || '2025-12-08';

    // Test 1: Get ALL bookings
    const allBookings = await Booking.find({}).lean();
    
    // Test 2: Query with exact date
    const dateString = dateParam.split('T')[0];
    const exactDate = new Date(dateString + 'T00:00:00.000Z');
    
    const dateBookings = await Booking.find({
      eventDate: exactDate,
    }).lean();

    // Test 3: Check what dates actually exist
    const uniqueDates = [...new Set(allBookings.map((b: any) => 
      b.eventDate instanceof Date ? b.eventDate.toISOString() : String(b.eventDate)
    ))];

    return NextResponse.json({
      success: true,
      query: {
        input: dateParam,
        dateString,
        exactDateQueried: exactDate.toISOString(),
      },
      results: {
        totalBookings: allBookings.length,
        dateMatchedBookings: dateBookings.length,
      },
      allBookings: allBookings.map((b: any) => ({
        id: b.id,
        eventName: b.eventName,
        eventDate: b.eventDate,
        eventDateType: typeof b.eventDate,
        startSlot: b.startSlotIndex,
        duration: b.durationInHours,
        requirements: b.requirements,
      })),
      dateMatchedBookings: dateBookings.map((b: any) => ({
        id: b.id,
        eventName: b.eventName,
        eventDate: b.eventDate,
        startSlot: b.startSlotIndex,
        duration: b.durationInHours,
        requirements: b.requirements,
      })),
      uniqueDatesInDB: uniqueDates,
    });
  } catch (error: any) {
    console.error('Debug error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
