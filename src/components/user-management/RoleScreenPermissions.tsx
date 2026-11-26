import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ShieldCheck } from 'lucide-react';
import { navSections } from '@/components/layout/AppSidebar';
import { PERMISSION_ACTIONS, type PermissionAction, type UmRole, type UmUser } from '@/lib/userManagement';
import { roleUserCount } from '@/lib/userManagementRoles';

export const RoleScreenPermissions = ({ roles, users, onChange }: {
  roles: UmRole[]; users: UmUser[]; onChange: (role: UmRole, screen: string, action: PermissionAction, checked: boolean) => void;
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = roles.find(r => r.id === selectedId) ?? roles[0];
  const screens = useMemo(() => {
    const all = navSections.flatMap(section => section.items.flatMap(item => item.children?.length
      ? item.children.map(child => ({ key: child.url, label: child.title }))
      : [{ key: item.url, label: item.title }]));
    return all.filter((screen, i) => all.findIndex(s => s.key === screen.key) === i);
  }, []);
  return <Card className="overflow-hidden">
    <CardHeader className="flex flex-col gap-4 border-b sm:flex-row sm:items-center sm:justify-between space-y-0">
      <CardTitle className="flex items-center gap-3 text-base"><ShieldCheck className="h-6 w-6 shrink-0" />Role screen permissions</CardTitle>
      <Select value={selected?.id ?? ''} onValueChange={setSelectedId} disabled={!roles.length}>
        <SelectTrigger className="h-12 w-full sm:w-72" aria-label="Role for screen permissions"><SelectValue placeholder="No roles yet" /></SelectTrigger>
        <SelectContent>{roles.map(role => <SelectItem key={role.id} value={role.id}>{role.name} ({roleUserCount(users, role.id)} users)</SelectItem>)}</SelectContent>
      </Select>
    </CardHeader>
    <CardContent className="space-y-5 p-4 sm:p-6">
      <p className="text-muted-foreground">Users without a custom override inherit these permissions.</p>
      {!selected ? <p className="py-8 text-center text-muted-foreground">No roles yet. Create a role in the Roles tab first.</p> :
        <div className="rounded-md border overflow-auto max-h-[65vh]">
          <Table className="min-w-[760px]"><TableHeader className="sticky top-0 z-10 bg-muted"><TableRow>
            <TableHead className="w-2/5 px-4 text-foreground">Screen</TableHead>
            {PERMISSION_ACTIONS.map(action => <TableHead key={action} className="text-center capitalize text-foreground">{action}</TableHead>)}
          </TableRow></TableHeader><TableBody>{screens.map(screen => <TableRow key={screen.key}>
            <TableCell className="px-4 py-4">{screen.label}</TableCell>
            {PERMISSION_ACTIONS.map(action => <TableCell key={action} className="text-center">
              <Checkbox className="h-5 w-5 rounded-sm" aria-label={`${screen.label} ${action}`} checked={(selected.permissions[screen.key] ?? []).includes(action)} onCheckedChange={checked => onChange(selected, screen.key, action, checked === true)} />
            </TableCell>)}
          </TableRow>)}</TableBody></Table>
        </div>}
    </CardContent>
  </Card>;
};