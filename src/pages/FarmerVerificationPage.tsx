/**
 * FarmerVerificationPage
 * Upload Aadhar, PAN, live camera photo + set location for farmer verification
 * Mobile-first responsive design
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera, MapPin, FileText, Upload, Check, X, Loader2,
  RefreshCw, AlertCircle, Clock, Shield, ChevronLeft, Eye,
  CameraOff, LocateFixed, Trash2, SwitchCamera,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import {
  getDocuments,
  uploadDocument,
  uploadCameraPhoto,
  updateFarmerLocation,
  submitDocumentsForVerification,
  removeDocument,
  type DocumentsResponse,
  type VerificationDoc,
} from '@/services/farmer';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// ============================================
// STATUS BADGE COMPONENT
// ============================================

function DocStatusBadge({ status }: { status?: VerificationDoc['status'] }) {
  if (!status) return <Badge variant="outline" className="text-[10px] px-1.5">Not uploaded</Badge>;

  const config = {
    pending: { label: 'Pending Review', className: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200', icon: Clock },
    approved: { label: 'Approved', className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200', icon: Check },
    rejected: { label: 'Rejected', className: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200', icon: X },
  };
  const c = config[status];
  return (
    <Badge className={cn('text-[10px] px-1.5 gap-0.5', c.className)}>
      <c.icon className="h-2.5 w-2.5" /> {c.label}
    </Badge>
  );
}

// ============================================
// CAMERA CAPTURE COMPONENT
// ============================================

function CameraCapture({
  onCapture,
  onClose,
}: {
  onCapture: (base64: string) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string>('');
  const [ready, setReady] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');

  const startCamera = useCallback(async (facing: 'user' | 'environment') => {
    // Stop any existing stream
    stream?.getTracks().forEach((t) => t.stop());
    setReady(false);
    setError('');
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 640 } },
        audio: false,
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.onloadedmetadata = () => setReady(true);
      }
    } catch (err: any) {
      setError(
        err.name === 'NotAllowedError'
          ? 'Camera permission denied. Please allow camera access in your browser settings.'
          : 'Could not access camera. Please ensure your device has a camera.'
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    startCamera(facingMode);
    return () => {
      stream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleCamera = async () => {
    const newFacing = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(newFacing);
    await startCamera(newFacing);
  };

  const capture = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // Mirror the image if using front camera
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    stream?.getTracks().forEach((t) => t.stop());
    onCapture(dataUrl);
  };

  const stopCamera = () => {
    stream?.getTracks().forEach((t) => t.stop());
    onClose();
  };

  return (
    <div className="flex flex-col items-center gap-3">
      {error ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <CameraOff className="h-12 w-12 text-muted-foreground" />
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" size="sm" onClick={stopCamera}>Close</Button>
        </div>
      ) : (
        <>
          <div className="relative w-full max-w-[320px] aspect-square rounded-xl overflow-hidden bg-black">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={cn('w-full h-full object-cover', facingMode === 'user' && 'scale-x-[-1]')}
            />
            {!ready && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <Loader2 className="h-8 w-8 animate-spin text-white" />
              </div>
            )}
            {/* Face outline guide */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-48 h-56 rounded-full border-2 border-white/40 border-dashed" />
            </div>
            {/* Camera flip button */}
            <Button
              variant="secondary"
              size="icon"
              className="absolute top-2 right-2 h-8 w-8 rounded-full bg-black/40 hover:bg-black/60 text-white border-0"
              onClick={toggleCamera}
            >
              <SwitchCamera className="h-4 w-4" />
            </Button>
          </div>
          <canvas ref={canvasRef} className="hidden" />
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={stopCamera}>
              <X className="h-4 w-4 mr-1" /> Cancel
            </Button>
            <Button size="sm" onClick={capture} disabled={!ready}>
              <Camera className="h-4 w-4 mr-1" /> Capture
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

// ============================================
// MAIN PAGE COMPONENT
// ============================================

export default function FarmerVerificationPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [docs, setDocs] = useState<DocumentsResponse | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [locatingGPS, setLocatingGPS] = useState(false);

  const aadharInputRef = useRef<HTMLInputElement>(null);
  const panInputRef = useRef<HTMLInputElement>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  // ============================================
  // REDIRECTS
  // ============================================

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/auth');
    }
  }, [isAuthenticated, authLoading, navigate]);

  useEffect(() => {
    if (!authLoading && user) {
      if (user.role === 'customer') {
        navigate('/farmer/onboarding');
      } else if (user.role === 'admin') {
        navigate('/admin/dashboard');
      }
    }
  }, [user, authLoading, navigate]);

  // ============================================
  // FETCH DOCUMENTS
  // ============================================

  const fetchDocs = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getDocuments();
      
      // If no farmer record exists, redirect to onboarding
      if ((data as any).no_farmer_record) {
        navigate('/farmer/onboarding', { replace: true });
        return;
      }
      
      setDocs(data);

      // Don't redirect — let verified farmers view their documents
    } catch (err: any) {
      // If farmer profile doesn't exist yet, show empty state (not an error)
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('not found') || msg.includes('404')) {
        setDocs({
          verification_documents: {},
          location: { latitude: null, longitude: null, is_set: false },
          verification_status: 'incomplete',
          is_verified: false,
          checks: { aadhar: false, pan: false, photo: false, location: false },
        });
      } else {
        console.error('Failed to fetch documents:', err);
        toast.error('Failed to load verification status');
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (user?.role === 'farmer') {
      fetchDocs();
    }
  }, [user, fetchDocs]);

  // ============================================
  // HANDLERS
  // ============================================

  const handleFileUpload = async (file: File, docType: 'aadhar' | 'pan') => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File must be smaller than 5MB');
      return;
    }
    if (!file.type.startsWith('image/')) {
      toast.error('Only image files are allowed');
      return;
    }

    setUploading(docType);
    try {
      await uploadDocument(file, docType);
      toast.success(`${docType === 'aadhar' ? 'Aadhar' : 'PAN'} card uploaded`);
      await fetchDocs();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed';
      toast.error(msg);
    } finally {
      setUploading(null);
    }
  };

  const handleCameraCapture = async (base64: string) => {
    setCameraOpen(false);
    setUploading('photo');
    try {
      await uploadCameraPhoto(base64);
      toast.success('Live photo captured');
      await fetchDocs();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Photo upload failed';
      toast.error(msg);
    } finally {
      setUploading(null);
    }
  };

  const handleRemoveDocument = async (docType: 'aadhar' | 'pan' | 'photo') => {
    setRemoving(docType);
    try {
      await removeDocument(docType);
      toast.success(`${docType === 'aadhar' ? 'Aadhar' : docType === 'pan' ? 'PAN' : 'Photo'} removed`);
      await fetchDocs();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to remove document';
      toast.error(msg);
    } finally {
      setRemoving(null);
    }
  };

  const handleGetLocation = async () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }

    setLocatingGPS(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await updateFarmerLocation(position.coords.latitude, position.coords.longitude);
          toast.success('Location updated');
          await fetchDocs();
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Failed to update location';
          toast.error(msg);
        } finally {
          setLocatingGPS(false);
        }
      },
      (err) => {
        setLocatingGPS(false);
        if (err.code === err.PERMISSION_DENIED) {
          toast.error('Location permission denied. Please allow location access.');
        } else {
          toast.error('Failed to get location. Please try again.');
        }
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const handleSubmitForVerification = async () => {
    setSubmitting(true);
    try {
      const response = await submitDocumentsForVerification();
      if (response.success) {
        toast.success('Documents submitted for verification!');
        await fetchDocs();
      } else {
        toast.error(response.message || 'Submission failed');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Submission failed';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // ============================================
  // RENDER HELPERS
  // ============================================

  const canSubmit = docs?.checks.aadhar && docs?.checks.pan && docs?.checks.photo && docs?.checks.location;
  const allPending = docs?.verification_status === 'pending';
  const hasRejected = docs?.verification_status === 'rejected';
  const isIncomplete = docs?.verification_status === 'incomplete';

  const getDocEntry = (type: 'aadhar' | 'pan' | 'photo') =>
    docs?.verification_documents?.[type];

  const isDocRejected = (type: 'aadhar' | 'pan' | 'photo') =>
    getDocEntry(type)?.status === 'rejected';

  const isDocApproved = (type: 'aadhar' | 'pan' | 'photo') =>
    getDocEntry(type)?.status === 'approved';

  const canUploadDoc = (type: 'aadhar' | 'pan' | 'photo') =>
    !getDocEntry(type)?.url || isDocRejected(type);

  // ============================================
  // LOADING STATE
  // ============================================

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // ============================================
  // MAIN RENDER
  // ============================================

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="bg-card border-b border-border sticky top-0 z-40">
        <div className="container mx-auto px-3 sm:px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => navigate('/profile')}>
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-foreground">Document Verification</h1>
              <p className="text-[10px] sm:text-xs text-muted-foreground">Complete verification to access your dashboard</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 max-w-2xl space-y-4">

        {/* Verified Banner — link to dashboard */}
        {docs?.is_verified && docs?.verification_status === 'approved' && (
          <Card className="p-3 sm:p-4 border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20">
            <div className="flex items-start gap-2.5">
              <Shield className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-sm text-green-800 dark:text-green-200">Verified ✓</p>
                <p className="text-xs text-green-700 dark:text-green-300 mt-0.5">
                  Your documents are verified. You can view or re-upload below. Re-uploading will require admin re-verification.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="shrink-0 text-xs h-8 border-green-300 text-green-700 hover:bg-green-100 dark:border-green-700 dark:text-green-300 dark:hover:bg-green-900/40"
                onClick={() => navigate('/farmer/dashboard')}
              >
                Go to Dashboard
              </Button>
            </div>
          </Card>
        )}

        {/* Status Banner */}
        {allPending && (
          <Card className="p-3 sm:p-4 border-yellow-300 dark:border-yellow-700 bg-yellow-50 dark:bg-yellow-900/20">
            <div className="flex items-start gap-2.5">
              <Clock className="h-5 w-5 text-yellow-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-sm text-yellow-800 dark:text-yellow-200">Verification Pending</p>
                <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-0.5">
                  Your documents are under review. This usually takes 24-48 hours.
                </p>
              </div>
            </div>
          </Card>
        )}

        {hasRejected && (
          <Card className="p-3 sm:p-4 border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-sm text-red-800 dark:text-red-200">Documents Rejected</p>
                <p className="text-xs text-red-700 dark:text-red-300 mt-0.5">
                  Some of your documents were rejected. Please re-upload the rejected documents below.
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Progress Checklist */}
        <Card className="p-3 sm:p-4">
          <h2 className="font-semibold text-sm sm:text-base mb-3 flex items-center gap-2">
            <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-primary" /> Verification Checklist
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { key: 'aadhar', label: 'Aadhar Card', icon: FileText },
              { key: 'pan', label: 'PAN Card', icon: FileText },
              { key: 'photo', label: 'Live Photo', icon: Camera },
              { key: 'location', label: 'Location', icon: MapPin },
            ].map(({ key, label, icon: Icon }) => (
              <div
                key={key}
                className={cn(
                  'flex flex-col items-center gap-1 p-2.5 rounded-lg border text-center transition-colors',
                  docs?.checks[key as keyof typeof docs.checks]
                    ? 'border-green-300 bg-green-50 dark:border-green-700 dark:bg-green-900/20'
                    : 'border-border'
                )}
              >
                <div className={cn(
                  'w-7 h-7 rounded-full flex items-center justify-center',
                  docs?.checks[key as keyof typeof docs.checks]
                    ? 'bg-green-500 text-white'
                    : 'bg-muted text-muted-foreground'
                )}>
                  {docs?.checks[key as keyof typeof docs.checks] ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Icon className="h-3.5 w-3.5" />
                  )}
                </div>
                <span className="text-[10px] sm:text-xs font-medium">{label}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* ============================================
            AADHAR CARD
            ============================================ */}
        <Card className="p-3 sm:p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-blue-600" />
              <h3 className="font-medium text-sm">Aadhar Card</h3>
            </div>
            <DocStatusBadge status={getDocEntry('aadhar')?.status} />
          </div>

          {/* Hidden file input shared by upload & re-upload */}
          <input
            ref={aadharInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileUpload(file, 'aadhar');
              e.target.value = '';
            }}
          />

          {getDocEntry('aadhar')?.url && !isDocRejected('aadhar') ? (
            <div className="space-y-2">
              <div
                className="relative w-full aspect-[3/2] rounded-lg overflow-hidden bg-muted cursor-pointer"
                onClick={() => setPreviewUrl(getDocEntry('aadhar')!.url)}
              >
                <img
                  src={getDocEntry('aadhar')!.url}
                  alt="Aadhar Card"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors flex items-center justify-center">
                  <Eye className="h-6 w-6 text-white opacity-0 hover:opacity-100 drop-shadow" />
                </div>
              </div>
              {isDocApproved('aadhar') ? (
                <div className="space-y-2">
                  <p className="text-xs text-green-600 flex items-center gap-1">
                    <Check className="h-3 w-3" /> Verified
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 h-8 text-xs"
                      onClick={() => aadharInputRef.current?.click()}
                      disabled={!!uploading || !!removing}
                    >
                      {uploading === 'aadhar' ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <RefreshCw className="h-3 w-3 mr-1" />}
                      Re-upload
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs text-destructive hover:text-destructive"
                      onClick={() => handleRemoveDocument('aadhar')}
                      disabled={!!uploading || !!removing}
                    >
                      {removing === 'aadhar' ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Trash2 className="h-3 w-3 mr-1" />}
                      Remove
                    </Button>
                  </div>
                  <p className="text-[10px] text-amber-600 dark:text-amber-400">Re-uploading will require admin re-verification</p>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8 text-xs"
                    onClick={() => aadharInputRef.current?.click()}
                    disabled={!!uploading || !!removing}
                  >
                    {uploading === 'aadhar' ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <RefreshCw className="h-3 w-3 mr-1" />}
                    Re-upload
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs text-destructive hover:text-destructive"
                    onClick={() => handleRemoveDocument('aadhar')}
                    disabled={!!uploading || !!removing}
                  >
                    {removing === 'aadhar' ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Trash2 className="h-3 w-3 mr-1" />}
                    Remove
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {isDocRejected('aadhar') && (
                <div className="p-2 rounded bg-red-50 dark:bg-red-900/20 text-xs text-red-700 dark:text-red-300">
                  <strong>Reason:</strong> {getDocEntry('aadhar')?.rejection_reason || 'Document rejected'}
                </div>
              )}
              <Button
                variant="outline"
                className="w-full h-20 flex-col gap-1.5 border-dashed"
                onClick={() => aadharInputRef.current?.click()}
                disabled={!!uploading}
              >
                {uploading === 'aadhar' ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <Upload className="h-5 w-5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      {isDocRejected('aadhar') ? 'Re-upload Aadhar Card' : 'Upload Aadhar Card'}
                    </span>
                  </>
                )}
              </Button>
            </div>
          )}
        </Card>

        {/* ============================================
            PAN CARD
            ============================================ */}
        <Card className="p-3 sm:p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-orange-600" />
              <h3 className="font-medium text-sm">PAN Card</h3>
            </div>
            <DocStatusBadge status={getDocEntry('pan')?.status} />
          </div>

          {/* Hidden file input shared by upload & re-upload */}
          <input
            ref={panInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileUpload(file, 'pan');
              e.target.value = '';
            }}
          />

          {getDocEntry('pan')?.url && !isDocRejected('pan') ? (
            <div className="space-y-2">
              <div
                className="relative w-full aspect-[3/2] rounded-lg overflow-hidden bg-muted cursor-pointer"
                onClick={() => setPreviewUrl(getDocEntry('pan')!.url)}
              >
                <img
                  src={getDocEntry('pan')!.url}
                  alt="PAN Card"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors flex items-center justify-center">
                  <Eye className="h-6 w-6 text-white opacity-0 hover:opacity-100 drop-shadow" />
                </div>
              </div>
              {isDocApproved('pan') ? (
                <div className="space-y-2">
                  <p className="text-xs text-green-600 flex items-center gap-1">
                    <Check className="h-3 w-3" /> Verified
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 h-8 text-xs"
                      onClick={() => panInputRef.current?.click()}
                      disabled={!!uploading || !!removing}
                    >
                      {uploading === 'pan' ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <RefreshCw className="h-3 w-3 mr-1" />}
                      Re-upload
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs text-destructive hover:text-destructive"
                      onClick={() => handleRemoveDocument('pan')}
                      disabled={!!uploading || !!removing}
                    >
                      {removing === 'pan' ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Trash2 className="h-3 w-3 mr-1" />}
                      Remove
                    </Button>
                  </div>
                  <p className="text-[10px] text-amber-600 dark:text-amber-400">Re-uploading will require admin re-verification</p>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8 text-xs"
                    onClick={() => panInputRef.current?.click()}
                    disabled={!!uploading || !!removing}
                  >
                    {uploading === 'pan' ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <RefreshCw className="h-3 w-3 mr-1" />}
                    Re-upload
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs text-destructive hover:text-destructive"
                    onClick={() => handleRemoveDocument('pan')}
                    disabled={!!uploading || !!removing}
                  >
                    {removing === 'pan' ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Trash2 className="h-3 w-3 mr-1" />}
                    Remove
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {isDocRejected('pan') && (
                <div className="p-2 rounded bg-red-50 dark:bg-red-900/20 text-xs text-red-700 dark:text-red-300">
                  <strong>Reason:</strong> {getDocEntry('pan')?.rejection_reason || 'Document rejected'}
                </div>
              )}
              <Button
                variant="outline"
                className="w-full h-20 flex-col gap-1.5 border-dashed"
                onClick={() => panInputRef.current?.click()}
                disabled={!!uploading}
              >
                {uploading === 'pan' ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <Upload className="h-5 w-5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      {isDocRejected('pan') ? 'Re-upload PAN Card' : 'Upload PAN Card'}
                    </span>
                  </>
                )}
              </Button>
            </div>
          )}
        </Card>

        {/* ============================================
            LIVE PHOTO (Camera Only)
            ============================================ */}
        <Card className="p-3 sm:p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-purple-600" />
              <h3 className="font-medium text-sm">Live Photo</h3>
            </div>
            <DocStatusBadge status={getDocEntry('photo')?.status} />
          </div>

          {getDocEntry('photo')?.url && !isDocRejected('photo') ? (
            <div className="space-y-2">
              <div
                className="relative w-full max-w-[200px] mx-auto aspect-square rounded-xl overflow-hidden bg-muted cursor-pointer"
                onClick={() => setPreviewUrl(getDocEntry('photo')!.url)}
              >
                <img
                  src={getDocEntry('photo')!.url}
                  alt="Live Photo"
                  className="w-full h-full object-cover"
                />
              </div>
              {isDocApproved('photo') ? (
                <div className="space-y-2">
                  <p className="text-xs text-green-600 flex items-center justify-center gap-1">
                    <Check className="h-3 w-3" /> Verified
                  </p>
                  <div className="flex gap-2 justify-center">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => setCameraOpen(true)}
                      disabled={!!uploading || !!removing}
                    >
                      <Camera className="h-3 w-3 mr-1" /> Retake
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs text-destructive hover:text-destructive"
                      onClick={() => handleRemoveDocument('photo')}
                      disabled={!!uploading || !!removing}
                    >
                      {removing === 'photo' ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Trash2 className="h-3 w-3 mr-1" />}
                      Remove
                    </Button>
                  </div>
                  <p className="text-[10px] text-amber-600 dark:text-amber-400 text-center">Re-uploading will require admin re-verification</p>
                </div>
              ) : (
                <div className="flex gap-2 justify-center">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => setCameraOpen(true)}
                    disabled={!!uploading || !!removing}
                  >
                    <Camera className="h-3 w-3 mr-1" /> Retake
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs text-destructive hover:text-destructive"
                    onClick={() => handleRemoveDocument('photo')}
                    disabled={!!uploading || !!removing}
                  >
                    {removing === 'photo' ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Trash2 className="h-3 w-3 mr-1" />}
                    Remove
                  </Button>
                </div>
              )}
            </div>
          ) : cameraOpen ? (
            <div className="space-y-2">
              {isDocRejected('photo') && (
                <div className="p-2 rounded bg-red-50 dark:bg-red-900/20 text-xs text-red-700 dark:text-red-300 mb-2">
                  <strong>Reason:</strong> {getDocEntry('photo')?.rejection_reason || 'Photo rejected'}
                </div>
              )}
              <CameraCapture
                onCapture={handleCameraCapture}
                onClose={() => setCameraOpen(false)}
              />
            </div>
          ) : (
            <div className="space-y-2">
              {isDocRejected('photo') && (
                <div className="p-2 rounded bg-red-50 dark:bg-red-900/20 text-xs text-red-700 dark:text-red-300">
                  <strong>Reason:</strong> {getDocEntry('photo')?.rejection_reason || 'Photo rejected'}
                </div>
              )}
              {uploading === 'photo' ? (
                <div className="w-full h-20 flex items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="w-full h-20 flex-col gap-1.5 border-dashed"
                  onClick={() => setCameraOpen(true)}
                  disabled={!!uploading}
                >
                  <Camera className="h-5 w-5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    {isDocRejected('photo') ? 'Retake Live Photo' : 'Take Live Photo'}
                  </span>
                  <span className="text-[10px] text-muted-foreground/70">Camera only - no file upload</span>
                </Button>
              )}
            </div>
          )}
        </Card>

        {/* ============================================
            LOCATION
            ============================================ */}
        <Card className="p-3 sm:p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-green-600" />
              <h3 className="font-medium text-sm">Farm Location</h3>
            </div>
            {docs?.checks.location ? (
              <Badge className="text-[10px] px-1.5 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200 gap-0.5">
                <Check className="h-2.5 w-2.5" /> Set
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[10px] px-1.5">Not set</Badge>
            )}
          </div>

          {docs?.location.is_set ? (
            <div className="space-y-2">
              <div className="p-2.5 rounded-lg bg-green-50 dark:bg-green-900/20 text-sm">
                <p className="text-xs text-green-700 dark:text-green-300 flex items-center gap-1.5">
                  <LocateFixed className="h-3.5 w-3.5" />
                  Lat: {docs.location.latitude?.toFixed(6)}, Lng: {docs.location.longitude?.toFixed(6)}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs h-8"
                onClick={handleGetLocation}
                disabled={locatingGPS}
              >
                <RefreshCw className={cn('h-3 w-3 mr-1', locatingGPS && 'animate-spin')} />
                Update Location
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              className="w-full h-16 flex-col gap-1.5 border-dashed"
              onClick={handleGetLocation}
              disabled={locatingGPS}
            >
              {locatingGPS ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <LocateFixed className="h-5 w-5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Get Current Location</span>
                </>
              )}
            </Button>
          )}
        </Card>

        {/* ============================================
            SUBMIT BUTTON
            ============================================ */}
        {(isIncomplete || hasRejected) && (
          <Button
            className="w-full h-11 sm:h-12 text-sm sm:text-base font-semibold"
            disabled={!canSubmit || submitting}
            onClick={handleSubmitForVerification}
          >
            {submitting ? (
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
            ) : (
              <Shield className="h-5 w-5 mr-2" />
            )}
            {hasRejected ? 'Resubmit for Verification' : 'Submit for Verification'}
          </Button>
        )}

        {!canSubmit && (isIncomplete || hasRejected) && (
          <p className="text-center text-xs text-muted-foreground">
            Complete all 4 items above to submit for verification
          </p>
        )}
      </div>

      {/* ============================================
          IMAGE PREVIEW DIALOG
          ============================================ */}
      <Dialog open={!!previewUrl} onOpenChange={() => setPreviewUrl(null)}>
        <DialogContent className="max-w-lg p-2 sm:p-4">
          <DialogHeader>
            <DialogTitle className="text-sm">Document Preview</DialogTitle>
          </DialogHeader>
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Document Preview"
              className="w-full rounded-lg"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
