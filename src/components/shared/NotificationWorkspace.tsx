import type { ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

type Field = { key: string; label: string; node: ReactNode };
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

const tabs = ['Notification', 'Malfunction Effect', 'Malfunction data', 'Location data', 'Dates', 'Items', 'Tasks', 'Activities'];
const hiddenHeaderFields = new Set(['assembly', 'departmentresponsible', 'departmentresp', 'userresponsible', 'userresponsibl', 'defecttype']);
const isHiddenHeaderField = (field: Field) => [field.key, field.label].some(value => hiddenHeaderFields.has(value.replace(/[^a-z0-9]/gi, '').toLowerCase()));
const groupFor = (field: Field) => {
  if (field.key.replace(/[_\s-]/g, '').toLowerCase() === 'longtext') return 'longText';
  const name = `${field.key} ${field.label}`.toLowerCase();
  if (/effect|affected|availability|avail\.|condition|cond\.|malfunctiontplnr|malfunctionequipment/.test(name)) return 'effect';
  if (/malfunction|malfn|endmlf|strmlf|downtime|breakdown/.test(name)) return 'malfunction';
  if (/date|time|dessttime|desendtm|dessendtm/.test(name)) return 'dates';
  if (/location|address|company|cost.?cent|plant.?section/.test(name)) return 'location';
  if (/responsib|assembly|revision|defect/.test(name)) return 'notification';
  return 'additional';
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="py-5 first:pt-0 border-b last:border-b-0">
    <h3 className="mb-4 text-sm font-semibold text-foreground">{title}</h3>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
  </section>;
}

export function NotificationWorkspace({ fields, dynamicFields, items, causes, tasks, activities, activeTab, onTabChange }: Props) {
  const renderDynamic = (group: string) => dynamicFields.filter(field => !isHiddenHeaderField(field) && groupFor(field) === group).map(field => <div key={field.key} className={group === 'longText' ? 'sm:col-span-2 xl:col-span-3' : undefined}>{field.node}</div>);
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
  return <Tabs value={activeTab} onValueChange={onTabChange} className="min-w-0 border-t">
    <div className="overflow-x-auto border-b bg-muted/30">
      <TabsList aria-label="Notification sections" className="h-12 w-max justify-start gap-1 rounded-none bg-transparent px-2">
        {tabs.map(tab => <TabsTrigger key={tab} value={tab} className="h-10 rounded-none border-b-2 border-transparent px-3 text-xs shadow-none data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none">{tab}</TabsTrigger>)}
      </TabsList>
    </div>
    <div className="min-h-96 bg-background px-4 py-6 sm:px-6">
      <TabsContent value="Notification" className="mt-0">
        <Section title="Reference Object">{fields.type}{fields.functionalLocation}{fields.equipment}{fields.description}</Section>
        <Section title="Responsibilities">{fields.plannerGroup}{fields.planningPlant}{fields.workCentre}{fields.reportedBy}{renderDynamic('notification')}</Section>
        <Section title="Start/End Dates">{fields.requiredStart}{fields.requiredEnd}{fields.priority}{referenceField('Revision')}</Section>
        <Section title="Subject">{renderDynamic('longText')}{!dynamicFields.some(field => groupFor(field) === 'longText') && <div className="space-y-1.5 sm:col-span-2 xl:col-span-3"><Label htmlFor="notification-unmapped-long-text" className="text-xs">Long Text</Label><Textarea id="notification-unmapped-long-text" value="" readOnly rows={3} className="bg-muted/30" title="No mapped API field is available" /></div>}{fields.notes}{fields.attachment}</Section>
        {dynamicFields.some(field => !isHiddenHeaderField(field) && groupFor(field) === 'additional') && <Section title="Additional API Fields">{renderDynamic('additional')}</Section>}
      </TabsContent>
      <TabsContent value="Malfunction Effect" className="mt-0">
        <Section title="Effect on the System">{referenceField('Functional Location Affected')}{referenceField('Equipment Affected')}{referenceField('Effect')}{renderDynamic('effect')}</Section>
        <Section title="System Availability">{['Availability Before Malfunction', 'Condition Before Malfunction', 'Availability After Malfunction', 'Condition After Malfunction', 'Availability After Task', 'Condition After Task'].map(referenceField)}</Section>
      </TabsContent>
      <TabsContent value="Malfunction data" className="mt-0">
        <Section title="Start / End">{fields.malfunctionStartDate}{fields.malfunctionStartTime}{renderDynamic('malfunction')}{referenceField('Malfunction End Date')}{referenceField('Malfunction End Time')}</Section>
        <Section title="Breakdown">{fields.breakdown}{referenceField('Breakdown Duration')}{referenceField('Breakdown Duration Unit')}</Section>
      </TabsContent>
      <TabsContent value="Location data" className="mt-0"><Section title="Location and Organization">{fields.functionalLocation}{fields.equipment}{fields.maintenancePlant}{fields.planningPlant}{renderDynamic('location')}</Section></TabsContent>
      <TabsContent value="Dates" className="mt-0">
        <Section title="Notification Date">{fields.notificationDate}{fields.notificationTime}</Section>
        <Section title="Required Start / End">{fields.requiredStart}{fields.requiredEnd}{renderDynamic('dates')}</Section>
      </TabsContent>
      <TabsContent value="Items" className="mt-0">
        <Tabs defaultValue="items"><TabsList className="mb-5"><TabsTrigger value="items">Items</TabsTrigger><TabsTrigger value="causes">Causes</TabsTrigger></TabsList><TabsContent value="items">{items}</TabsContent><TabsContent value="causes">{causes}</TabsContent></Tabs>
      </TabsContent>
      <TabsContent value="Tasks" className="mt-0">{tasks}</TabsContent>
      <TabsContent value="Activities" className="mt-0">{activities}</TabsContent>
    </div>
  </Tabs>;
}