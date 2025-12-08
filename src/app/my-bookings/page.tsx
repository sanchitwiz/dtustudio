// app/dashboard/my-bookings/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import axios from 'axios';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Loader2,
  Calendar,
  Clock,
  Eye,
  XCircle,
  CheckCircle,
  Ban,
  FileText,
  Activity,
  TrendingUp,
  Download,
} from 'lucide-react';
import { format } from 'date-fns';

interface Booking {
  id: string;
  eventName: string;
  eventDate: string;
  eventTime: string;
  eventStartTime: string;
  eventEndTime: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
  requirements: {
    photography: boolean;
    videography: boolean;
    editingHighlights: boolean;
    editingFull: boolean;
  };
  createdAt: string;
  updatedAt: string;
  photographerAssigned?: string;
  videographerAssigned?: string;
  editorAssigned?: string;
  reasonForNotApproaval?: string;
  durationInHours: number;
}

interface ActivityLog {
  id: string;
  bookingId: string;
  eventName: string;
  action: string;
  timestamp: string;
  details?: string;
}

export default function MyBookingsPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0,
  });

  useEffect(() => {
    if (status === 'authenticated') {
      fetchUserBookings();
    }
  }, [status]);

  const fetchUserBookings = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get('/api/bookings/user');
      const userBookings = response.data.bookings || [];
      
      setBookings(userBookings);

      // Calculate stats
      setStats({
        total: userBookings.length,
        pending: userBookings.filter((b: Booking) => b.status === 'Pending').length,
        approved: userBookings.filter((b: Booking) => b.status === 'Approved').length,
        rejected: userBookings.filter((b: Booking) => b.status === 'Rejected').length,
        cancelled: userBookings.filter((b: Booking) => b.status === 'Cancelled').length,
      });

      // Generate activity log from bookings
      const activityLog: ActivityLog[] = [];
      userBookings.forEach((booking: Booking) => {
        // Booking created
        activityLog.push({
          id: `${booking.id}-created`,
          bookingId: booking.id,
          eventName: booking.eventName,
          action: 'Booking Created',
          timestamp: booking.createdAt,
          details: `Requested booking for ${booking.eventName}`,
        });

        // Status changes
        if (booking.status === 'Approved') {
          activityLog.push({
            id: `${booking.id}-approved`,
            bookingId: booking.id,
            eventName: booking.eventName,
            action: 'Booking Approved',
            timestamp: booking.updatedAt,
            details: `Booking approved by admin`,
          });
        } else if (booking.status === 'Rejected') {
          activityLog.push({
            id: `${booking.id}-rejected`,
            bookingId: booking.id,
            eventName: booking.eventName,
            action: 'Booking Rejected',
            timestamp: booking.updatedAt,
            details: booking.reasonForNotApproaval || 'Booking rejected by admin',
          });
        } else if (booking.status === 'Cancelled') {
          activityLog.push({
            id: `${booking.id}-cancelled`,
            bookingId: booking.id,
            eventName: booking.eventName,
            action: 'Booking Cancelled',
            timestamp: booking.updatedAt,
            details: 'Booking cancelled',
          });
        }
      });

      // Sort by timestamp (newest first)
      activityLog.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setActivities(activityLog.slice(0, 20)); // Show latest 20 activities
    } catch (error: any) {
      console.error('❌ Fetch bookings error:', error);
      toast.error('Failed to fetch bookings', {
        description: error.response?.data?.error || 'Please try again',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (!confirm('Are you sure you want to cancel this booking?')) {
      return;
    }

    try {
      await axios.post(`/api/bookings/${bookingId}/cancel`);
      toast.success('Booking cancelled successfully');
      fetchUserBookings(); // Refresh the list
    } catch (error: any) {
      toast.error('Failed to cancel booking', {
        description: error.response?.data?.error || 'Please try again',
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Approved':
        return 'bg-green-500 hover:bg-green-600';
      case 'Rejected':
        return 'bg-red-500 hover:bg-red-600';
      case 'Cancelled':
        return 'bg-gray-500 hover:bg-gray-600';
      default:
        return 'bg-yellow-500 hover:bg-yellow-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Approved':
        return <CheckCircle className="h-4 w-4" />;
      case 'Rejected':
        return <XCircle className="h-4 w-4" />;
      case 'Cancelled':
        return <Ban className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getActivityIcon = (action: string) => {
    if (action.includes('Created')) return <FileText className="h-4 w-4 text-blue-500" />;
    if (action.includes('Approved')) return <CheckCircle className="h-4 w-4 text-green-500" />;
    if (action.includes('Rejected')) return <XCircle className="h-4 w-4 text-red-500" />;
    if (action.includes('Cancelled')) return <Ban className="h-4 w-4 text-gray-500" />;
    return <Activity className="h-4 w-4 text-muted-foreground" />;
  };

  const filteredBookings = bookings.filter((booking) => {
    if (activeTab === 'all') return true;
    return booking.status.toLowerCase() === activeTab;
  });

  if (status === 'loading' || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Bookings & Activity</h1>
        <p className="text-muted-foreground">
          Track your booking requests and recent activities
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Bookings</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground mt-1">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pending}</div>
            <p className="text-xs text-muted-foreground mt-1">Awaiting approval</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approved</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.approved}</div>
            <p className="text-xs text-muted-foreground mt-1">Ready to go</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rejected</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.rejected}</div>
            <p className="text-xs text-muted-foreground mt-1">Not approved</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cancelled</CardTitle>
            <Ban className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.cancelled}</div>
            <p className="text-xs text-muted-foreground mt-1">Withdrawn</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs for Bookings and Activity */}
      <Tabs defaultValue="bookings" className="space-y-4">
        <TabsList>
          <TabsTrigger value="bookings" className="gap-2">
            <FileText className="h-4 w-4" />
            My Bookings
          </TabsTrigger>
          <TabsTrigger value="activity" className="gap-2">
            <Activity className="h-4 w-4" />
            Recent Activity
          </TabsTrigger>
        </TabsList>

        {/* Bookings Tab */}
        <TabsContent value="bookings" className="space-y-4">
          {/* Filter Tabs */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Booking Requests</CardTitle>
                  <CardDescription>View and manage your bookings</CardDescription>
                </div>
                <Button onClick={() => router.push('/dashboard')}>
                  <Calendar className="mr-2 h-4 w-4" />
                  New Booking
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Status Filter */}
              <div className="flex gap-2 mb-4 flex-wrap">
                <Button
                  variant={activeTab === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setActiveTab('all')}
                >
                  All ({stats.total})
                </Button>
                <Button
                  variant={activeTab === 'pending' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setActiveTab('pending')}
                >
                  Pending ({stats.pending})
                </Button>
                <Button
                  variant={activeTab === 'approved' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setActiveTab('approved')}
                >
                  Approved ({stats.approved})
                </Button>
                <Button
                  variant={activeTab === 'rejected' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setActiveTab('rejected')}
                >
                  Rejected ({stats.rejected})
                </Button>
                <Button
                  variant={activeTab === 'cancelled' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setActiveTab('cancelled')}
                >
                  Cancelled ({stats.cancelled})
                </Button>
              </div>

              {/* Bookings List */}
              <div className="space-y-4">
                {filteredBookings.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No bookings found</p>
                    {activeTab !== 'all' && (
                      <Button
                        variant="link"
                        onClick={() => setActiveTab('all')}
                        className="mt-2"
                      >
                        View all bookings
                      </Button>
                    )}
                  </div>
                ) : (
                  filteredBookings.map((booking) => (
                    <div
                      key={booking.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold">{booking.eventName}</h4>
                          <Badge className={`${getStatusColor(booking.status)} flex items-center gap-1`}>
                            {getStatusIcon(booking.status)}
                            {booking.status}
                          </Badge>
                        </div>

                        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(booking.eventDate), 'MMM dd, yyyy')}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {booking.eventStartTime} - {booking.eventEndTime}
                          </span>
                          <span>Duration: {booking.durationInHours}h</span>
                          <span>ID: {booking.id}</span>
                        </div>

                        {/* Services */}
                        <div className="flex gap-2 mt-2">
                          {booking.requirements.photography && (
                            <Badge variant="secondary" className="text-xs">📷 Photo</Badge>
                          )}
                          {booking.requirements.videography && (
                            <Badge variant="secondary" className="text-xs">🎥 Video</Badge>
                          )}
                          {booking.requirements.editingHighlights && (
                            <Badge variant="secondary" className="text-xs">✂️ Highlights</Badge>
                          )}
                          {booking.requirements.editingFull && (
                            <Badge variant="secondary" className="text-xs">🎬 Full Edit</Badge>
                          )}
                        </div>

                        {/* Assignment Info (if approved) */}
                        {booking.status === 'Approved' && (
                          <div className="mt-2 text-xs text-muted-foreground space-y-1">
                            {booking.photographerAssigned && (
                              <div>📷 Photographer: {booking.photographerAssigned}</div>
                            )}
                            {booking.videographerAssigned && (
                              <div>🎥 Videographer: {booking.videographerAssigned}</div>
                            )}
                            {booking.editorAssigned && (
                              <div>✂️ Editor: {booking.editorAssigned}</div>
                            )}
                          </div>
                        )}

                        {/* Rejection Reason */}
                        {booking.status === 'Rejected' && booking.reasonForNotApproaval && (
                          <div className="mt-2 text-xs text-red-600 bg-red-50 p-2 rounded">
                            <strong>Reason:</strong> {booking.reasonForNotApproaval}
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2 ml-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push(`/booking/pdf-preview/${booking.id}`)}
                          title="View PDF"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        
                        {booking.status === 'Pending' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleCancelBooking(booking.id)}
                            title="Cancel Booking"
                          >
                            <XCircle className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Activity Tab */}
        <TabsContent value="activity" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                <div>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>Your latest booking activities and updates</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {activities.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No activity yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {activities.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex gap-4 p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="mt-1">{getActivityIcon(activity.action)}</div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-medium text-sm">{activity.action}</h4>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(activity.timestamp), 'MMM dd, yyyy h:mm a')}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">{activity.eventName}</p>
                        {activity.details && (
                          <p className="text-xs text-muted-foreground mt-1">{activity.details}</p>
                        )}
                        <Button
                          variant="link"
                          size="sm"
                          className="h-auto p-0 mt-1 text-xs"
                          onClick={() => router.push(`/booking/pdf-preview/${activity.bookingId}`)}
                        >
                          View Details →
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
