// app/change-password/page.tsx
'use client';

import { useState, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { toast } from 'sonner';

type FormData = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export default function ChangePasswordPage() {
  const router = useRouter();
  const { data: session, update } = useSession();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const isFirstTimeChange = session?.user?.mustChangePassword;

  // Password strength scoring
  const passwordScore = useMemo(() => {
    const pwd = formData.newPassword || '';
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (/[A-Z]/.test(pwd)) score += 1;
    if (/[a-z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
    return score; // 0..5
  }, [formData.newPassword]);

  const passwordStrengthLabel = useMemo(() => {
    if (passwordScore <= 1) return 'Very weak';
    if (passwordScore === 2) return 'Weak';
    if (passwordScore === 3) return 'Medium';
    if (passwordScore >= 4) return 'Strong';
    return 'Weak';
  }, [passwordScore]);

  const passwordStrengthColor = useMemo(() => {
    // returns tailwind classes for the bar
    if (passwordScore <= 1) return 'bg-red-500 w-1/5';
    if (passwordScore === 2) return 'bg-red-500 w-2/5';
    if (passwordScore === 3) return 'bg-yellow-400 w-3/5';
    if (passwordScore === 4) return 'bg-green-400 w-4/5';
    return 'bg-green-500 w-full';
  }, [passwordScore]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // quick client-side validation
    if (formData.newPassword !== formData.confirmPassword) {
      toast.error('Passwords do not match', { description: 'Please make sure the new password and confirmation match.' });
      return;
    }

    if (formData.newPassword.length < 8) {
      toast.error('Weak password', { description: 'Password must be at least 8 characters.' });
      return;
    }

    setIsLoading(true);

    try {
      const response = await axios.post('/api/auth/change-password', {
        currentPassword: !isFirstTimeChange ? formData.currentPassword : undefined,
        newPassword: formData.newPassword,
        confirmPassword: formData.confirmPassword,
      });

      if (response.data) {
        // Update session to reflect password change
        try {
          await update?.({ mustChangePassword: false } as any);
        } catch {
          // ignore update errors — still proceed
        }

        toast.success('Success', {
          description: 'Password changed successfully',
        });

        router.push('/dashboard');
        router.refresh();
      }
    } catch (error: any) {
      toast.error('Error', {
        description: error?.response?.data?.error || 'Failed to change password',
      });
    } finally {
      setIsLoading(false);
      // clear sensitive fields
      setFormData((prev) => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '' }));
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
    }
  };

  // small helper to render eye icons inline (no external icon lib required)
  const EyeIcon = ({ open }: { open?: boolean }) => (
    open ? (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ) : (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.94 17.94A10.06 10.06 0 0 1 12 19c-6 0-10-7-10-7a18.84 18.84 0 0 1 4.22-4.94" />
        <path d="M1 1l22 22" />
        <path d="M9.88 9.88A3 3 0 0 0 14.12 14.12" />
        <path d="M12 5c2.7 0 5.14.99 7.04 2.6" />
      </svg>
    )
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold">Change Password</CardTitle>
          <CardDescription>
            {isFirstTimeChange
              ? 'You must change your password before continuing'
              : 'Update your password'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isFirstTimeChange && (
              <div className="space-y-2 relative">
                <Label htmlFor="currentPassword">Current Password</Label>
                <div className="relative">
                  <Input
                    id="currentPassword"
                    type={showCurrent ? 'text' : 'password'}
                    value={formData.currentPassword}
                    onChange={(e) =>
                      setFormData({ ...formData, currentPassword: e.target.value })
                    }
                    required
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((s) => !s)}
                    aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-gray-100"
                  >
                    <EyeIcon open={showCurrent} />
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2 relative">
              <Label htmlFor="newPassword">New Password</Label>
              <div className="relative">
                <Input
                  id="newPassword"
                  type={showNew ? 'text' : 'password'}
                  value={formData.newPassword}
                  onChange={(e) =>
                    setFormData({ ...formData, newPassword: e.target.value })
                  }
                  required
                  disabled={isLoading}
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowNew((s) => !s)}
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-gray-100"
                >
                  <EyeIcon open={showNew} />
                </button>
              </div>

              {/* Strength meter */}
              <div className="mt-2">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Password strength</span>
                  <span className="font-medium text-sm">{passwordStrengthLabel}</span>
                </div>
                <div className="h-2 w-full bg-gray-200 rounded-full mt-1 overflow-hidden">
                  <div className={`h-full transition-all duration-200 ${passwordStrengthColor}`} />
                </div>
                <ul className="mt-2 text-[12px] text-gray-500 pl-4 list-disc">
                  <li>At least 8 characters</li>
                  <li>Mix uppercase, lowercase, numbers, and symbols for a strong password</li>
                </ul>
              </div>
            </div>

            <div className="space-y-2 relative">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  value={formData.confirmPassword}
                  onChange={(e) =>
                    setFormData({ ...formData, confirmPassword: e.target.value })
                  }
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((s) => !s)}
                  aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-gray-100"
                >
                  <EyeIcon open={showConfirm} />
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Changing Password...' : 'Change Password'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
