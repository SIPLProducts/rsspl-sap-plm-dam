import Swal from 'sweetalert2';
import { sapLogin } from '@/lib/sapLogin';
import { hasAccess } from '@/lib/roles';
import { navSections } from '@/components/layout/AppSidebar';
import { supabase } from '@/integrations/supabase/client';
import { ensureDemoAdminSession } from '@/lib/demoAdminSession';
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Wrench, Eye, EyeOff, Lock, User, ArrowRight, Shield, Globe, Zap, Zap as ZapIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { DEMO_ROLES, setCurrentRole, type RoleId } from '@/lib/roles';
import plantEngineer from '@/assets/plant-maintenance-1.png';
import plantGear from '@/assets/plant-gear.png';
import plantRefinery from '@/assets/plant-refinery.png';
import plantTechnician from '@/assets/plant-technician.png';
import plantRobotics from '@/assets/plant-robotics.png';
import plantGauges from '@/assets/plant-gauges.png';

// Particle component
const Particles = () => {
  const particles = useMemo(() => Array.from({ length: 35 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 3 + 1,
    duration: Math.random() * 8 + 6,
    delay: Math.random() * 5,
  })), []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-[hsl(200,100%,70%)]"
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size }}
          animate={{
            y: [0, -60, -120],
            x: [0, Math.random() * 30 - 15],
            opacity: [0, 0.6, 0],
            scale: [0, 1, 0.5],
          }}
          transition={{ duration: p.duration, repeat: Infinity, delay: p.delay, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
};

// Animated pipeline flow
const PipelineFlow = () => {
  const pipes = useMemo(() => [
    { x1: 0, y1: '25%', x2: '35%', y2: '25%', delay: 0 },
    { x1: '35%', y1: '25%', x2: '35%', y2: '55%', delay: 1.5 },
    { x1: '35%', y1: '55%', x2: '75%', y2: '55%', delay: 3 },
    { x1: '75%', y1: '55%', x2: '75%', y2: '30%', delay: 4.5 },
    { x1: '75%', y1: '30%', x2: '100%', y2: '30%', delay: 6 },
    { x1: '10%', y1: '75%', x2: '55%', y2: '75%', delay: 1 },
    { x1: '55%', y1: '75%', x2: '55%', y2: '45%', delay: 2.5 },
  ], []);

  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.12]">
      <defs>
        <linearGradient id="pipeGlow" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="hsl(200,100%,60%)" stopOpacity="0" />
          <stop offset="50%" stopColor="hsl(200,100%,70%)" stopOpacity="1" />
          <stop offset="100%" stopColor="hsl(200,100%,60%)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {pipes.map((pipe, i) => (
        <g key={i}>
          <line
            x1={pipe.x1} y1={pipe.y1} x2={pipe.x2} y2={pipe.y2}
            stroke="hsl(200,100%,60%)" strokeWidth="1" strokeOpacity="0.3"
          />
          {/* Junction nodes */}
          <circle cx={pipe.x1} cy={pipe.y1} r="3" fill="hsl(200,100%,60%)" opacity="0.4" />
          <circle cx={pipe.x2} cy={pipe.y2} r="3" fill="hsl(200,100%,60%)" opacity="0.4" />
        </g>
      ))}
      {/* Animated flow dots */}
      {pipes.map((pipe, i) => (
        <motion.circle
          key={`dot-${i}`}
          r="2.5"
          fill="hsl(200,100%,80%)"
          filter="url(#glow)"
          initial={{ cx: pipe.x1, cy: pipe.y1, opacity: 0 }}
          animate={{
            cx: [pipe.x1, pipe.x2],
            cy: [pipe.y1, pipe.y2],
            opacity: [0, 1, 1, 0],
          }}
          transition={{ duration: 2.5, repeat: Infinity, delay: pipe.delay, ease: 'easeInOut', repeatDelay: 3 }}
        />
      ))}
      <defs>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
};

const firstAllowedScreen = () => {
  if (hasAccess('/dashboard')) return '/';
  const urls = navSections.flatMap(sec => sec.items.flatMap(i => i.children?.length ? i.children.map(c => c.url) : [i.url]));
  return urls.find(u => hasAccess(u)) ?? '/';
};

const Login = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = useMemo(() => [
    { src: plantRefinery, label: 'Industrial Plant Systems' },
    { src: plantTechnician, label: 'Mobile Workforce' },
    { src: plantRobotics, label: 'Automated Maintenance' },
    { src: plantGauges, label: 'Precision Monitoring' },
  ], []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const [isSignUp, setIsSignUp] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = userId.trim();
    if (!email || !password) {
      Swal.fire({ icon: 'warning', title: 'Enter your User ID and password', confirmButtonColor: 'hsl(var(--primary))' });
      return;
    }
    if (isLoading) return;
    if (!email.includes('@') && !isSignUp) {
      setIsLoading(true);
      const res = await sapLogin(email, password);
      setIsLoading(false);
      if (!res.ok || !res.session) {
        await Swal.fire({ icon: 'error', title: 'Login failed', text: res.message, confirmButtonColor: 'hsl(var(--primary))' });
        return;
      }
      const sap = res.session;
      localStorage.setItem('sap_session', JSON.stringify(sap));
      localStorage.setItem('demo_session', '1');
      const admin = sap.roles.includes('ADMIN');
      setCurrentRole(admin ? 'ADMIN' : 'PLANNER');
      if (admin) await ensureDemoAdminSession(true).catch(() => false);
      else if (res.appSession) {
        const { error } = await supabase.auth.setSession(res.appSession);
        if (error) {
          await supabase.auth.signOut();
          await Swal.fire({ icon: 'warning', title: 'Limited sign-in', text: 'SAP sign-in succeeded, but the application session could not be started. User Management may be unavailable; please sign in again.', confirmButtonColor: 'hsl(var(--primary))' });
        }
      } else {
        // Never leave a previous Admin application session attached to a
        // non-admin SAP login when the limited session is unavailable.
        await supabase.auth.signOut();
      }
      const name = [sap.firstName, sap.lastName].filter(Boolean).join(' ') || sap.user;
      await Swal.fire({ icon: 'success', title: `Welcome, ${name}`, text: res.message || 'Login successful.', confirmButtonColor: 'hsl(var(--primary))' });
      navigate(firstAllowedScreen());
      return;
    }
    setIsLoading(true);
    if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { emailRedirectTo: window.location.origin },
      });
      setIsLoading(false);
      if (error) { toast.error('Sign up failed', { description: error.message }); return; }
      if (!data.session) {
        toast.info('Check your email', { description: 'Click the confirmation link, then sign in.' });
        setIsSignUp(false);
        return;
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setIsLoading(false);
      if (error) { toast.error('Sign in failed', { description: error.message }); return; }
    }
    setCurrentRole('ADMIN');
    toast.success('Login Successful', { description: 'Welcome to SAP Plant Maintenance' });
    navigate('/');
  };

  const handleDemoLogin = async (roleId: RoleId, roleName: string, _demoUserId: string) => {
    localStorage.removeItem('sap_session');
    localStorage.setItem('demo_session', '1');
    setCurrentRole(roleId);
    let savingUnavailable = false;
    if (roleId === 'ADMIN') {
      if (!(await ensureDemoAdminSession(true))) {
        savingUnavailable = true;
      }
    }
    if (savingUnavailable) {
      toast.warning(`Logged in as ${roleName}`, { description: 'Demo session started, but saving settings is unavailable because admin sign-in could not be started.' });
    } else {
      toast.success(`Logged in as ${roleName}`, { description: 'Demo session started' });
    }
    navigate('/');
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-[60%] relative overflow-hidden bg-[hsl(215,65%,20%)]">
        {/* Animated background */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-[hsl(215,65%,25%)] via-[hsl(215,65%,18%)] to-[hsl(220,70%,10%)]" />
          <motion.div
            className="absolute -top-32 -left-32 w-[500px] h-[500px] rounded-full bg-[hsl(200,100%,60%)] opacity-[0.07] blur-3xl"
            animate={{ scale: [1, 1.2, 1], x: [0, 30, 0], y: [0, -20, 0] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute bottom-0 right-0 w-[600px] h-[600px] rounded-full bg-[hsl(215,80%,55%)] opacity-[0.05] blur-3xl"
            animate={{ scale: [1.2, 1, 1.2], x: [0, -40, 0] }}
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
          />
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: 'linear-gradient(hsl(200,100%,80%) 1px, transparent 1px), linear-gradient(90deg, hsl(200,100%,80%) 1px, transparent 1px)',
            backgroundSize: '60px 60px',
          }} />
          {/* Particles */}
          <Particles />
          {/* Pipeline flow diagram */}
          <PipelineFlow />
        </div>

        <div className="relative z-10 flex flex-col justify-between w-full p-12">
          {/* Logo */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex items-center gap-3"
          >
            <div className="rounded-xl bg-card px-4 py-2 shadow-lg"><img src="/pulse-logo.png" alt="Pulse" className="h-10 w-auto" /></div>
          </motion.div>

          {/* Center content with images */}
          <div className="flex-1 flex flex-col justify-center max-w-md relative">
            {/* Floating gear image */}
            <motion.img
              src={plantGear}
              alt="Maintenance gear"
              className="absolute -right-32 -top-8 w-40 h-40 opacity-20 pointer-events-none"
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
            />

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
            >
              <h1 className="text-4xl xl:text-5xl font-extrabold text-white leading-tight tracking-tight">
                Intelligent
                <br />
                <span className="text-[hsl(200,100%,65%)]">Asset Management</span>
              </h1>
              <p className="mt-5 text-base text-white/55 leading-relaxed max-w-sm">
                Streamline maintenance operations with real-time SAP integration, predictive analytics, and mobile-first workflows.
              </p>
            </motion.div>

            {/* Sliding image carousel */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="mt-8 relative"
            >
              <motion.div
                className="relative rounded-2xl overflow-hidden border border-white/[0.08] bg-white/[0.03] backdrop-blur-sm p-4 h-72 w-full"
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              >
                {slides.map((slide, i) => (
                  <motion.img
                    key={i}
                    src={slide.src}
                    alt={slide.label}
                    className="absolute inset-0 w-full h-full object-contain p-6 mix-blend-lighten"
                    style={{ objectPosition: 'center center' }}
                    initial={false}
                    animate={{
                      opacity: currentSlide === i ? 0.8 : 0,
                      scale: currentSlide === i ? 1 : 1.05,
                    }}
                    transition={{ duration: 1.2, ease: 'easeInOut' }}
                  />
                ))}
                <div className="absolute inset-0 bg-gradient-to-t from-[hsl(215,65%,20%)] via-transparent to-transparent" />
                {/* Slide label */}
                <motion.div
                  className="absolute bottom-3 left-4 right-4 flex items-center justify-between"
                  key={currentSlide}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <span className="text-[11px] font-medium text-white/60">{slides[currentSlide].label}</span>
                  <div className="flex gap-1.5">
                    {slides.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setCurrentSlide(i)}
                        className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                          currentSlide === i ? 'bg-[hsl(200,100%,65%)] w-4' : 'bg-white/30'
                        }`}
                      />
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            </motion.div>

            {/* Feature cards */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="mt-6 grid grid-cols-1 gap-3"
            >
              {[
                { icon: Globe, label: 'Real-Time SAP Integration', desc: 'OData & RFC connectivity' },
                { icon: Shield, label: 'Enterprise Security', desc: 'Role-based access control' },
                { icon: Zap, label: 'Predictive Maintenance', desc: 'AI-powered analytics' },
              ].map((feat, i) => (
                <motion.div
                  key={feat.label}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.8 + i * 0.15 }}
                  whileHover={{ x: 6, transition: { duration: 0.2 } }}
                  className="flex items-center gap-4 rounded-xl bg-white/[0.04] border border-white/[0.06] px-4 py-3 cursor-default"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[hsl(200,100%,60%)]/10">
                    <feat.icon className="h-4 w-4 text-[hsl(200,100%,65%)]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white/90">{feat.label}</p>
                    <p className="text-[11px] text-white/40">{feat.desc}</p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>

          {/* Engineer image floating at bottom */}
          <motion.img
            src={plantEngineer}
            alt="Plant maintenance engineer"
            className="absolute bottom-0 right-8 h-[320px] object-contain opacity-25 pointer-events-none"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 0.25, x: 0 }}
            transition={{ duration: 1, delay: 1 }}
          />

          {/* Bottom */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2 }}
            className="text-[11px] text-white/30"
          >
            © {new Date().getFullYear()} SAP Plant Maintenance · Enterprise Edition
          </motion.div>
        </div>
      </div>

      {/* Divider line */}
      <div className="hidden lg:block w-px bg-gradient-to-b from-transparent via-border to-transparent" />

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center bg-background p-6 sm:p-10 relative overflow-hidden">
        {/* Subtle dashboard mockup overlay */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-[0.04]">
          {/* Mock chart bars */}
          <svg className="absolute top-12 right-8 w-64 h-40" viewBox="0 0 200 120">
            {[20, 55, 35, 70, 45, 80, 60, 90, 50, 75].map((h, i) => (
              <motion.rect
                key={i}
                x={i * 20}
                y={120 - h}
                width="14"
                rx="2"
                height={h}
                fill="hsl(215,80%,48%)"
                animate={{ height: [h, h * 0.6, h], y: [120 - h, 120 - h * 0.6, 120 - h] }}
                transition={{ duration: 3 + i * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 }}
              />
            ))}
          </svg>

          {/* Mock line chart */}
          <svg className="absolute bottom-20 left-6 w-72 h-32" viewBox="0 0 240 100">
            <motion.path
              d="M0,80 Q30,60 60,65 T120,40 T180,55 T240,25"
              fill="none"
              stroke="hsl(200,100%,50%)"
              strokeWidth="2"
              strokeDasharray="400"
              animate={{ strokeDashoffset: [400, 0, 0, 400] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.path
              d="M0,90 Q40,75 80,78 T160,50 T240,45"
              fill="none"
              stroke="hsl(215,80%,48%)"
              strokeWidth="1.5"
              strokeDasharray="400"
              animate={{ strokeDashoffset: [400, 0, 0, 400] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
            />
          </svg>

          {/* Mock donut chart */}
          <svg className="absolute top-1/3 left-10 w-28 h-28" viewBox="0 0 100 100">
            <motion.circle
              cx="50" cy="50" r="35"
              fill="none"
              stroke="hsl(215,80%,48%)"
              strokeWidth="8"
              strokeDasharray="110 110"
              strokeLinecap="round"
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '50px 50px' }}
            />
            <motion.circle
              cx="50" cy="50" r="25"
              fill="none"
              stroke="hsl(200,100%,50%)"
              strokeWidth="6"
              strokeDasharray="80 80"
              strokeLinecap="round"
              animate={{ rotate: [360, 0] }}
              transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '50px 50px' }}
            />
          </svg>

          {/* Mock data rows */}
          <div className="absolute bottom-40 right-12 space-y-2">
            {[75, 55, 90, 40, 65].map((w, i) => (
              <motion.div
                key={i}
                className="flex items-center gap-2"
                animate={{ opacity: [0.3, 0.8, 0.3] }}
                transition={{ duration: 2.5, repeat: Infinity, delay: i * 0.4 }}
              >
                <div className="w-3 h-3 rounded-sm bg-[hsl(215,80%,48%)]" />
                <div className="h-2 rounded-full bg-[hsl(215,80%,48%)]" style={{ width: w }} />
              </motion.div>
            ))}
          </div>

          {/* Mock KPI cards */}
          <div className="absolute top-16 left-1/3 flex gap-3">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="w-16 h-10 rounded-lg border border-[hsl(215,80%,48%)] bg-[hsl(215,80%,48%)]/5"
                animate={{ scale: [1, 1.05, 1], opacity: [0.5, 0.8, 0.5] }}
                transition={{ duration: 3, repeat: Infinity, delay: i * 0.7 }}
              />
            ))}
          </div>
        </div>

        {/* Background floating gear for mobile */}
        <motion.img
          src={plantGear}
          alt=""
          className="absolute -bottom-20 -right-20 w-64 h-64 opacity-[0.04] pointer-events-none lg:hidden"
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-sm relative z-10"
        >
          {/* Mobile logo + image */}
          <div className="flex lg:hidden items-center gap-3 mb-6">
            <img src="/pulse-logo.png" alt="Pulse" className="h-10 w-auto" />
          </div>

          {/* Mobile refinery banner */}
          <motion.div
            className="lg:hidden mb-6 rounded-xl overflow-hidden bg-muted/30 border border-border/50 p-3"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
          >
            <img src={plantRefinery} alt="Plant" className="w-full h-20 object-contain opacity-60" />
          </motion.div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground tracking-tight">Welcome back</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">Sign in to your SAP PM account</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="userId" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                User ID
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
                <Input
                  id="userId"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter your User ID"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  className="pl-10 h-11 bg-muted/30 border-border/60 focus:bg-background transition-colors"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 h-11 bg-muted/30 border-border/60 focus:bg-background transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/60 hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Checkbox id="remember" />
                <label htmlFor="remember" className="text-sm text-muted-foreground cursor-pointer">
                  Remember me
                </label>
              </div>
              <button type="button" className="text-sm font-medium text-primary hover:underline">
                Forgot password?
              </button>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 font-semibold text-sm shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 transition-all"
            >
              {isLoading ? (
                <motion.div
                  className="h-5 w-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                />
              ) : (
                <>
                  {isSignUp ? 'Create Account' : 'Sign In'}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            {isSignUp ? 'Already have an account?' : 'New here?'}{' '}
            <button type="button" onClick={() => setIsSignUp(!isSignUp)} className="font-medium text-primary hover:underline">
              {isSignUp ? 'Sign in' : 'Create an account'}
            </button>
          </p>

          {/* Quick Demo Login */}
          <div className="mt-6 pt-5 border-t border-border/40">
            <div className="flex items-center gap-2 mb-3">
              <ZapIcon className="h-3.5 w-3.5 text-primary" />
              <p className="text-[11px] font-bold uppercase tracking-wider text-foreground/80">Quick Demo Login</p>
              <span className="ml-auto text-[10px] text-muted-foreground/60">Client showcase</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {DEMO_ROLES.map((r) => {
                const Icon = r.icon;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleDemoLogin(r.id, r.name, r.demoUserId)}
                    className="group flex items-center gap-3 rounded-lg border border-border/60 bg-muted/20 hover:bg-muted/50 hover:border-primary/40 p-2.5 transition-all text-left"
                  >
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-md shrink-0"
                      style={{ backgroundColor: `${r.color}20`, color: r.color }}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-foreground leading-tight">{r.name}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{r.description}</p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-border/40">

            <p className="text-center text-xs text-muted-foreground/60">
              Secured by SAP Authentication Services
            </p>
            <div className="mt-3 flex items-center justify-center gap-4">
              <span className="text-[11px] text-muted-foreground/40">SAP ECC 6.0</span>
              <span className="w-1 h-1 rounded-full bg-muted-foreground/20" />
              <span className="text-[11px] text-muted-foreground/40">S/4HANA Ready</span>
              <span className="w-1 h-1 rounded-full bg-muted-foreground/20" />
              <span className="text-[11px] text-muted-foreground/40">v2.1.0</span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
