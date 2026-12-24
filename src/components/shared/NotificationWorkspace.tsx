import { SapF4PickerButton } from '@/components/shared/SapF4PickerButton';
import { useEffect, useState, type ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { NotificationTimeInput as SapTimeInput } from '@/components/shared/NotificationDateTimeInput';
import { ClipboardList, Timer, Layers, ListChecks, Activity, Box, ScanSearch, Users, CalendarDays, FileText, type LucideIcon } from 'lucide-react';
import { groupFor, isBreakdownDuration, isHiddenHeaderField, orderedMalfunctionFields, splitMalfunctionFields, visibleFields, type NotificationField } from '@/lib/notificationFieldGroups';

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
  durationUnit?: string;
  durationUnitControl?: ReactNode;
  revisionEditable?: boolean;
  revisionValue?: string;
  onRevisionChange?: (value: string) => void;
  requiredTimes?: { start?: string; end?: string; seq: number };
  /** Change/Display only: shows the SAP-style Dates tab after Items. */
  showDatesTab?: boolean;
  /** Read-only completion values from the live SAP record. */
  completionDates?: { completionDate?: string; completionTime?: string; referenceDate?: string; referenceTime?: string; inspectionBy?: string; inspectionOn?: string };
  inspectionEditable?: boolean;
  onInspectionChange?: (patch: { by?: string; on?: string }) => void;
};

const tabs = ['Notification', 'Malfunction data', 'Items'];
const tabIcons = [ClipboardList, Timer, Layers];
const tabLabels: Record<string, string> = { Notification: 'General Information', 'Malfunction data': 'Malfunction Data' };

function Section({ title, icon: Icon, wide, children }: { title: string; icon?: LucideIcon; wide?: boolean; children: ReactNode }) {
  return <section className={`notification-panel min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5${wide ? ' xl:col-span-2' : ''}`}>
    <h3 className="mb-4 flex items-center gap-2.5 border-b border-border/60 pb-3 text-sm font-bold text-foreground">{Icon ? <Icon aria-hidden="true" className="h-4 w-4 text-primary" /> : <span aria-hidden="true" className="h-4 w-1 rounded-sm bg-primary" />}{title}</h3>
    <div className="notification-section-grid grid grid-cols-1 gap-y-3">{children}</div>
  </section>;
}

export function NotificationWorkspace({ fields, dynamicFields, items, causes, tasks, activities, activeTab, onTabChange, durationUnit, durationUnitControl, revisionEditable, revisionValue, onRevisionChange, requiredTimes, showDatesTab, completionDates, inspectionEditable, onInspectionChange }: Props) {
  const [innerTab, setInnerTabState] = useState('parts');
  useEffect(() => { if (activeTab === 'Tasks') setInnerTabState('tasks'); else if (activeTab === 'Activities') setInnerTabState('activities'); }, [activeTab]);
  const durationFields = dynamicFields.filter(field => !isHiddenHeaderField(field) && isBreakdownDuration(field));
  const isDurationUnit = (field: Field) => [field.key, field.label].some(value => /^(maueh|downtimeunit|breakdowndurationunit)$/.test(value.toLowerCase().replace(/[^a-z0-9]/g, '')));
  const unitFields = dynamicFields.filter(field => !isHiddenHeaderField(field) && isDurationUnit(field));
  const effectFields = visibleFields(dynamicFields, 'effect');
  const { start: startFields, endDate: endDateFields, endTime: endTimeFields, other: otherEndFields } = splitMalfunctionFields(orderedMalfunctionFields(dynamicFields).filter(field => !isBreakdownDuration(field) && !isDurationUnit(field) && groupFor(field) !== 'effect'));
  const renderDynamic = (group: string) => visibleFields(dynamicFields, group).map(field => <div key={field.key} className={group === 'longText' ? 'lg:col-span-2' : undefined}>{field.node}</div>);
  const [localStartTime, setLocalStartTime] = useState('');
  const [localEndTime, setLocalEndTime] = useState('');
  useEffect(() => {
    if (!requiredTimes?.seq) return;
    if (requiredTimes.start) setLocalStartTime(requiredTimes.start);
    if (requiredTimes.end) setLocalEndTime(requiredTimes.end);
  }, [requiredTimes?.seq, requiredTimes?.start, requiredTimes?.end]);
  // Render-only placement: the configured SAP time field keeps its own state and request binding.
  const requiredTime = (label: string, keys: string[], local: string, setLocal: (value: string) => void) => {
    const field = dynamicFields.find(f => keys.includes(f.key.toUpperCase()));
    if (field) return <div className="min-w-0">{field.node}</div>;
    return <div className="space-y-1.5"><Label className="text-xs">{label}</Label><SapTimeInput aria-label={label} value={local} onChange={setLocal} disabled={revisionEditable === false} /></div>;
  };
  const referenceField = (label: string) => {
    const words = label.toLowerCase().replace(/[^a-z0-9]/g, '');
    const aliases: Record<string, string[]> = {
      malfunctionenddate: ['endmlfndate', 'endmlfendate', 'endofmalfunctiondate'],
      malfunctionendtime: ['endmlfntime', 'endofmalfunctiontime'],
      breakdownduration: ['downtime'],
      breakdowndurationunit: ['maueh', 'downtimeunit'],
      functionallocationaffected: ['malfunctiontplnr'],
      equipmentaffected: ['malfunctionequipment'],
    };
    const accepted = [words, ...(aliases[words] || [])];
    const exists = dynamicFields.some(field => [field.key, field.label].some(value => accepted.includes(value.toLowerCase().replace(/[^a-z0-9]/g, ''))));
    if (!exists && words === 'breakdowndurationunit' && durationUnitControl) return <div key={label} className="space-y-1.5"><Label className="text-xs">{label}</Label>{durationUnitControl}</div>;
    if (!exists && words === 'revision' && revisionEditable && onRevisionChange) return <div key={label} className="space-y-1.5"><Label className="text-xs">{label}</Label><div className="flex items-center gap-1"><Input aria-label={label} value={revisionValue || ''} onChange={event => onRevisionChange(event.target.value)} /><SapF4PickerButton field="revnr" label="Revision" onSelect={value => onRevisionChange(value)} /></div></div>;
    return exists ? null : <div key={label} className="space-y-1.5"><Label className="text-xs">{label}</Label><Input aria-label={label} value={words === 'breakdowndurationunit' ? durationUnit || '' : ''} readOnly className="bg-muted/30" title="No mapped API field is available" /></div>;
  };
  const ro = (label: string, value?: string) => <div key={label} className="space-y-1.5"><Label className="text-xs">{label}</Label><Input aria-label={label} value={value || ''} readOnly className="bg-muted/30" /></div>;
  const topTab = activeTab === 'Tasks' || activeTab === 'Activities' ? 'Items' : activeTab;
  return <Tabs value={topTab} onValueChange={onTabChange} className="notification-tabs min-w-0">
    <div className="notification-tabbar overflow-x-auto border-b border-border">
      <TabsList aria-label="Notification sections" className="h-auto w-max justify-start gap-1 rounded-none bg-transparent p-0">
        {(showDatesTab ? [...tabs, 'Dates'] : tabs).map((tab, index) => { const Icon = tabIcons[index] ?? CalendarDays; return <TabsTrigger key={tab} value={tab} className="-mb-px h-11 gap-2 rounded-none border-b-2 border-transparent bg-transparent px-4 text-sm font-semibold text-muted-foreground shadow-none transition-colors hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none">{Icon && <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />}{tabLabels[tab] || tab}</TabsTrigger>; })}
      </TabsList>
    </div>
    <div className="min-h-96 pt-5">
      <TabsContent value="Notification" className="mt-0">
        <div className="notification-panel-grid grid grid-cols-1 gap-5 xl:grid-cols-2">
          <Section title="Technical Object" icon={Box}>{fields.functionalLocation}{fields.equipment}{fields.orderType}{effectFields.map(field => <div key={field.key}>{field.node}</div>)}</Section>
          <Section title="Notification Details" icon={ScanSearch}>{fields.type}{fields.description}{fields.notificationBreakdown}{fields.priority}</Section>
          <Section title="Planning & Responsibilities" icon={Users}>{fields.plannerGroup}{fields.workCentre}{fields.reportedBy}{renderDynamic('notification')}</Section>
          <Section title="Dates" icon={CalendarDays}><div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">{fields.notificationDate}{fields.notificationTime}</div><div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">{fields.requiredStart}{requiredTime('Required Start Time', ['DESSTTIME'], localStartTime, setLocalStartTime)}</div><div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">{fields.requiredEnd}{requiredTime('Required End Time', ['DESENDTM', 'DESSENDTM'], localEndTime, setLocalEndTime)}</div>{referenceField('Revision')}</Section>
          <Section title="Long Text" icon={FileText} wide>{renderDynamic('longText')}{!dynamicFields.some(field => groupFor(field) === 'longText') && <div className="space-y-1.5"><Label htmlFor="notification-unmapped-long-text" className="text-xs">Long Text</Label><Textarea id="notification-unmapped-long-text" value="" readOnly rows={3} className="bg-muted/30" title="No mapped API field is available" /></div>}</Section>
        </div>
      </TabsContent>
      <TabsContent value="Malfunction data" className="mt-0">
        <div className="notification-panel-grid grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div className="grid min-w-0 grid-cols-1 gap-5">
            <Section title="Start date" icon={Timer}>{fields.malfunctionStartDate}{fields.malfunctionStartTime}{startFields.map(field => <div key={field.key}>{field.node}</div>)}</Section>
            <Section title="End" icon={Timer}>{endDateFields.length ? endDateFields.map(field => <div key={field.key}>{field.node}</div>) : referenceField('Malfunction End Date')}{endTimeFields.length ? endTimeFields.map(field => <div key={field.key}>{field.node}</div>) : referenceField('Malfunction End Time')}{otherEndFields.map(field => <div key={field.key}>{field.node}</div>)}</Section>
          </div>
          <Section title="Breakdown" icon={Activity}>{fields.breakdown}<div className="notification-duration-row grid min-w-0 grid-cols-2 items-end gap-3"><div className="min-w-0">{durationFields.length ? durationFields.map(field => <div key={field.key}>{field.node}</div>) : referenceField('Breakdown Duration')}</div><div className="min-w-0">{unitFields.length ? unitFields.map(field => <div key={field.key}>{field.node}</div>) : referenceField('Breakdown Duration Unit')}</div></div></Section>
        </div>
      </TabsContent>
      <TabsContent value="Items" className="mt-0">
        <Tabs value={innerTab} onValueChange={setInnerTabState} className="min-w-0"><div className="mb-6 overflow-x-auto"><TabsList className="h-10 w-max gap-1 rounded-md bg-muted/70 p-1"><TabsTrigger value="parts" className="min-w-24 rounded-sm text-xs">Object &amp; Damage Parts</TabsTrigger><TabsTrigger value="causes" className="min-w-24 rounded-sm text-xs">Causes</TabsTrigger><TabsTrigger value="tasks" className="min-w-24 rounded-sm text-xs">Tasks</TabsTrigger><TabsTrigger value="activities" className="min-w-24 rounded-sm text-xs">Activities</TabsTrigger></TabsList></div><TabsContent value="parts">{items}</TabsContent><TabsContent value="causes">{causes}</TabsContent><TabsContent value="tasks">{tasks}</TabsContent><TabsContent value="activities">{activities}</TabsContent></Tabs>
      </TabsContent>
      {showDatesTab && <TabsContent value="Dates" className="mt-0">
        <div className="notification-panel-grid grid grid-cols-1 gap-5 xl:grid-cols-2">
          <Section title="Reported by" icon={Users}>{fields.reportedBy}<div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">{fields.notificationDate}{fields.notificationTime}</div></Section>
          <Section title="Start/End Dates" icon={CalendarDays}><div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">{fields.malfunctionStartDate}{fields.malfunctionStartTime}</div><div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">{endDateFields.length ? endDateFields.map(field => <div key={field.key}>{field.node}</div>) : referenceField('Malfunction End Date')}{endTimeFields.length ? endTimeFields.map(field => <div key={field.key}>{field.node}</div>) : referenceField('Malfunction End Time')}</div><div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">{fields.requiredStart}{requiredTime('Required Start Time', ['DESSTTIME'], localStartTime, setLocalStartTime)}</div><div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">{fields.requiredEnd}{requiredTime('Required End Time', ['DESENDTM', 'DESSENDTM'], localEndTime, setLocalEndTime)}</div></Section>
          <Section title="Completion Dates" icon={CalendarDays}><div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">{ro('Completion Date', completionDates?.completionDate)}{ro('Completion Time', completionDates?.completionTime)}</div><div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">{ro('Reference Date', completionDates?.referenceDate)}{ro('Reference Time', completionDates?.referenceTime)}</div><div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">{inspectionEditable && onInspectionChange ? <><div className="space-y-1.5"><Label className="text-xs">Person Responsible for Tech. Inspection</Label><Input aria-label="Person Responsible for Tech. Inspection" maxLength={12} value={completionDates?.inspectionBy || ''} onChange={e => onInspectionChange({ by: e.target.value.slice(0, 12) })} /></div><div className="space-y-1.5"><Label className="text-xs">Date of Technical Inspection</Label><Input type="date" aria-label="Date of Technical Inspection" value={completionDates?.inspectionOn || ''} onChange={e => onInspectionChange({ on: e.target.value })} /></div></> : <>{ro('Person Responsible for Tech. Inspection', completionDates?.inspectionBy)}{ro('Date of Technical Inspection', completionDates?.inspectionOn)}</>}</div></Section>
        </div>
      </TabsContent>}
    </div>
  </Tabs>;
}