// app/api/pdf/generate/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
// import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { authOptions } from '@/lib/auth';
// import Booking from '@/models/Booking';
import connectDB  from '@/lib/db';
import { generatePDF } from '@/lib/utils/pdf-generator';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import { getBookingModel } from '@/models/Booking';

// Inside the POST function:
const Booking = getBookingModel();

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { bookingId } = await req.json();

    console.log("we are at the api call of pdf geenrate   -    ",bookingId);

    if (!bookingId) {
      return NextResponse.json(
        { error: 'Booking ID is required' },
        { status: 400 }
      );
    }

    await connectDB();

    const booking = await Booking.findOne({ id: bookingId });

    if (!booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    // Check authorization
    if (session.user.role !== 'admin' && booking.requesterEmail !== session.user.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    // Generate PDF
    const pdfBuffer = await generatePDF(booking.toObject());

    // Save PDF to public folder
    const pdfDir = join(process.cwd(), 'public', 'pdfs');
    
    // Create directory if it doesn't exist
    if (!existsSync(pdfDir)) {
      await mkdir(pdfDir, { recursive: true });
    }

    const filename = `booking-${bookingId}-${Date.now()}.pdf`;
    const filepath = join(pdfDir, filename);
    
    await writeFile(filepath, pdfBuffer);

    // Update booking with PDF URL
    const pdfUrl = `/pdfs/${filename}`;
    booking.pdfUrl = pdfUrl;
    await booking.save();

    return NextResponse.json({
      success: true,
      pdfUrl,
      filename
    });
  } catch (error: any) {
    console.error('PDF generation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate PDF' },
      { status: 500 }
    );
  }
}
