// app/booking/pdf-preview/[id]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { use } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Download, Edit, Loader2, Eye } from 'lucide-react';

export default function PDFPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id } = use(params);
  const [booking, setBooking] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    fetchBooking();
  }, [id]);

  const fetchBooking = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get(`/api/bookings/${id}`);
      setBooking(response.data.booking);
    } catch (error: any) {
      toast.error('Failed to fetch booking');
      router.push('/dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const response = await fetch(`/api/bookings/pdf?id=${id}&download=true`);
      
      if (!response.ok) throw new Error('Failed to download PDF');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Booking-${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('PDF downloaded successfully');
    } catch (error) {
      toast.error('Failed to download PDF');
    } finally {
      setIsDownloading(false);
    }
  };

  // const handleEdit = () => {
  //   router.push(`/booking/edit/${id}`);
  // };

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

  return (
    <div className="container mx-auto py-8 px-6 max-w-5xl space-y-6">
      {/* Header */}
      <div>
        <Button
          variant="ghost"
          onClick={() => router.push('/dashboard')}
          className="gap-2 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Button>
        <h1 className="text-3xl font-bold">PDF Preview</h1>
        <p className="text-muted-foreground mt-1">
          Review your booking confirmation
        </p>
      </div>

      {/* Booking Info Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{booking.eventName}</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">ID: {booking.id}</p>
            </div>
            <Badge variant={booking.status === 'Approved' ? 'default' : 'secondary'}>
              {booking.status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <span className="text-sm text-muted-foreground">Event Date</span>
            <p className="font-semibold">{booking.eventDate}</p>
          </div>
          <div>
            <span className="text-sm text-muted-foreground">Time</span>
            <p className="font-semibold">{booking.eventStartTime} - {booking.eventEndTime}</p>
          </div>
          <div>
            <span className="text-sm text-muted-foreground">Duration</span>
            <p className="font-semibold">{booking.durationInHours} hour(s)</p>
          </div>
        </CardContent>
      </Card>

      {/* PDF Viewer */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            PDF Preview
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="border rounded-lg overflow-hidden bg-muted">
            <iframe
              src={`/api/bookings/pdf?id=${id}`}
              className="w-full h-[800px]"
              title="PDF Preview"
            />
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button onClick={handleDownload} disabled={isDownloading} size="lg" className="gap-2">
              {isDownloading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Downloading...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  Download PDF
                </>
              )}
            </Button>
            
            {/* <Button variant="outline" onClick={handleEdit} size="lg" className="gap-2">
              <Edit className="h-4 w-4" />
              Edit Booking
            </Button> */}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
