import {
  AlertTriangle, Zap, Target, TrendingUp, Shield, Smartphone, Bot,
  Wrench, Package, DollarSign, BarChart3, Clock, CheckCircle2,
  Layers, Globe, Database, Brain, ArrowRight, ArrowDown, Users, Monitor,
  Factory, FileText, Settings, Gauge, CalendarCheck, Cog,
  ChevronRight, Star, Lightbulb, Award, ArrowRightCircle,
} from 'lucide-react';
import preventiveFlowImg from '@/assets/pm-preventive-flow.png';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';

/* ------------------------------------------------------------------ */
/*  Section 1 — Industry Challenges                                    */
/* ------------------------------------------------------------------ */
const challenges = [
  { icon: AlertTriangle, title: 'Frequent Breakdowns', desc: 'Unplanned machine failures disrupting production schedules' },
  { icon: Monitor, title: 'No Real-Time Visibility', desc: 'Lack of live equipment health monitoring across plants' },
  { icon: FileText, title: 'Manual Tracking', desc: 'Maintenance still tracked via Excel sheets and paper logs' },
  { icon: Clock, title: 'High Downtime', desc: 'Extended production stoppages costing revenue every hour' },
  { icon: Package, title: 'Poor Spare Parts Planning', desc: 'Overstocking or stockouts due to no consumption analytics' },
  { icon: Brain, title: 'No Predictive Insights', desc: 'Reactive approach with zero predictive maintenance capability' },
];

const impacts = [
  'Production losses worth lakhs per hour of downtime',
  'Increased maintenance cost by 30-40%',
  'Poor asset lifecycle management & premature replacements',
];

/* ------------------------------------------------------------------ */
/*  Section 2 — Vision                                                 */
/* ------------------------------------------------------------------ */
const visionGoals = [
  'Zero unplanned breakdowns',
  'Increase equipment lifespan',
  'Reduce maintenance cost by 20-30%',
  'Improve production uptime to 95%+',
];

const pillars = [
  { icon: Wrench, label: 'SAP Plant Maintenance' },
  { icon: Globe, label: 'Web-Based Portal' },
  { icon: Gauge, label: 'Real-Time Monitoring' },
  { icon: Bot, label: 'AI-Driven Insights' },
  { icon: Smartphone, label: 'Mobile Execution' },
];

/* ------------------------------------------------------------------ */
/*  Section 3 — Architecture                                           */
/* ------------------------------------------------------------------ */
const archLayers = [
  {
    icon: Globe, title: 'Web Application', color: 'bg-primary/10 text-primary',
    items: ['Equipment dashboard', 'Breakdown reporting', 'Maintenance planning', 'Mobile technician interface'],
  },
  {
    icon: Layers, title: 'Integration Layer', color: 'bg-accent/10 text-accent',
    items: ['Node.js middleware', 'SAP NWRFC SDK', 'Secure API gateway', 'Real-time event bus'],
  },
  {
    icon: Database, title: 'SAP S/4HANA / ECC', color: 'bg-warning/10 text-warning',
    items: ['Equipment master (IE01–IE03)', 'Maintenance notifications (IW21)', 'Maintenance orders (IW31)', 'Cost tracking (KOB1)'],
  },
  {
    icon: BarChart3, title: 'Analytics Layer', color: 'bg-success/10 text-success',
    items: ['Maintenance KPIs', 'Downtime analysis', 'Predictive insights', 'Executive dashboards'],
  },
];

/* ------------------------------------------------------------------ */
/*  Section 4 — Process Flow                                           */
/* ------------------------------------------------------------------ */
const breakdownPhases = [
  {
    phase: 'Detection & Reporting',
    color: 'from-destructive/80 to-destructive/60',
    badgeColor: 'bg-destructive text-destructive-foreground',
    steps: [
      { num: 1, label: 'Equipment Breakdown / Request', icon: AlertTriangle, tcode: 'IW21' },
      { num: 2, label: 'Notification Creation', icon: FileText, tcode: 'IW22' },
    ],
  },
  {
    phase: 'Planning & Preparation',
    color: 'from-primary/80 to-primary/60',
    badgeColor: 'bg-primary text-primary-foreground',
    steps: [
      { num: 3, label: 'Order Generation', icon: Wrench, tcode: 'IW31' },
      { num: 4, label: 'Planning & Resource Allocation', icon: CalendarCheck, tcode: 'IW32' },
      { num: 5, label: 'Spare Parts Reservation', icon: Package, tcode: 'MIGO' },
    ],
  },
  {
    phase: 'Execution',
    color: 'from-accent/80 to-accent/60',
    badgeColor: 'bg-accent text-accent-foreground',
    steps: [
      { num: 6, label: 'Work Execution by Technician', icon: Cog, tcode: 'IW41' },
      { num: 7, label: 'Time & Material Confirmation', icon: Clock, tcode: 'IW41' },
    ],
  },
  {
    phase: 'Completion & Settlement',
    color: 'from-success/80 to-success/60',
    badgeColor: 'bg-success text-success-foreground',
    steps: [
      { num: 8, label: 'Technical Completion', icon: CheckCircle2, tcode: 'IW32' },
      { num: 9, label: 'Cost Settlement', icon: DollarSign, tcode: 'KO88' },
    ],
  },
];

/* ------------------------------------------------------------------ */
/*  Section 5 — Smart Features                                         */
/* ------------------------------------------------------------------ */
const smartFeatures = [
  { icon: Monitor, title: 'Real-Time Dashboard', desc: 'Live overview of equipment, notifications and work orders read straight from SAP' },
  { icon: Factory, title: 'Asset Master Data', desc: 'Create, change and display Equipment, Functional Locations and Work Centres, plus Measuring Points, BOM and Characteristics' },
  { icon: Zap, title: 'Notifications', desc: 'Create, change and display SAP notifications with damage, cause, task and activity codes, plus status actions' },
  { icon: Wrench, title: 'Work Orders', desc: 'Create, change and display work orders with operations and components; Release, TECO and other actions' },
  { icon: CheckCircle2, title: 'Order Confirmation & Measuring Documents', desc: 'Mass fetch, save and cancel time confirmations (IW41) and record measurement readings' },
  { icon: Package, title: 'Inventory & Material Slips', desc: 'Stock lookup, purchase requisitions and material issue / return slips' },
  { icon: CalendarCheck, title: 'Planning', desc: 'Maintenance plans and task lists for preventive maintenance' },
  { icon: FileText, title: 'RGP / NRGP Letters & Gate Passes', desc: 'Requisition letters and returnable / non-returnable gate passes with reports and approval steps (HOD, Store Incharge, Plant SCM Head, Plant Head)' },
  { icon: BarChart3, title: 'Maintenance KPIs', desc: 'Equipment availability, MTBF, MTTR, maintenance cost, breakdown frequency, PM compliance and spare life' },
  { icon: Shield, title: 'Users, Roles & Plant Access', desc: 'SAP user login, plant-wise roles and screen-level permissions managed by admins' },
  { icon: Settings, title: 'SAP API Settings', desc: 'One console for SAP systems, middleware and every connected SAP API' },
  { icon: Smartphone, title: 'Mobile & Installable App', desc: 'Works on phones, tablets and desktops and can be installed like an app' },
  { icon: Bot, title: 'Sharvi AI Assistant', desc: 'Ask questions in plain language for instant maintenance answers' },
];

/* ------------------------------------------------------------------ */
/*  Section 6 — SAP Module Integration                                 */
/* ------------------------------------------------------------------ */
const moduleIntegrations = [
  {
    module: 'PM', title: 'Plant Maintenance', color: 'bg-primary',
    points: ['Equipment & functional locations', 'Notifications & work orders', 'Task lists & maintenance plans', 'Measuring points & documents'],
  },
  {
    module: 'MM', title: 'Materials Management', color: 'bg-accent',
    points: ['Spare parts reservation', 'Purchase requisitions', 'Stock availability checks', 'Goods movement posting'],
  },
  {
    module: 'FI', title: 'Financial Accounting', color: 'bg-success',
    points: ['Maintenance cost posting', 'Cost centre allocation', 'Budget monitoring', 'Financial reporting'],
  },
  {
    module: 'CO', title: 'Controlling', color: 'bg-warning',
    points: ['Order cost settlement', 'Activity type allocation', 'Internal order tracking', 'Cost element analysis'],
  },
];

/* ------------------------------------------------------------------ */
/*  Section 7 — Plant Maintenance KPIs (Grouped)                       */
/* ------------------------------------------------------------------ */
const kpiGroups = [
  {
    group: 'Equipment Performance',
    icon: Gauge,
    color: 'from-primary to-primary/70',
    kpis: [
      { label: 'Equipment Availability %', before: 80, after: 95, unit: '%', improvement: '15–25%', direction: 'improvement' },
      { label: 'Equipment Breakdown Reduction', before: 100, after: 50, unit: '%', improvement: '30–50%', direction: 'reduction' },
    ],
  },
  {
    group: 'Maintenance Efficiency',
    icon: Clock,
    color: 'from-accent to-accent/70',
    kpis: [
      { label: 'Mean Time To Repair (MTTR)', before: 6, after: 4, unit: 'hrs', improvement: '20–35%', direction: 'faster' },
      { label: 'Mean Time Between Failures (MTBF)', before: 100, after: 140, unit: 'hrs', improvement: '25–40%', direction: 'improvement' },
      { label: 'Preventive Maintenance Compliance', before: 40, after: 90, unit: '%', improvement: '40% → 90%', direction: 'improvement' },
    ],
  },
  {
    group: 'Cost & Inventory',
    icon: DollarSign,
    color: 'from-success to-success/70',
    kpis: [
      { label: 'Maintenance Cost Reduction', before: 100, after: 75, unit: '%', improvement: '15–30%', direction: 'reduction' },
      { label: 'Spare Parts Inventory Optimization', before: 100, after: 75, unit: '%', improvement: '15–25%', direction: 'reduction' },
    ],
  },
  {
    group: 'Workforce Productivity',
    icon: Users,
    color: 'from-warning to-warning/70',
    kpis: [
      { label: 'Maintenance Team Productivity', before: 70, after: 95, unit: '%', improvement: '20–30%', direction: 'improvement' },
    ],
  },
];

/* ------------------------------------------------------------------ */
/*  Section 8 — ROI Table                                              */
/* ------------------------------------------------------------------ */
const roiData = [
  { metric: 'Equipment Downtime', current: '12%', after: '4%', impact: '+8% uptime' },
  { metric: 'Equipment Availability', current: '80%', after: '95%', impact: '+15%' },
  { metric: 'Machine Breakdowns', current: 'High', after: 'Reduced', impact: '30–50% ↓' },
  { metric: 'Maintenance Cost', current: '100%', after: '70–85%', impact: '15–30% ↓' },
  { metric: 'Preventive Maintenance', current: '40%', after: '90%', impact: '+50%' },
  { metric: 'MTTR', current: '6 hrs', after: '4 hrs', impact: '30% faster' },
];

/* ------------------------------------------------------------------ */
/*  Section 9 — License Reduction                                      */
/* ------------------------------------------------------------------ */
const licenseCards = [
  {
    icon: Users, title: 'Self-Service Operator Portal',
    desc: 'Operators report breakdowns & view equipment status via the web portal — no SAP GUI license required.',
    saving: 'Eliminates 40–60% of SAP Professional licenses for shop-floor users',
  },
  {
    icon: Smartphone, title: 'Mobile Technician Access',
    desc: 'Technicians receive, execute & confirm work orders on mobile devices through the web app.',
    saving: 'Replaces SAP Fiori / SAP GUI licenses for field maintenance staff',
  },
  {
    icon: BarChart3, title: 'Management Dashboards',
    desc: 'Supervisors & directors access KPIs and reports without logging into SAP.',
    saving: 'Saves SAP BI / Analytics Hub licenses for 10–30 management users',
  },
];

/* ------------------------------------------------------------------ */
/*  Section 10 — Roadmap                                               */
/* ------------------------------------------------------------------ */
const phases = [
  { phase: 'Phase 1', title: 'Foundation', weeks: '1–4', items: ['Equipment Master setup', 'SAP PM configuration', 'Web portal foundation'] },
  { phase: 'Phase 2', title: 'Core Operations', weeks: '5–8', items: ['Work Order system', 'Notification management', 'MM integration for spares'] },
  { phase: 'Phase 3', title: 'Automation', weeks: '9–12', items: ['Preventive maintenance plans', 'Auto scheduling', 'FI/CO integration'] },
  { phase: 'Phase 4', title: 'Intelligence', weeks: '13–16', items: ['Executive dashboards', 'Predictive analytics', 'AI maintenance assistant'] },
];

/* ================================================================== */
/*  PAGE COMPONENT                                                     */
/* ================================================================== */
const SectionTitle = ({ children, sub }: { children: React.ReactNode; sub?: string }) => (
  <div className="mb-8">
    <h2 className="text-2xl font-bold text-foreground">{children}</h2>
    {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
  </div>
);

export default function SalientFeatures() {
  return (
    <div className="space-y-16 pb-16">
      {/* Hero */}
      <div className="rounded-xl bg-gradient-to-br from-primary to-accent p-8 text-primary-foreground">
        <div className="flex items-center gap-3 mb-2">
          <Star className="h-7 w-7" />
          <h1 className="text-3xl font-extrabold tracking-tight">Salient Features & Business Value</h1>
        </div>
        <p className="max-w-3xl text-primary-foreground/80 text-base">
          A comprehensive overview of how the SAP PM Digital Maintenance Platform transforms plant operations,
          integrates with SAP modules (MM, FI, CO), reduces SAP license costs, and delivers measurable ROI.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {['SAP PM', 'SAP MM', 'SAP FI', 'SAP CO', 'Web Portal', 'Mobile', 'AI'].map(t => (
            <Badge key={t} variant="secondary" className="bg-primary-foreground/20 text-primary-foreground border-0">{t}</Badge>
          ))}
        </div>
      </div>

      {/* 1 — Challenges */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.5 }}
      >
        <SectionTitle sub="Current pain points faced by plant maintenance teams">
          1. Industry Challenges
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {challenges.map((c, i) => (
            <motion.div
              key={c.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
            >
              <Card className="border-destructive/20 bg-destructive/5 hover:shadow-md transition-shadow h-full">
                <CardHeader className="pb-2 flex-row items-start gap-3">
                  <div className="rounded-lg bg-destructive/10 p-2"><c.icon className="h-5 w-5 text-destructive" /></div>
                  <div>
                    <CardTitle className="text-base">{c.title}</CardTitle>
                    <CardDescription className="text-xs mt-1">{c.desc}</CardDescription>
                  </div>
                </CardHeader>
              </Card>
            </motion.div>
          ))}
        </div>
        <Card className="mt-6 border-destructive/30">
          <CardContent className="pt-4">
            <p className="text-sm font-semibold text-destructive mb-2">Business Impact</p>
            <ul className="space-y-1">
              {impacts.map(i => (
                <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <AlertTriangle className="h-3.5 w-3.5 text-destructive shrink-0" /> {i}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </motion.section>

      {/* 2 — Vision */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.5 }}
      >
        <SectionTitle sub="Our digital transformation vision for plant maintenance">
          2. Vision — Smart Digital Maintenance
        </SectionTitle>
        <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
          <CardContent className="pt-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <p className="font-semibold text-foreground mb-3 flex items-center gap-2"><Target className="h-5 w-5 text-primary" /> Goals</p>
                <div className="space-y-2">
                  {visionGoals.map((g, i) => (
                    <motion.div
                      key={g}
                      initial={{ opacity: 0, x: -15 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: i * 0.1 }}
                      className="flex items-center gap-2 text-sm"
                    >
                      <CheckCircle2 className="h-4 w-4 text-success shrink-0" /> {g}
                    </motion.div>
                  ))}
                </div>
              </div>
              <div>
                <p className="font-semibold text-foreground mb-3 flex items-center gap-2"><Layers className="h-5 w-5 text-accent" /> Technology Pillars</p>
                <div className="flex flex-wrap gap-3">
                  {pillars.map((p, i) => (
                    <motion.div
                      key={p.label}
                      initial={{ opacity: 0, scale: 0.8 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: i * 0.08 }}
                      whileHover={{ scale: 1.08, y: -2 }}
                      className="flex items-center gap-2 rounded-lg bg-card border px-3 py-2 text-sm shadow-sm cursor-pointer"
                    >
                      <p.icon className="h-4 w-4 text-primary" /> {p.label}
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.section>

      {/* 3 — Architecture */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.5 }}
      >
        <SectionTitle sub="Proposed 4-layer digital architecture">
          3. Digital Architecture
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {archLayers.map((l, i) => (
            <motion.div
              key={l.title}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.12 }}
            >
              <Card className="hover:shadow-lg transition-shadow h-full">
                <CardHeader className="pb-2">
                  <div className={`rounded-lg p-2 w-fit ${l.color}`}><l.icon className="h-5 w-5" /></div>
                  <CardTitle className="text-base mt-2">{l.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1">
                    {l.items.map(it => (
                      <li key={it} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <ChevronRight className="h-3 w-3 shrink-0" /> {it}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* 4 — Process Flow */}
      <section>
        <SectionTitle sub="End-to-end maintenance process from breakdown to cost settlement">
          4. End-to-End Maintenance Process
        </SectionTitle>
        
        {/* 4.1 — Breakdown Process */}
        <div className="mb-10">
          <h3 className="text-lg font-semibold text-foreground mb-6">4.1 Breakdown Process</h3>
          <div className="space-y-4">
            {breakdownPhases.map((phase, pi) => (
              <motion.div
                key={phase.phase}
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.5, delay: pi * 0.15 }}
              >
                <div className="flex items-stretch gap-4">
                  <motion.div
                    className={`flex items-center justify-center rounded-xl bg-gradient-to-b ${phase.color} px-4 py-3 min-w-[140px] shadow-md`}
                    whileHover={{ scale: 1.05 }}
                    transition={{ type: 'spring', stiffness: 300 }}
                  >
                    <span className="text-xs font-bold text-white text-center leading-tight">{phase.phase}</span>
                  </motion.div>
                  <div className="flex flex-1 items-center gap-2 overflow-x-auto">
                    {phase.steps.map((s, si) => (
                      <div key={s.num} className="flex items-center gap-2">
                        <motion.div
                          className="relative flex flex-col items-center rounded-xl border bg-card p-4 shadow-sm min-w-[130px] group cursor-pointer"
                          whileHover={{ scale: 1.08, y: -4, boxShadow: '0 12px 24px -8px hsl(var(--primary) / 0.25)' }}
                          transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                        >
                          <div className="absolute -top-3 -left-2">
                            <span className={`inline-flex items-center justify-center h-6 w-6 rounded-full text-[10px] font-bold ${phase.badgeColor} shadow`}>{s.num}</span>
                          </div>
                          <s.icon className="h-7 w-7 text-primary mb-2 group-hover:scale-110 transition-transform" />
                          <span className="text-xs font-medium text-foreground text-center leading-tight mb-1">{s.label}</span>
                          <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-primary/30 text-primary font-mono">{s.tcode}</Badge>
                        </motion.div>
                        {si < phase.steps.length - 1 && (
                          <motion.div animate={{ x: [0, 4, 0] }} transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}>
                            <ArrowRightCircle className="h-5 w-5 text-primary/40 shrink-0" />
                          </motion.div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                {pi < breakdownPhases.length - 1 && (
                  <div className="flex justify-center my-2">
                    <motion.div animate={{ y: [0, 4, 0] }} transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}>
                      <ArrowDown className="h-6 w-6 text-muted-foreground/40" />
                    </motion.div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>

          {/* SAP Integration summary strip */}
          <div className="mt-6 flex flex-wrap gap-3 justify-center">
            {[
              { module: 'SAP PM', desc: 'Notifications & Orders' },
              { module: 'SAP MM', desc: 'Spare Parts Reservation' },
              { module: 'SAP CO', desc: 'Cost Settlement' },
              { module: 'SAP FI', desc: 'Financial Posting' },
            ].map((m, i) => (
              <motion.div
                key={m.module}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: i * 0.1 }}
                whileHover={{ scale: 1.1, y: -2 }}
                className="flex items-center gap-2 rounded-full border bg-card px-4 py-1.5 shadow-sm text-xs cursor-pointer hover:shadow-md transition-shadow"
              >
                <span className="font-bold text-primary">{m.module}</span>
                <span className="text-muted-foreground">→ {m.desc}</span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* 4.2 — Preventive Maintenance Strategy Flow */}
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-6">4.2 Preventive Maintenance Strategy Process Flow</h3>
          <p className="text-sm text-muted-foreground mb-6">
            The preventive maintenance strategy process integrates SAP PM with Materials Management (MM), Financial (FI), and Controlling (CO) modules to ensure comprehensive lifecycle management.
          </p>
          <div className="space-y-4">
            {[
              {
                phase: 'Master Data & Planning',
                color: 'from-primary/80 to-primary/60',
                badgeColor: 'bg-primary text-primary-foreground',
                steps: [
                  { num: 1, label: 'PM Master Data Setup', icon: Database, tcode: 'IE01/IL01' },
                  { num: 2, label: 'Preventive Maintenance Plan Create', icon: CalendarCheck, tcode: 'IP42' },
                  { num: 3, label: 'PM Plan Schedule / Overview List', icon: FileText, tcode: 'IP10/IP24' },
                ],
              },
              {
                phase: 'Order Creation & Operations',
                color: 'from-accent/80 to-accent/60',
                badgeColor: 'bg-accent text-accent-foreground',
                steps: [
                  { num: 4, label: 'PM Order Creation w.r.t PM Plan', icon: Wrench, tcode: 'IP24' },
                  { num: 5, label: 'PM Order Release to Execute', icon: Zap, tcode: 'IW32' },
                  { num: 6, label: 'PM Order Operation — Enter Data in User Fields', icon: Settings, tcode: 'IW32' },
                ],
              },
              {
                phase: 'Materials & Cost Tracking',
                color: 'from-warning/80 to-warning/60',
                badgeColor: 'bg-warning text-warning-foreground',
                steps: [
                  { num: 7, label: 'Get Spares from Store with Reservation', icon: Package, tcode: 'MIGO' },
                  { num: 8, label: 'Material Cost Updated to PM Order', icon: TrendingUp, tcode: 'Background' },
                  { num: 9, label: 'PM Order Cost Report', icon: BarChart3, tcode: 'IW32/IW33' },
                ],
              },
              {
                phase: 'Confirmation & Completion',
                color: 'from-success/80 to-success/60',
                badgeColor: 'bg-success text-success-foreground',
                steps: [
                  { num: 10, label: 'Time Confirmation (Control Key PM01)', icon: Clock, tcode: 'IW41' },
                  { num: 11, label: 'PM Order Technical Completion', icon: CheckCircle2, tcode: 'IW32' },
                  { num: 12, label: 'Preventive Maintenance Cycle Completed', icon: Award, tcode: 'Cycle' },
                ],
              },
            ].map((phase, pi, arr) => (
              <motion.div
                key={phase.phase}
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.5, delay: pi * 0.15 }}
              >
                <div className="flex items-stretch gap-4">
                  <motion.div
                    className={`flex items-center justify-center rounded-xl bg-gradient-to-b ${phase.color} px-4 py-3 min-w-[140px] shadow-md`}
                    whileHover={{ scale: 1.05 }}
                    transition={{ type: 'spring', stiffness: 300 }}
                  >
                    <span className="text-xs font-bold text-white text-center leading-tight">{phase.phase}</span>
                  </motion.div>
                  <div className="flex flex-1 items-center gap-2 overflow-x-auto">
                    {phase.steps.map((s, si) => (
                      <div key={s.num} className="flex items-center gap-2">
                        <motion.div
                          className="relative flex flex-col items-center rounded-xl border bg-card p-4 shadow-sm min-w-[130px] group cursor-pointer"
                          whileHover={{ scale: 1.08, y: -4, boxShadow: '0 12px 24px -8px hsl(var(--primary) / 0.25)' }}
                          transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                        >
                          <div className="absolute -top-3 -left-2">
                            <span className={`inline-flex items-center justify-center h-6 w-6 rounded-full text-[10px] font-bold ${phase.badgeColor} shadow`}>{s.num}</span>
                          </div>
                          <s.icon className="h-7 w-7 text-primary mb-2 group-hover:scale-110 transition-transform" />
                          <span className="text-xs font-medium text-foreground text-center leading-tight mb-1">{s.label}</span>
                          <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-primary/30 text-primary font-mono">{s.tcode}</Badge>
                        </motion.div>
                        {si < phase.steps.length - 1 && (
                          <motion.div animate={{ x: [0, 4, 0] }} transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}>
                            <ArrowRightCircle className="h-5 w-5 text-primary/40 shrink-0" />
                          </motion.div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                {pi < arr.length - 1 && (
                  <div className="flex justify-center my-2">
                    <motion.div animate={{ y: [0, 4, 0] }} transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}>
                      <ArrowDown className="h-6 w-6 text-muted-foreground/40" />
                    </motion.div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>

          {/* Module integration strip */}
          <div className="mt-6 flex flex-wrap gap-3 justify-center">
            {[
              { module: 'SAP PM', desc: 'Plans, Orders & Scheduling' },
              { module: 'SAP MM', desc: 'Spare Parts via MIGO' },
              { module: 'SAP CO', desc: 'Cost Reports & Settlement' },
              { module: 'SAP FI', desc: 'Financial Postings' },
            ].map((m, i) => (
              <motion.div
                key={m.module}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: i * 0.1 }}
                whileHover={{ scale: 1.1, y: -2 }}
                className="flex items-center gap-2 rounded-full border bg-card px-4 py-1.5 shadow-sm text-xs cursor-pointer hover:shadow-md transition-shadow"
              >
                <span className="font-bold text-primary">{m.module}</span>
                <span className="text-muted-foreground">→ {m.desc}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 5 — Smart Features */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.5 }}
      >
        <SectionTitle sub="Key capabilities of the digital maintenance platform">
          5. Smart Features
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {smartFeatures.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
              whileHover={{ y: -4 }}
            >
              <Card className="hover:shadow-lg transition-shadow h-full">
                <CardHeader className="pb-2">
                  <div className="rounded-lg bg-accent/10 p-2 w-fit"><f.icon className="h-5 w-5 text-accent" /></div>
                  <CardTitle className="text-sm mt-2">{f.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">{f.desc}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </motion.section>


      {/* 7 — SAP Module Integration */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.5 }}
      >
        <SectionTitle sub="Seamless integration across SAP modules for end-to-end visibility">
          7. SAP Module Integration
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {moduleIntegrations.map((m, i) => (
            <motion.div
              key={m.module}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              whileHover={{ y: -4 }}
            >
              <Card className="hover:shadow-lg transition-shadow h-full">
                <CardHeader className="pb-2">
                  <Badge className={`${m.color} text-primary-foreground w-fit`}>{m.module}</Badge>
                  <CardTitle className="text-base mt-2">{m.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1">
                    {m.points.map(p => (
                      <li key={p} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CheckCircle2 className="h-3 w-3 text-success shrink-0" /> {p}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* 8 — Plant Maintenance KPIs */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.5 }}
      >
        <SectionTitle sub="Executive dashboard — quantified improvements based on industry benchmarks">
          8. Plant Maintenance KPIs
        </SectionTitle>

        <div className="space-y-6">
          {kpiGroups.map((grp, gi) => (
            <motion.div
              key={grp.group}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: gi * 0.12 }}
            >
              <div className="flex items-stretch gap-4">
                {/* Group label */}
                <div className={`flex flex-col items-center justify-center rounded-xl bg-gradient-to-b ${grp.color} px-4 py-3 min-w-[140px] shadow-md`}>
                  <grp.icon className="h-6 w-6 text-white mb-1" />
                  <span className="text-xs font-bold text-white text-center leading-tight">{grp.group}</span>
                </div>

                {/* KPI cards row */}
                <div className="flex flex-1 gap-3 overflow-x-auto">
                  {grp.kpis.map((k, ki) => (
                    <motion.div
                      key={k.label}
                      initial={{ opacity: 0, scale: 0.9 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: gi * 0.12 + ki * 0.08 }}
                      whileHover={{ y: -4, boxShadow: '0 12px 24px -8px hsl(var(--primary) / 0.2)' }}
                      className="min-w-[200px] flex-1"
                    >
                      <Card className="hover:shadow-lg transition-shadow h-full">
                        <CardContent className="pt-4">
                          <p className="text-xs font-medium text-muted-foreground mb-2">{k.label}</p>
                          <div className="flex items-end gap-1 mb-2">
                            <span className="text-2xl font-bold text-primary">{k.improvement}</span>
                            <span className="text-xs text-muted-foreground mb-1">{k.direction}</span>
                          </div>
                          <Progress value={k.after} className="h-2" />
                          <div className="flex justify-between mt-1 text-[10px] text-muted-foreground">
                            <span>Before: {k.before}{k.unit}</span>
                            <span>After: {k.after}{k.unit}</span>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <Card className="mt-6 border-primary/20 bg-primary/5">
            <CardContent className="pt-4">
              <p className="text-sm font-semibold text-primary flex items-center gap-2">
                <Award className="h-5 w-5" />
                "The proposed solution can reduce equipment breakdowns by up to 50% and increase plant availability by nearly 20%, directly improving production output and profitability."
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </motion.section>

      {/* 9 — ROI Summary */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.5 }}
      >
        <SectionTitle sub="Estimated return on investment after implementation">
          9. ROI Summary
        </SectionTitle>
        <Card>
          <CardContent className="pt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>KPI Metric</TableHead>
                  <TableHead className="text-center">Current</TableHead>
                  <TableHead className="text-center">After Implementation</TableHead>
                  <TableHead className="text-center">Impact</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roiData.map(r => (
                  <TableRow key={r.metric}>
                    <TableCell className="font-medium">{r.metric}</TableCell>
                    <TableCell className="text-center text-destructive">{r.current}</TableCell>
                    <TableCell className="text-center text-success font-semibold">{r.after}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="border-success/40 text-success">{r.impact}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </motion.section>

      {/* 10 — License Reduction */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.5 }}
      >
        <SectionTitle sub="How the web portal reduces SAP GUI license requirements">
          10. User Convenience & SAP License Reduction
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-3">
          {licenseCards.map((l, i) => (
            <motion.div
              key={l.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.12 }}
              whileHover={{ y: -4 }}
            >
              <Card className="border-accent/20 hover:shadow-lg transition-shadow h-full">
                <CardHeader className="pb-2">
                  <div className="rounded-lg bg-accent/10 p-2 w-fit"><l.icon className="h-5 w-5 text-accent" /></div>
                  <CardTitle className="text-base mt-2">{l.title}</CardTitle>
                  <CardDescription className="text-xs">{l.desc}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="rounded-md bg-success/10 border border-success/20 p-2">
                    <p className="text-xs font-medium text-success flex items-center gap-1.5">
                      <DollarSign className="h-3.5 w-3.5 shrink-0" /> {l.saving}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
        <Card className="mt-4 border-primary/20">
          <CardContent className="pt-4">
            <div className="flex items-start gap-3">
              <Lightbulb className="h-5 w-5 text-warning mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-foreground">Key Insight</p>
                <p className="text-xs text-muted-foreground mt-1">
                  By routing shop-floor operators, technicians, and managers through the web portal instead of SAP GUI,
                  organisations can reduce SAP Professional/Limited Professional licenses by <span className="font-semibold text-primary">40–60%</span>,
                  translating to annual savings of <span className="font-semibold text-primary">₹15–30 lakhs+</span> depending on user count.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.section>

      {/* 11 — Implementation Roadmap */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.5 }}
      >
        <SectionTitle sub="Phased approach for a low-risk, high-impact rollout">
          11. Implementation Roadmap
        </SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {phases.map((p, i) => (
            <motion.div
              key={p.phase}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.15 }}
              whileHover={{ y: -4 }}
            >
              <Card className={`hover:shadow-lg transition-shadow h-full ${i === 0 ? 'border-primary/30 bg-primary/5' : ''}`}>
                <CardHeader className="pb-2">
                  <Badge variant={i === 0 ? 'default' : 'outline'} className="w-fit">{p.phase}</Badge>
                  <CardTitle className="text-base mt-1">{p.title}</CardTitle>
                  <CardDescription className="text-xs">Weeks {p.weeks}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1">
                    {p.items.map(it => (
                      <li key={it} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CheckCircle2 className="h-3 w-3 text-primary shrink-0" /> {it}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Footer CTA */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
      >
        <Card className="bg-gradient-to-r from-primary to-accent text-primary-foreground border-0">
          <CardContent className="pt-6 text-center">
            <h2 className="text-2xl font-bold mb-2">Digital Maintenance Transformation Starts Here</h2>
            <p className="text-primary-foreground/80 text-sm max-w-xl mx-auto">
              Powered by SAP PM integration, web-based convenience, and AI-driven insights —
              delivering measurable ROI from day one.
            </p>
            <p className="mt-4 text-xs text-primary-foreground/60">Sharvi Infotech — SAP + AI + Web Application Expertise</p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
