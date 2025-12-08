// app/admin/bookings/[id]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { use } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Loader2,
  ArrowLeft,
  CheckCircle,
  XCircle,
  Ban,
  FileText,
  Calendar,
  Eye,
} from 'lucide-react';
import { format } from 'date-fns';

export default function AdminBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { id } = use(params);
  const { data: session, status } = useSession();
  const [booking, setBooking] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal states
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  // Form states
  const [photographerAssigned, setPhotographerAssigned] = useState('');
  const [videographerAssigned, setVideographerAssigned] = useState('');
  const [editorAssigned, setEditorAssigned] = useState('');
  const [reasonForNotApproaval, setAdminReason] = useState('');

  useEffect(() => {
    if (status === 'authenticated') {
      if (session?.user?.role !== 'admin') {
        toast.error('Access denied');
        router.push('/dashboard');
        return;
      }
      fetchBooking();
    }
  }, [status, session, router, id]);

  const fetchBooking = async () => {
    try {
      const response = await axios.get(`/api/bookings/${id}`);
      const bookingData = response.data.booking;
      setBooking(bookingData);
      setPhotographerAssigned(bookingData.photographerAssigned || '');
      setVideographerAssigned(bookingData.videographerAssigned || '');
      setEditorAssigned(bookingData.editorAssigned || '');
      setAdminReason(bookingData.reasonForNotApproaval || '');
    } catch (error: any) {
      toast.error('Failed to fetch booking', {
        description: error.response?.data?.error || 'Please try again',
      });
      router.push('/admin/bookings');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async () => {
    setIsSubmitting(true);
    try {
      await axios.patch(`/api/admin/bookings/${id}`, {
        status: 'Approved',
        photographerAssigned,
        videographerAssigned,
        editorAssigned,
        reasonForNotApproaval,
      });
      toast.success('Booking approved successfully');
      setShowApproveModal(false);
      fetchBooking();
    } catch (error: any) {
      toast.error('Failed to approve booking', {
        description: error.response?.data?.error || 'Please try again',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!reasonForNotApproaval.trim()) {
      toast.error('Please provide a reason for rejection');
      return;
    }

    setIsSubmitting(true);
    try {
      await axios.patch(`/api/admin/bookings/${id}`, {
        status: 'Rejected',
        reasonForNotApproaval,
      });
      toast.success('Booking rejected');
      setShowRejectModal(false);
      fetchBooking();
    } catch (error: any) {
      toast.error('Failed to reject booking', {
        description: error.response?.data?.error || 'Please try again',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = async () => {
    setIsSubmitting(true);
    try {
      await axios.post(`/api/bookings/${id}/cancel`);
      toast.success('Booking cancelled');
      setShowCancelModal(false);
      fetchBooking();
    } catch (error: any) {
      toast.error('Failed to cancel booking', {
        description: error.response?.data?.error || 'Please try again',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleViewPdf = () => {
    // Open PDF preview in new tab
    const pdfUrl = `/booking/pdf-preview/${id}`;
    window.open(pdfUrl, '_blank', 'noopener,noreferrer');
  };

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

  if (status === 'loading' || isLoading) {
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
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Button
            variant="ghost"
            onClick={() => router.push('/admin/bookings')}
            className="gap-2 mb-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Bookings
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">Booking Details</h1>
        </div>

        <div className="flex gap-2">
          {/* PDF Preview Button */}
          <Button
            variant="outline"
            onClick={handleViewPdf}
            className="gap-2"
            title="View booking confirmation PDF"
          >
            <Eye className="h-4 w-4" />
            View PDF
          </Button>

          {/* Action Buttons */}
          {booking.status === 'Pending' && (
            <>
              <Button
                onClick={() => setShowApproveModal(true)}
                className="gap-2"
              >
                <CheckCircle className="h-4 w-4" />
                Approve
              </Button>
              <Button
                variant="destructive"
                onClick={() => setShowRejectModal(true)}
                className="gap-2"
              >
                <XCircle className="h-4 w-4" />
                Reject
              </Button>
            </>
          )}

          {(booking.status === 'Approved' || booking.status === 'Pending') && (
            <Button
              variant="outline"
              onClick={() => setShowCancelModal(true)}
              className="gap-2"
            >
              <Ban className="h-4 w-4" />
              Cancel
            </Button>
          )}
        </div>
      </div>

      {/* Booking Info */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Booking Information
            </CardTitle>
            <Badge className={getStatusColor(booking.status)}>
              {booking.status}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">ID: {booking.id}</p>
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
                  {format(new Date(booking.createdAt), 'PPP')}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Duration:</span>
                <p className="font-medium">{booking.durationInHours} hour(s)</p>
              </div>
            </div>
          </div>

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
        </CardContent>
      </Card>

      {/* Assignment Section (if approved) */}
      {booking.status === 'Approved' && (
        <Card>
          <CardHeader>
            <CardTitle>Assignment Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {booking.photographerAssigned && (
              <div>
                <span className="text-muted-foreground">Photographer:</span>
                <p className="font-medium">{booking.photographerAssigned}</p>
              </div>
            )}
            {booking.videographerAssigned && (
              <div>
                <span className="text-muted-foreground">Videographer:</span>
                <p className="font-medium">{booking.videographerAssigned}</p>
              </div>
            )}
            {booking.editorAssigned && (
              <div>
                <span className="text-muted-foreground">Editor:</span>
                <p className="font-medium">{booking.editorAssigned}</p>
              </div>
            )}
            {booking.reasonForNotApproaval && (
              <div>
                <span className="text-muted-foreground">Admin Note:</span>
                <p className="font-medium">{booking.reasonForNotApproaval}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Approve Modal */}
      <Dialog open={showApproveModal} onOpenChange={setShowApproveModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Approve Booking</DialogTitle>
            <DialogDescription>
              Assign staff and approve this booking request
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {booking.requirements.photography && (
              <div className="space-y-2">
                <Label htmlFor="photographer">Photographer</Label>
                <Input
                  id="photographer"
                  placeholder="Enter photographer name"
                  value={photographerAssigned}
                  onChange={(e) => setPhotographerAssigned(e.target.value)}
                />
              </div>
            )}
            {booking.requirements.videography && (
              <div className="space-y-2">
                <Label htmlFor="videographer">Videographer</Label>
                <Input
                  id="videographer"
                  placeholder="Enter videographer name"
                  value={videographerAssigned}
                  onChange={(e) => setVideographerAssigned(e.target.value)}
                />
              </div>
            )}
            {(booking.requirements.editingHighlights ||
              booking.requirements.editingFull) && (
              <div className="space-y-2">
                <Label htmlFor="editor">Editor</Label>
                <Input
                  id="editor"
                  placeholder="Enter editor name"
                  value={editorAssigned}
                  onChange={(e) => setEditorAssigned(e.target.value)}
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="adminNote">Admin Note (Optional)</Label>
              <Textarea
                id="adminNote"
                placeholder="Add any notes..."
                value={reasonForNotApproaval}
                onChange={(e) => setAdminReason(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowApproveModal(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button onClick={handleApprove} disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Approving...
                </>
              ) : (
                'Approve Booking'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Modal */}
      <Dialog open={showRejectModal} onOpenChange={setShowRejectModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Reject Booking</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this booking
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="rejectReason">
                Reason for Rejection <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="rejectReason"
                placeholder="Explain why this booking is being rejected..."
                value={reasonForNotApproaval}
                onChange={(e) => setAdminReason(e.target.value)}
                rows={4}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowRejectModal(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Rejecting...
                </>
              ) : (
                'Reject Booking'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Modal */}
      <Dialog open={showCancelModal} onOpenChange={setShowCancelModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Booking</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this booking? This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCancelModal(false)}
              disabled={isSubmitting}
            >
              No, Keep It
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancel}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Cancelling...
                </>
              ) : (
                'Yes, Cancel'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
