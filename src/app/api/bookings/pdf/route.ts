// app/api/bookings/pdf/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectDB from '@/lib/db';
import { getBookingModel } from '@/models/Booking';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const download = searchParams.get('download') === 'true';

    if (!id) {
      return NextResponse.json({ error: 'Booking ID is required' }, { status: 400 });
    }

    await connectDB();
    const Booking = getBookingModel();
    const booking = await Booking.findOne({ id });

    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    // Check authorization
    if (session.user.role !== 'admin' && booking.requesterEmail !== session.user.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Create PDF document
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]); // A4 size
    
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
    
    const { height } = page.getSize();
    let yPosition = height - 50;

    // Helper functions
    const drawText = (text: string, x: number, y: number, options: any = {}) => {
      page.drawText(text, {
        x,
        y,
        size: options.size || 10,
        font: options.bold ? helveticaBold : helvetica,
        color: options.color || rgb(0, 0, 0),
        ...options,
      });
    };

    const drawCheckbox = (checked: boolean, x: number, y: number) => {
      page.drawRectangle({
        x,
        y,
        width: 12,
        height: 12,
        borderColor: rgb(0, 0, 0),
        borderWidth: 1,
      });
      
      if (checked) {
        drawText('X', x + 2, y + 1, { size: 10, bold: true });
      }
    };

    // HEADER
    drawText('DELHI TECHNOLOGICAL UNIVERSITY', 50, yPosition, { size: 14, bold: true });
    yPosition -= 20;
    drawText('DTU STUDIO - REQUISITION FORM FOR PHOTOGRAPHY/VIDEOGRAPHY/VIDEO EDITING', 50, yPosition, { size: 11, bold: true });
    yPosition -= 30;

    // 1. Event Name
    drawText('1. Name of the Event:', 50, yPosition, { bold: true });
    yPosition -= 15;
    drawText(booking.eventName || '', 70, yPosition);
    yPosition -= 25;

    // 2. Event Date & Time
    drawText('2. Event Date and Time:', 50, yPosition, { bold: true });
    yPosition -= 15;
    drawText(`${booking.eventDate} | ${booking.eventStartTime} - ${booking.eventEndTime}`, 70, yPosition);
    yPosition -= 25;

    // 3. Speakers
    drawText('3. Name(s) of the speakers:', 50, yPosition, { bold: true });
    yPosition -= 15;
    drawText(booking.speakersName || 'N/A', 70, yPosition);
    yPosition -= 25;

    // 4. Designation
    drawText('4. Designation of the speaker(s):', 50, yPosition, { bold: true });
    yPosition -= 15;
    drawText(booking.speakersDesignation || 'N/A', 70, yPosition);
    yPosition -= 25;

    // 5. Awareness Event
    drawText('5. If it is an Awareness Day Event:', 50, yPosition, { bold: true });
    yPosition -= 15;
    drawText(booking.awarenessEvent || 'N/A', 70, yPosition);
    yPosition -= 25;

    // 6. Requirements
    drawText('6. Requirements:', 50, yPosition, { bold: true });
    yPosition -= 20;
    
    drawCheckbox(booking.requirements?.photography || false, 70, yPosition);
    drawText('Photography', 90, yPosition);
    yPosition -= 18;
    
    drawCheckbox(booking.requirements?.videography || false, 70, yPosition);
    drawText('Videography', 90, yPosition);
    yPosition -= 18;
    
    drawCheckbox(booking.requirements?.editingHighlights || false, 70, yPosition);
    drawText('Video Editing - Highlights', 90, yPosition);
    yPosition -= 18;
    
    drawCheckbox(booking.requirements?.editingFull || false, 70, yPosition);
    drawText('Video Editing - Full', 90, yPosition);
    yPosition -= 25;

    // 7. Contact
    drawText('7. Contact Information:', 50, yPosition, { bold: true });
    yPosition -= 15;
    drawText(`${booking.contactEmail} / ${booking.contactPhone}`, 70, yPosition);
    yPosition -= 25;

    // 8. Social Media Permission
    drawText('8. Permission for social media usage:', 50, yPosition, { bold: true });
    yPosition -= 20;
    drawCheckbox(booking.permissionForSocialMedia === true, 70, yPosition);
    drawText('Yes', 90, yPosition);
    drawCheckbox(booking.permissionForSocialMedia === false, 130, yPosition);
    drawText('No', 150, yPosition);
    yPosition -= 25;

    // 9. Copyright
    drawText('9. Copyright restrictions:', 50, yPosition, { bold: true });
    yPosition -= 15;
    drawText(booking.copyrightRestrictions || 'None', 70, yPosition);
    yPosition -= 25;

    // 10. Requester
    drawText('10. Requester Information:', 50, yPosition, { bold: true });
    yPosition -= 15;
    drawText(`${booking.requesterName} - ${booking.requesterDepartment}`, 70, yPosition);
    yPosition -= 30;

    // Office use section
    page.drawLine({
      start: { x: 50, y: yPosition },
      end: { x: 545, y: yPosition },
      thickness: 1,
    });
    yPosition -= 20;

    drawText('FOR OFFICE USE ONLY', 50, yPosition, { bold: true, size: 11 });
    yPosition -= 25;

    drawText('Status:', 50, yPosition, { bold: true });
    yPosition -= 18;
    drawCheckbox(booking.status === 'Approved', 70, yPosition);
    drawText('Approved', 90, yPosition);
    drawCheckbox(booking.status === 'Rejected', 180, yPosition);
    drawText('Rejected', 200, yPosition);

    // Generate PDF bytes
    const pdfBytes = await pdfDoc.save();

    // Return PDF with appropriate headers
    return new NextResponse(pdfBytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': download 
          ? `attachment; filename="Booking-${id}.pdf"` 
          : `inline; filename="Booking-${id}.pdf"`,
      },
    });
  } catch (error: any) {
    console.error('PDF generation error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
