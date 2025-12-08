// app/preview/[id]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { use } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, ArrowLeft, Download, Edit, FileText } from 'lucide-react';
import { format } from 'date-fns';

export default function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params); // Unwrap the Promise with React.use()
  const [booking, setBooking] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchBooking();
  }, [id]);

  const fetchBooking = async () => {
    try {
      const response = await axios.get(`/api/bookings/${id}`);
      setBooking(response.data.booking);
    } catch (error: any) {
      toast.error('Failed to fetch booking', {
        description: error.response?.data?.error || 'Please try again',
      });
      router.push('/dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadPDF = () => {
    // TODO: Implement PDF download
    toast.info('PDF download feature coming soon!');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Booking not found</p>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Approved':
        return 'bg-green-500';
      case 'Rejected':
        return 'bg-red-500';
      case 'Cancelled':
        return 'bg-gray-500';
      default:
        return 'bg-yellow-500';
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => router.push('/dashboard')}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Button>

        <div className="flex gap-2">
          <Button variant="outline" onClick={handleDownloadPDF} className="gap-2">
            <Download className="h-4 w-4" />
            Download PDF
          </Button>
          {/* {booking.status === 'Pending' && (
            <Button
              variant="outline"
              onClick={() => router.push(`/booking/edit/${booking.id}`)}
              className="gap-2"
            >
              <Edit className="h-4 w-4" />
              Edit
            </Button>
          )} */}
        </div>
      </div>

      {/* Booking Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Booking Details
            </CardTitle>
            <Badge className={getStatusColor(booking.status)}>
              {booking.status}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Booking ID: {booking.id}
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Event Details */}
          <div>
            <h3 className="font-semibold mb-3">Event Information</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Event Name:</span>
                <p className="font-medium">{booking.eventName}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Event Date:</span>
                <p className="font-medium">{booking.eventDate}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Event Time:</span>
                <p className="font-medium">{booking.eventTime}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Booking Date:</span>
                <p className="font-medium">
                  {format(new Date(booking.bookingDate), 'MMM dd, yyyy')}
                </p>
              </div>
            </div>
          </div>

          {/* Speakers */}
          {(booking.speakersName || booking.speakersDesignation) && (
            <div>
              <h3 className="font-semibold mb-3">Speakers</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                {booking.speakersName && (
                  <div>
                    <span className="text-muted-foreground">Name:</span>
                    <p className="font-medium">{booking.speakersName}</p>
                  </div>
                )}
                {booking.speakersDesignation && (
                  <div>
                    <span className="text-muted-foreground">Designation:</span>
                    <p className="font-medium">{booking.speakersDesignation}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Services */}
          <div>
            <h3 className="font-semibold mb-3">Services Required</h3>
            <div className="flex flex-wrap gap-2">
              {booking.requirements.photography && (
                <Badge variant="secondary">Photography</Badge>
              )}
              {booking.requirements.videography && (
                <Badge variant="secondary">Videography</Badge>
              )}
              {booking.requirements.editingHighlights && (
                <Badge variant="secondary">Editing - Highlights</Badge>
              )}
              {booking.requirements.editingFull && (
                <Badge variant="secondary">Editing - Full</Badge>
              )}
            </div>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-semibold mb-3">Contact Information</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Email:</span>
                <p className="font-medium">{booking.contactEmail}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Phone:</span>
                <p className="font-medium">{booking.contactPhone}</p>
              </div>
            </div>
          </div>

          {/* Requester */}
          <div>
            <h3 className="font-semibold mb-3">Requester Details</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Name:</span>
                <p className="font-medium">{booking.requesterName}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Department:</span>
                <p className="font-medium">{booking.requesterDepartment}</p>
              </div>
            </div>
          </div>

          {/* Admin Info */}
          {booking.status !== 'Pending' && (
            <div>
              <h3 className="font-semibold mb-3">Admin Details</h3>
              <div className="space-y-2 text-sm">
                {booking.photographerAssigned && (
                  <div>
                    <span className="text-muted-foreground">
                      Photographer Assigned:
                    </span>
                    <p className="font-medium">{booking.photographerAssigned}</p>
                  </div>
                )}
                {booking.videographerAssigned && (
                  <div>
                    <span className="text-muted-foreground">
                      Videographer Assigned:
                    </span>
                    <p className="font-medium">{booking.videographerAssigned}</p>
                  </div>
                )}
                {booking.editorAssigned && (
                  <div>
                    <span className="text-muted-foreground">Editor Assigned:</span>
                    <p className="font-medium">{booking.editorAssigned}</p>
                  </div>
                )}
                {booking.adminReason && (
                  <div>
                    <span className="text-muted-foreground">Admin Note:</span>
                    <p className="font-medium">{booking.adminReason}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
