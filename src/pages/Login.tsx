import pulseLogo from '@/assets/pulse-logo.png.asset.json';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, User, Boxes, BarChart3, ShieldCheck, Settings } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { setCurrentRole } from '@/lib/roles';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';

// Brand palette taken from the supplied landing page reference (scoped to this page).
const brand = {
  bg: '#00434f',
  shape: '#145c66',
  gold: '#f6ae0b',
  teal: '#7fd3df',
  ink: '#004450',
};

const features = [
  { icon: Boxes, label: ['Connected', 'Operations'] },
  { icon: BarChart3, label: ['Greater', 'Visibility'] },
  { icon: ShieldCheck, label: ['Stronger', 'Governance'] },
  { icon: Settings, label: ['Higher', 'Efficiency'] },
];

const GoogleIcon = () => (
  <svg viewBox="0 0 48 48" className="h-8 w-8" aria-hidden>
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

const Login = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');

  const [isSignUp, setIsSignUp] = useState(false);

  const handleLogin = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const email = userId.trim();
    if (!email || !password) { toast({ title: 'Enter your email and password', variant: 'destructive' }); return; }
    setIsLoading(true);
    if (isSignUp) {
      const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
      setIsLoading(false);
      if (error) { toast({ title: 'Sign up failed', description: error.message, variant: 'destructive' }); return; }
      toast({ title: 'Check your email', description: 'Confirm your address, then sign in.' });
      setIsSignUp(false);
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setIsLoading(false);
    if (error) { toast({ title: 'Sign in failed', description: error.message, variant: 'destructive' }); return; }
    setCurrentRole('ADMIN');
    toast({ title: 'Login Successful', description: 'Welcome to Pulse' });
    navigate('/');
  };

  const handleGoogle = async () => {
    const result = await lovable.auth.signInWithOAuth('google', { redirect_uri: window.location.origin });
    if (result.error) { toast({ title: 'Google sign-in failed', description: result.error.message, variant: 'destructive' }); return; }
    if (!result.redirected) { setCurrentRole('ADMIN'); navigate('/'); }
  };

  const handleForgot = async () => {
    const email = userId.trim();
    if (!email) { toast({ title: 'Enter your email first' }); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    toast(error ? { title: 'Could not send reset email', description: error.message, variant: 'destructive' } : { title: 'Reset link sent', description: 'Check your email.' });
  };

  return (
    <div
      className="relative min-h-screen overflow-hidden"
      style={{ backgroundColor: brand.bg, fontFamily: "'Montserrat', 'IBM Plex Sans', sans-serif" }}
    >
      {/* Large background "e" shape */}
      <svg
        className="pointer-events-none absolute left-[33%] top-[30%] hidden h-[75%] lg:block"
        viewBox="0 0 600 640"
        aria-hidden
      >
        <path
          fill={brand.shape}
          d="M560 40 C420 -10 180 60 70 230 C-30 390 20 560 170 620 C320 680 500 600 560 520 L470 430 C420 500 330 540 250 520 C170 500 150 420 200 330 C260 220 380 150 470 160 L380 300 L420 340 Z"
        />
      </svg>

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1600px] flex-col px-6 py-8 sm:px-12 lg:px-20 lg:py-12">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <span className="text-4xl font-extrabold tracking-tight sm:text-5xl" style={{ color: brand.gold }}>
            renvion
          </span>
          <span className="hidden text-lg tracking-wider sm:block" style={{ color: brand.teal }}>
            ENVIRO<span style={{ color: brand.gold }}>OS</span> PLATFORM
          </span>
        </div>

        <div className="flex flex-1 flex-col items-center gap-10 py-10 lg:flex-row lg:items-center lg:justify-between">
          {/* Left branding */}
          <div className="hidden max-w-xl lg:block">
            <div className="mb-4 h-1 w-20" style={{ backgroundColor: brand.gold }} />
            <h1 className="text-7xl font-extrabold leading-none tracking-tight xl:text-8xl">
              <span className="text-white">enviro</span>
              <span style={{ color: brand.gold }}>OS</span>
            </h1>
            <p className="mt-6 text-3xl leading-snug text-white">
              The Operating System for
              <br />
              Environmental Intelligence
            </p>
            <p className="mt-8 max-w-md text-lg leading-relaxed" style={{ color: brand.teal }}>
              A unified digital platform to plan, manage and optimise environmental infrastructure and operations.
            </p>
            <div className="mt-12 flex gap-10">
              {features.map(({ icon: Icon, label }) => (
                <div key={label[0]} className="flex flex-col items-center text-center" style={{ color: brand.teal }}>
                  <Icon className="h-12 w-12 text-white" strokeWidth={1.5} />
                  <span className="mt-2 text-sm leading-tight">
                    {label[0]}
                    <br />
                    {label[1]}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Sign-in card */}
          <div className="w-full max-w-xl rounded-2xl bg-white px-8 py-8 shadow-2xl sm:px-14">
            <p className="text-2xl text-slate-600">Welcome to</p>
            <img src={pulseLogo.url} alt="Pulse" className="mt-2 h-20 w-auto" />
            <p className="mt-3 text-lg text-slate-600">Healthy Assets. Higher Availability.</p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div className="relative">
                <User className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
                <input
                  aria-label="Email"
                  type="email"
                  placeholder="Email"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  className="h-14 w-full rounded-md border-2 border-slate-200 pl-12 pr-4 text-base text-slate-800 outline-none focus:border-[#004450]"
                />
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
                <input
                  aria-label="Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-14 w-full rounded-md border-2 border-slate-200 pl-12 pr-12 text-base text-slate-800 outline-none focus:border-[#004450]"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              <div className="text-right">
                <button type="button" onClick={handleForgot} className="text-base hover:underline" style={{ color: brand.ink }}>
                  Forgot password?
                </button>
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="h-14 w-full rounded-md text-lg font-semibold text-white disabled:opacity-70"
                style={{ backgroundColor: brand.ink }}
              >
                {isLoading ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}
              </button>
              <button type="button" onClick={() => setIsSignUp(v => !v)} className="w-full text-center text-sm hover:underline" style={{ color: brand.ink }}>
                {isSignUp ? 'Already have an account? Sign in' : 'New here? Create an account'}
              </button>
            </form>

            <div className="my-5 flex items-center gap-6">
              <div className="h-0.5 flex-1 bg-slate-200" />
              <span className="font-semibold text-slate-600">Or</span>
              <div className="h-0.5 flex-1 bg-slate-200" />
            </div>

            <button
              type="button"
              onClick={handleGoogle}
              className="flex w-full items-center justify-center gap-4 rounded-md border-2 border-slate-200 py-3 hover:bg-slate-50"
            >
              <GoogleIcon />
              <span className="text-left">
                <span className="block text-xl font-bold" style={{ color: brand.ink }}>Continue with Google</span>
                <span className="block text-sm text-slate-600">Sign in with your Renvion account</span>
              </span>
            </button>

            <p className="mt-6 flex items-center justify-center gap-1 text-center text-sm text-slate-600">
              <Lock className="h-4 w-4" /> Secured with 256-bit TLS · Every sign-in is audit-logged
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <span className="text-lg tracking-widest" style={{ color: brand.teal }}>
            POWERED BY <span style={{ color: brand.gold }}>RENVION</span>
          </span>
          <div className="flex items-center gap-6 text-xl" style={{ color: brand.teal }}>
            <span>Privacy</span>
            <span>|</span>
            <span>Terms</span>
            <span>|</span>
            <span>Support</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
