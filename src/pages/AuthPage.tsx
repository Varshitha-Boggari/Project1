import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { 
  Leaf, Mail, Lock, User, Phone, ArrowLeft, Loader2, KeyRound, Eye, EyeOff 
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { 
  validateEmail, 
  validatePassword, 
  validatePhone,
  validateUsername,
  getPasswordStrength 
} from "@/lib/validation";
import { cn } from "@/lib/utils";

type AuthMode = 'login' | 'signup' | 'otp-login' | 'forgot-password';
type OTPStep = 'email' | 'verify' | 'reset';

export default function AuthPage() {
  const navigate = useNavigate();
  const { 
    isAuthenticated, 
    isLoading,
    login,
    sendSignupOTP,
    verifySignupOTP,
    sendLoginOTP,
    verifyLoginOTP,
    sendForgotPasswordOTP,
    verifyForgotPasswordOTP,
    resetPassword,
    resendOTP,
  } = useAuth();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/profile');
    }
  }, [isAuthenticated, navigate]);

  // Form state
  const [authType, setAuthType] = useState<"customer" | "farmer">("customer");
  const [mode, setMode] = useState<AuthMode>("login");
  const [otpStep, setOtpStep] = useState<OTPStep>('email');
  
  // Input fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  
  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);

  // Countdown timer for resend
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Reset form when mode changes
  useEffect(() => {
    setErrors({});
    setFormError(null);
    setOtpCode("");
    setOtpStep('email');
  }, [mode]);

  // Password strength
  const passwordStrength = getPasswordStrength(password);

  // ============================================
  // VALIDATION
  // ============================================

  const validateLoginFormFields = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    const emailResult = validateEmail(email);
    if (!emailResult.isValid) newErrors.email = emailResult.error!;
    
    if (!password) newErrors.password = 'Password is required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateSignupFormFields = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    const emailResult = validateEmail(email);
    if (!emailResult.isValid) newErrors.email = emailResult.error!;
    
    const passwordResult = validatePassword(password);
    if (!passwordResult.isValid) newErrors.password = passwordResult.error!;
    
    if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    const usernameResult = validateUsername(username, true);
    if (!usernameResult.isValid) newErrors.username = usernameResult.error!
    
    if (phone) {
      const phoneResult = validatePhone(phone);
      if (!phoneResult.isValid) newErrors.phone = phoneResult.error!;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateEmailOnly = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    const emailResult = validateEmail(email);
    if (!emailResult.isValid) newErrors.email = emailResult.error!;
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ============================================
  // HANDLERS
  // ============================================

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validateLoginFormFields()) return;
    
    const result = await login({ email, password });
    if (result.success) {
      navigate('/');
    } else if (result.error) {
      setFormError(result.error);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateSignupFormFields()) return;
    
    const success = await sendSignupOTP({
      email,
      password,
      username,
      phone: phone || undefined,
      role: authType === 'farmer' ? 'farmer' : 'customer',
    });
    
    if (success) {
      setOtpStep('verify');
      setCountdown(60);
    }
  };

  const handleVerifySignupOTP = async () => {
    if (otpCode.length !== 6) {
      setErrors({ otp: 'Please enter a valid 6-digit OTP' });
      return;
    }
    
    const success = await verifySignupOTP({ email, otpCode });
    if (success) {
      if (authType === 'farmer') {
        // Farmer needs to complete onboarding after signup
        navigate('/farmer/onboarding');
        return;
      }
      // Redirect to login page after successful signup
      setMode('login');
      setOtpStep('email');
      setOtpCode('');
      setPassword('');
      setConfirmPassword('');
    }
  };

  const handleSendLoginOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateEmailOnly()) return;
    
    const success = await sendLoginOTP(email);
    if (success) {
      setOtpStep('verify');
      setCountdown(60);
    }
  };

  const handleVerifyLoginOTP = async () => {
    if (otpCode.length !== 6) {
      setErrors({ otp: 'Please enter a valid 6-digit OTP' });
      return;
    }
    
    const success = await verifyLoginOTP({ email, otpCode });
    if (success) {
      navigate('/');
    }
  };

  const handleSendForgotPasswordOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateEmailOnly()) return;
    
    const success = await sendForgotPasswordOTP(email);
    if (success) {
      setOtpStep('verify');
      setCountdown(60);
    }
  };

  const handleVerifyForgotPasswordOTP = async () => {
    if (otpCode.length !== 6) {
      setErrors({ otp: 'Please enter a valid 6-digit OTP' });
      return;
    }
    
    const success = await verifyForgotPasswordOTP({ email, otpCode });
    if (success) {
      setOtpStep('reset');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const passwordResult = validatePassword(newPassword);
    if (!passwordResult.isValid) {
      setErrors({ newPassword: passwordResult.error! });
      return;
    }
    
    const success = await resetPassword({ email, otpCode, newPassword });
    if (success) {
      setMode('login');
      setOtpStep('email');
      setNewPassword('');
      setOtpCode('');
    }
  };

  const handleResendOTP = async () => {
    if (countdown > 0) return;
    
    const purpose = mode === 'signup' ? 'signup' : mode === 'otp-login' ? 'login' : 'forgot_password';
    const success = await resendOTP(email, purpose);
    if (success) {
      setCountdown(60);
    }
  };

  // ============================================
  // RENDER HELPERS
  // ============================================

  const renderPasswordStrength = () => {
    if (!password) return null;
    
    const colors = {
      weak: 'bg-red-500',
      fair: 'bg-orange-500',
      good: 'bg-yellow-500',
      strong: 'bg-green-500',
    };
    
    return (
      <div className="mt-2">
        <div className="flex gap-1 mb-1">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors",
                i <= passwordStrength.score ? colors[passwordStrength.strength] : "bg-muted"
              )}
            />
          ))}
        </div>
        <p className={cn(
          "text-xs",
          passwordStrength.strength === 'weak' && "text-red-500",
          passwordStrength.strength === 'fair' && "text-orange-500",
          passwordStrength.strength === 'good' && "text-yellow-600",
          passwordStrength.strength === 'strong' && "text-green-500",
        )}>
          Password strength: {passwordStrength.strength}
        </p>
      </div>
    );
  };

  const renderOTPInput = () => (
    <div className="space-y-4">
      <div className="flex flex-col items-center">
        <p className="text-sm text-muted-foreground mb-6 text-center">
          Enter the 6-digit code sent to <span className="font-medium text-foreground">{email}</span>
        </p>
        <InputOTP
          value={otpCode}
          onChange={setOtpCode}
          maxLength={6}
          containerClassName="justify-center gap-3"
        >
          <InputOTPGroup className="gap-3">
            <InputOTPSlot index={0} />
            <InputOTPSlot index={1} />
            <InputOTPSlot index={2} />
            <InputOTPSlot index={3} />
            <InputOTPSlot index={4} />
            <InputOTPSlot index={5} />
          </InputOTPGroup>
        </InputOTP>
        {errors.otp && (
          <p className="text-sm text-destructive mt-4">{errors.otp}</p>
        )}
      </div>
      
      <div className="text-center">
        <button
          type="button"
          onClick={handleResendOTP}
          disabled={countdown > 0 || isLoading}
          className={cn(
            "text-sm",
            countdown > 0 ? "text-muted-foreground" : "text-primary hover:underline"
          )}
        >
          {countdown > 0 ? `Resend OTP in ${countdown}s` : "Resend OTP"}
        </button>
      </div>
    </div>
  );

  // ============================================
  // MAIN RENDER
  // ============================================

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center gap-4 p-4 bg-card border-b border-border">
        <Link to="/">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="text-lg font-semibold text-foreground">
          {mode === 'login' && 'Sign In'}
          {mode === 'signup' && (otpStep === 'verify' ? 'Verify Email' : 'Sign Up')}
          {mode === 'otp-login' && (otpStep === 'verify' ? 'Verify OTP' : 'Login with OTP')}
          {mode === 'forgot-password' && (
            otpStep === 'email' ? 'Forgot Password' : 
            otpStep === 'verify' ? 'Verify OTP' : 'Reset Password'
          )}
        </h1>
      </div>

      <div className="flex-1 flex items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center gap-2">
              <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center">
                <Leaf className="h-7 w-7 text-primary-foreground" />
              </div>
              <span className="text-2xl font-bold text-foreground">
                Farm<span className="text-primary">2</span>Home
              </span>
            </Link>
            <p className="text-muted-foreground mt-4">
              {mode === 'login' && "Welcome back! Sign in to continue"}
              {mode === 'signup' && otpStep === 'email' && "Create an account to get started"}
              {mode === 'signup' && otpStep === 'verify' && "Verify your email to complete registration"}
              {mode === 'otp-login' && otpStep === 'email' && "Login using OTP sent to your email"}
              {mode === 'otp-login' && otpStep === 'verify' && "Enter OTP to complete login"}
              {mode === 'forgot-password' && otpStep === 'email' && "Enter your email to reset password"}
              {mode === 'forgot-password' && otpStep === 'verify' && "Enter OTP to verify your identity"}
              {mode === 'forgot-password' && otpStep === 'reset' && "Create a new password"}
            </p>
          </div>

          {/* Auth Type Tabs (only for login/signup) */}
          {(mode === 'login' || (mode === 'signup' && otpStep === 'email')) && (
            <Tabs
              value={authType}
              onValueChange={(v) => setAuthType(v as "customer" | "farmer")}
              className="mb-6"
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="customer">Customer</TabsTrigger>
                <TabsTrigger value="farmer">Farmer</TabsTrigger>
              </TabsList>
            </Tabs>
          )}

          {/* Auth Form */}
          <Card className="p-6">
            {/* LOGIN FORM */}
            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      type="email"
                      placeholder="Enter your email"
                      className={cn("pl-12", errors.email && "border-destructive")}
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); setFormError(null); }}
                    />
                  </div>
                  {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      className={cn("pl-12 pr-12", errors.password && "border-destructive")}
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); setFormError(null); }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                  {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
                </div>

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setMode('otp-login')}
                    className="text-sm text-primary hover:underline"
                  >
                    Login with OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('forgot-password')}
                    className="text-sm text-primary hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>

                {formError && (
                  <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                    <p className="text-sm text-destructive font-medium">{formError}</p>
                  </div>
                )}

                <Button type="submit" variant="hero" className="w-full" size="lg" disabled={isLoading}>
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Sign In'}
                </Button>
              </form>
            )}

            {/* SIGNUP FORM - EMAIL STEP */}
            {mode === 'signup' && otpStep === 'email' && (
              <form onSubmit={handleSignup} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Username</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="Choose a username"
                      className={cn("pl-12", errors.username && "border-destructive")}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                  </div>
                  {errors.username && <p className="text-sm text-destructive">{errors.username}</p>}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      type="email"
                      placeholder="Enter your email"
                      className={cn("pl-12", errors.email && "border-destructive")}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Phone Number (Optional)</label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      type="tel"
                      placeholder="Enter your phone number"
                      className={cn("pl-12", errors.phone && "border-destructive")}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Create a password"
                      className={cn("pl-12 pr-12", errors.password && "border-destructive")}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                  {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
                  {renderPasswordStrength()}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Confirm Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Confirm your password"
                      className={cn("pl-12", errors.confirmPassword && "border-destructive")}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                  {errors.confirmPassword && <p className="text-sm text-destructive">{errors.confirmPassword}</p>}
                </div>

                <Button type="submit" variant="hero" className="w-full" size="lg" disabled={isLoading}>
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Continue'}
                </Button>
              </form>
            )}

            {/* SIGNUP OTP VERIFICATION */}
            {mode === 'signup' && otpStep === 'verify' && (
              <div className="space-y-6">
                {renderOTPInput()}
                <Button 
                  onClick={handleVerifySignupOTP} 
                  variant="hero" 
                  className="w-full" 
                  size="lg" 
                  disabled={isLoading || otpCode.length !== 6}
                >
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Verify & Create Account'}
                </Button>
                <button
                  type="button"
                  onClick={() => setOtpStep('email')}
                  className="w-full text-sm text-muted-foreground hover:text-foreground"
                >
                  ← Back to signup
                </button>
              </div>
            )}

            {/* OTP LOGIN - EMAIL STEP */}
            {mode === 'otp-login' && otpStep === 'email' && (
              <form onSubmit={handleSendLoginOTP} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      type="email"
                      placeholder="Enter your email"
                      className={cn("pl-12", errors.email && "border-destructive")}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
                </div>

                <Button type="submit" variant="hero" className="w-full" size="lg" disabled={isLoading}>
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
                    <>
                      <KeyRound className="h-5 w-5 mr-2" />
                      Send OTP
                    </>
                  )}
                </Button>

                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="w-full text-sm text-muted-foreground hover:text-foreground"
                >
                  ← Back to password login
                </button>
              </form>
            )}

            {/* OTP LOGIN - VERIFY STEP */}
            {mode === 'otp-login' && otpStep === 'verify' && (
              <div className="space-y-6">
                {renderOTPInput()}
                <Button 
                  onClick={handleVerifyLoginOTP} 
                  variant="hero" 
                  className="w-full" 
                  size="lg" 
                  disabled={isLoading || otpCode.length !== 6}
                >
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Verify & Login'}
                </Button>
                <button
                  type="button"
                  onClick={() => setOtpStep('email')}
                  className="w-full text-sm text-muted-foreground hover:text-foreground"
                >
                  ← Back
                </button>
              </div>
            )}

            {/* FORGOT PASSWORD - EMAIL STEP */}
            {mode === 'forgot-password' && otpStep === 'email' && (
              <form onSubmit={handleSendForgotPasswordOTP} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      type="email"
                      placeholder="Enter your email"
                      className={cn("pl-12", errors.email && "border-destructive")}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
                </div>

                <Button type="submit" variant="hero" className="w-full" size="lg" disabled={isLoading}>
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Send Reset OTP'}
                </Button>

                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="w-full text-sm text-muted-foreground hover:text-foreground"
                >
                  ← Back to login
                </button>
              </form>
            )}

            {/* FORGOT PASSWORD - VERIFY STEP */}
            {mode === 'forgot-password' && otpStep === 'verify' && (
              <div className="space-y-6">
                {renderOTPInput()}
                <Button 
                  onClick={handleVerifyForgotPasswordOTP} 
                  variant="hero" 
                  className="w-full" 
                  size="lg" 
                  disabled={isLoading || otpCode.length !== 6}
                >
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Verify OTP'}
                </Button>
                <button
                  type="button"
                  onClick={() => setOtpStep('email')}
                  className="w-full text-sm text-muted-foreground hover:text-foreground"
                >
                  ← Back
                </button>
              </div>
            )}

            {/* FORGOT PASSWORD - RESET STEP */}
            {mode === 'forgot-password' && otpStep === 'reset' && (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter new password"
                      className={cn("pl-12 pr-12", errors.newPassword && "border-destructive")}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                  {errors.newPassword && <p className="text-sm text-destructive">{errors.newPassword}</p>}
                </div>

                <Button type="submit" variant="hero" className="w-full" size="lg" disabled={isLoading}>
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Reset Password'}
                </Button>
              </form>
            )}

            {/* Toggle Login/Signup */}
            {(mode === 'login' || (mode === 'signup' && otpStep === 'email')) && (
              <div className="mt-6 text-center">
                <p className="text-sm text-muted-foreground">
                  {mode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
                  <button
                    type="button"
                    onClick={() => setMode(mode === "login" ? "signup" : "login")}
                    className="text-primary font-medium hover:underline"
                  >
                    {mode === "login" ? "Sign Up" : "Sign In"}
                  </button>
                </p>
              </div>
            )}
          </Card>

          {/* Social Login - Only show for login */}
          {mode === 'login' && (
            <div className="mt-6">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">
                    Or continue with
                  </span>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4">
                <Button variant="outline" className="w-full" disabled>
                  <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24">
                    <path
                      fill="currentColor"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="currentColor"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="currentColor"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="currentColor"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Google
                </Button>
                <Button variant="outline" className="w-full" disabled>
                  <svg className="h-5 w-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.879V14.89h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.989C18.343 21.129 22 16.99 22 12c0-5.523-4.477-10-10-10z" />
                  </svg>
                  Facebook
                </Button>
              </div>
              <p className="text-xs text-center text-muted-foreground mt-4">
                Social login coming soon
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
