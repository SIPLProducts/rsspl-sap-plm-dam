import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { PageHeader } from '@/components/shared/StatusBadges';
import { Search, HelpCircle, BookOpen, MessageSquare, Phone, Mail, ExternalLink, Send, CheckCircle, Download, FileText, Presentation } from 'lucide-react';
import { toast } from 'sonner';

const faqs = [
  { q: 'How do I create a new Work Order?', a: 'Navigate to Work Orders from the sidebar, then click the "+ Work Order" button. Fill in the required fields like Order Type, Equipment, and Description, then click Save.' },
  { q: 'How do I approve a Purchase Requisition?', a: 'Go to Purchase Requisition, click on the PR number to open the change screen (ME52N), then use the Approve or Reject buttons at the top of the page.' },
  { q: 'How are Calibration Due dates calculated?', a: 'Calibration due dates are derived from the last calibration date plus the calibration interval set on each measuring point. Items within 30 days are flagged as upcoming; overdue items are highlighted in red.' },
  { q: 'Can I assign multiple roles to a single user?', a: 'Yes. In User & Role Management, when creating or editing a user, you can click multiple role badges to assign them. Roles are plant-specific, so only roles matching the selected plant will appear.' },
  { q: 'How do I filter data on the Dashboard?', a: 'Click the "Filters" button on the Dashboard page. You can filter by Plant, Order Type, Status, Priority, and Date Range. Active filters are shown with a count badge.' },
  { q: 'What is a Functional Location?', a: 'A Functional Location represents a place in the plant hierarchy where maintenance is performed (e.g., a production line, building, or area). Equipment is installed at functional locations.' },
  { q: 'How do I manage Permits?', a: 'Go to Inventory → Permits. You can create work permits with validity periods, assign them to specific equipment or locations, and track their approval status.' },
  { q: 'What SAP transactions does this app simulate?', a: 'The app simulates key PM transactions: IW21/IW31 (Notifications), IW31/IW32 (Work Orders), IE01/IE02 (Equipment), IL01 (Functional Locations), ME51N/ME52N (Purchase Requisitions), and more.' },
];

const guides = [
  { title: 'Getting Started', desc: 'Learn the basics of navigating the SAP PM system', icon: '🚀' },
  { title: 'Work Order Lifecycle', desc: 'Understand the complete flow from creation to confirmation', icon: '🔧' },
  { title: 'Equipment Management', desc: 'How to register, track, and maintain equipment records', icon: '⚙️' },
  { title: 'Preventive Maintenance', desc: 'Set up maintenance plans and task lists for scheduled work', icon: '📅' },
  { title: 'Inventory & Procurement', desc: 'Stock lookups, purchase requisitions, and material management', icon: '📦' },
  { title: 'Reports & Analytics', desc: 'Using the dashboard charts and KPI cards effectively', icon: '📊' },
];

const HelpSupport = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [ticketForm, setTicketForm] = useState({ subject: '', description: '', priority: 'Medium' });
  const [ticketSubmitted, setTicketSubmitted] = useState(false);

  const filteredFaqs = faqs.filter(f =>
    !searchTerm || f.q.toLowerCase().includes(searchTerm.toLowerCase()) || f.a.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const submitTicket = () => {
    if (!ticketForm.subject || !ticketForm.description) { toast.error('Please fill subject and description'); return; }
    setTicketSubmitted(true);
    toast.success('Support ticket submitted successfully');
    setTimeout(() => {
      setTicketSubmitted(false);
      setTicketForm({ subject: '', description: '', priority: 'Medium' });
    }, 3000);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Help & Support" description="FAQs, guides, and contact support" />

      {/* Search */}
      <div className="relative max-w-xl">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search FAQs and help topics..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9 h-11" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: FAQs + Guides */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Guides */}
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-primary" /> Quick Guides</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {guides.map(g => (
                  <div key={g.title} className="flex items-start gap-3 rounded-lg border p-3 hover:bg-accent/50 transition-colors cursor-pointer">
                    <span className="text-2xl">{g.icon}</span>
                    <div>
                      <p className="font-medium text-sm">{g.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{g.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* FAQs */}
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><HelpCircle className="h-5 w-5 text-primary" /> Frequently Asked Questions</CardTitle></CardHeader>
            <CardContent>
              {filteredFaqs.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No matching FAQs found. Try a different search term.</p>
              ) : (
                <Accordion type="multiple" className="w-full">
                  {filteredFaqs.map((f, i) => (
                    <AccordionItem key={i} value={`faq-${i}`}>
                      <AccordionTrigger className="text-sm text-left">{f.q}</AccordionTrigger>
                      <AccordionContent className="text-sm text-muted-foreground">{f.a}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Resources + Contact + Ticket */}
        <div className="space-y-6">
          {/* Resources & Downloads */}
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><BookOpen className="h-4 w-4 text-primary" /> Resources & Downloads</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <a
                href="/Plant_Maintenance_CXO_Edition.pptx"
                download
                className="flex items-start gap-3 rounded-lg border-2 border-primary/30 bg-gradient-to-br from-primary/5 to-transparent p-3 hover:bg-accent/50 transition-colors group"
              >
                <div className="rounded-md bg-primary/15 p-2 shrink-0">
                  <Presentation className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm flex items-center gap-2">
                    CXO Briefing Deck
                    <span className="text-[10px] font-semibold tracking-wider text-primary bg-primary/10 px-1.5 py-0.5 rounded">BOARD READY</span>
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">16-slide executive narrative — strategy, ROI, financial case & ask (.pptx)</p>
                </div>
                <Download className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0 mt-1" />
              </a>
              <a
                href="/Plant_Maintenance_Overview.pptx"
                download
                className="flex items-start gap-3 rounded-lg border p-3 hover:bg-accent/50 transition-colors group"
              >
                <div className="rounded-md bg-primary/10 p-2 shrink-0">
                  <Presentation className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">Plant Maintenance Overview Deck</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Operational reference — 36 slides with features, flows & live screens (.pptx)</p>
                </div>
                <Download className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0 mt-1" />
              </a>
              <a
                href="/Plant_Maintenance_KPI_Functional_Spec.docx"
                download
                className="flex items-start gap-3 rounded-lg border p-3 hover:bg-accent/50 transition-colors group"
              >
                <div className="rounded-md bg-primary/10 p-2 shrink-0">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">KPI Functional Specification</p>
                  <p className="text-xs text-muted-foreground mt-0.5">SAP tables, field mappings, joins & sample queries (.docx)</p>
                </div>
                <Download className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0 mt-1" />
              </a>
            </CardContent>
          </Card>

          {/* Contact Info */}

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Phone className="h-4 w-4 text-primary" /> Contact Support</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">Helpdesk</p>
                  <p className="text-muted-foreground">+91 1800-SAP-HELP</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">Email</p>
                  <p className="text-muted-foreground">support@sappm-plant.com</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">Live Chat</p>
                  <p className="text-muted-foreground">Mon–Fri, 9 AM – 6 PM IST</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Submit Ticket */}
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Send className="h-4 w-4 text-primary" /> Submit a Ticket</CardTitle></CardHeader>
            <CardContent>
              {ticketSubmitted ? (
                <div className="flex flex-col items-center py-6 text-center gap-2">
                  <CheckCircle className="h-10 w-10 text-emerald-500" />
                  <p className="font-medium">Ticket Submitted!</p>
                  <p className="text-xs text-muted-foreground">Our team will respond within 24 hours.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div><Label>Subject *</Label><Input value={ticketForm.subject} onChange={e => setTicketForm(p => ({ ...p, subject: e.target.value }))} placeholder="Brief issue summary" /></div>
                  <div><Label>Description *</Label><Textarea value={ticketForm.description} onChange={e => setTicketForm(p => ({ ...p, description: e.target.value }))} placeholder="Describe your issue in detail..." rows={4} /></div>
                  <div>
                    <Label>Priority</Label>
                    <div className="flex gap-2 mt-1">
                      {['Low', 'Medium', 'High'].map(p => (
                        <Badge
                          key={p}
                          variant={ticketForm.priority === p ? 'default' : 'outline'}
                          className="cursor-pointer select-none"
                          onClick={() => setTicketForm(prev => ({ ...prev, priority: p }))}
                        >
                          {p}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <Button onClick={submitTicket} className="w-full gradient-primary border-0 text-white gap-1.5">
                    <Send className="h-4 w-4" /> Submit Ticket
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* System Info */}
          <Card>
            <CardContent className="pt-4">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">System Info</p>
              <div className="space-y-1 text-xs text-muted-foreground">
                <p>Version: <span className="font-medium text-foreground">SAP PM v2.1.0</span></p>
                <p>Backend: <span className="font-medium text-foreground">SAP ECC 6.0 (Mock)</span></p>
                <p>Last Updated: <span className="font-medium text-foreground">March 2026</span></p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default HelpSupport;
