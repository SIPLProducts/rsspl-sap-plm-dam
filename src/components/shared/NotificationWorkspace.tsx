import type { ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ClipboardList, Timer, Layers, ListChecks, Activity } from 'lucide-react';
import { groupFor, isBreakdownDuration, isHiddenHeaderField, orderedMalfunctionFields, visibleFields, type NotificationField } from '@/lib/notificationFieldGroups';

type Field = NotificationField;
type Props = {
  fields: Record<string, ReactNode>;
  dynamicFields: Field[];
  items: ReactNode;
  causes: ReactNode;
  tasks: ReactNode;
  activities: ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
};

const tabs = ['Notification', 'Malfunction data', 'Items', 'Tasks', 'Activities'];
const tabIcons = [ClipboardList, Timer, Layers, ListChecks, Activity];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="notification-panel mb-5 rounded-xl border border-border bg-card p-4 shadow-sm last:mb-0 sm:p-5">
    <h3 className="mb-4 flex items-center gap-2.5 border-b border-border/60 pb-3 text-sm font-bold text-foreground"><span aria-hidden="true" className="h-4 w-1 rounded-sm bg-primary" />{title}</h3>
    <div className="notification-section-grid grid grid-cols-1 gap-x-6 gap-y-4 lg:grid-cols-2">{children}</div>
  </section>;
}

export function NotificationWorkspace({ fields, dynamicFields, items, causes, tasks, activities, activeTab, onTabChange }: Props) {
  const durationFields = dynamicFields.filter(field => !isHiddenHeaderField(field) && isBreakdownDuration(field));
  const effectFields = visibleFields(dynamicFields, 'effect');
  const renderDynamic = (group: string) => visibleFields(dynamicFields, group).map(field => <div key={field.key} className={group === 'longText' ? 'sm:col-span-2 xl:col-span-3' : undefined}>{field.node}</div>);
  const referenceField = (label: string) => {
    const words = label.toLowerCase().replace(/[^a-z0-9]/g, '');
    const aliases: Record<string, string[]> = {
      malfunctionenddate: ['endmlfndate', 'endmlfendate', 'endofmalfunctiondate'],
      malfunctionendtime: ['endmlfntime', 'endofmalfunctiontime'],
      breakdownduration: ['downtime'],
      functionallocationaffected: ['malfunctiontplnr'],
      equipmentaffected: ['malfunctionequipment'],
    };
    const accepted = [words, ...(aliases[words] || [])];
    const exists = dynamicFields.some(field => [field.key, field.label].some(value => accepted.includes(value.toLowerCase().replace(/[^a-z0-9]/g, ''))));
    return exists ? null : <div key={label} className="space-y-1.5"><Label className="text-xs">{label}</Label><Input aria-label={label} value="" readOnly className="bg-muted/30" title="No mapped API field is available" /></div>;
  };
  return <Tabs value={activeTab} onValueChange={onTabChange} className="min-w-0 border-t border-border bg-card">
    <div className="overflow-x-auto border-b border-border bg-muted/20">
      <TabsList aria-label="Notification sections" className="h-14 w-max justify-start gap-1 rounded-none bg-transparent px-2 sm:px-4">
        {tabs.map((tab, index) => { const Icon = tabIcons[index]; return <TabsTrigger key={tab} value={tab} className="h-14 gap-2 rounded-none border-b-2 border-transparent px-4 text-xs font-semibold shadow-none transition-colors hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-primary/5 data-[state=active]:text-primary data-[state=active]:shadow-none">{Icon && <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />}{tab}</TabsTrigger>; })}
      </TabsList>
    </div>
    <div className="min-h-96 bg-card px-4 py-7 sm:px-6 lg:px-8">
      <TabsContent value="Notification" className="mt-0">
        <Section title="Reference Object">{fields.type}{fields.functionalLocation}{fields.equipment}<div className="grid grid-cols-1 gap-4 sm:col-span-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:col-span-3">{fields.description}{fields.notificationBreakdown}</div></Section>
         <Section title="Responsibilities">{fields.plannerGroup}{fields.planningPlant}{fields.workCentre}<div className="grid min-w-0 grid-cols-1 gap-x-6 gap-y-5 sm:col-span-2 sm:grid-cols-2 xl:col-span-3 xl:grid-cols-3">{fields.reportedBy}{effectFields.map(field => <div key={field.key}>{field.node}</div>)}</div>{renderDynamic('notification')}</Section>
         <Section title="Start/End Dates"><div className="grid min-w-0 grid-cols-1 gap-x-6 gap-y-5 sm:col-span-2 sm:grid-cols-2 xl:col-span-3 xl:grid-cols-3">{fields.notificationDate}{fields.notificationTime}</div>{fields.requiredStart}{fields.requiredEnd}{fields.priority}{referenceField('Revision')}</Section>
        <Section title="Subject">{renderDynamic('longText')}{!dynamicFields.some(field => groupFor(field) === 'longText') && <div className="space-y-1.5 sm:col-span-2 xl:col-span-3"><Label htmlFor="notification-unmapped-long-text" className="text-xs">Long Text</Label><Textarea id="notification-unmapped-long-text" value="" readOnly rows={3} className="bg-muted/30" title="No mapped API field is available" /></div>}</Section>
      </TabsContent>
      <TabsContent value="Malfunction data" className="mt-0">
         <Section title="Start / End">{fields.malfunctionStartDate}{fields.malfunctionStartTime}{orderedMalfunctionFields(dynamicFields).filter(field => !isBreakdownDuration(field) && groupFor(field) !== 'effect').map(field => <div key={field.key}>{field.node}</div>)}{referenceField('Malfunction End Date')}{referenceField('Malfunction End Time')}</Section>
        <Section title="Breakdown">{fields.breakdown}{durationFields.length ? durationFields.map(field => <div key={field.key}>{field.node}</div>) : referenceField('Breakdown Duration')}{referenceField('Breakdown Duration Unit')}</Section>
      </TabsContent>
      <TabsContent value="Items" className="mt-0">
        <Tabs defaultValue="items" className="min-w-0"><div className="mb-6 overflow-x-auto"><TabsList className="h-10 w-max gap-1 rounded-md bg-muted/70 p-1"><TabsTrigger value="items" className="min-w-24 rounded-sm text-xs">Items</TabsTrigger><TabsTrigger value="causes" className="min-w-24 rounded-sm text-xs">Causes</TabsTrigger></TabsList></div><TabsContent value="items">{items}</TabsContent><TabsContent value="causes">{causes}</TabsContent></Tabs>
      </TabsContent>
      <TabsContent value="Tasks" className="mt-0">{tasks}</TabsContent>
      <TabsContent value="Activities" className="mt-0">{activities}</TabsContent>
    </div>
  </Tabs>;
}