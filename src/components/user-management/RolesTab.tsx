import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Pencil, Plus, Shield, Trash2 } from 'lucide-react';
import type { UmRole, UmUser } from '@/lib/userManagement';
import { roleScreens } from '@/lib/userManagementRoles';
import { RoleDialog } from './RoleDialog';

export const RolesTab = ({ roles, onSave, onDelete }: {
  roles: UmRole[]; users: UmUser[]; onSave: (role: UmRole) => void | boolean | Promise<void | boolean>; onDelete: (role: UmRole) => void;
}) => {
  const [dialog, setDialog] = useState<{ role?: UmRole } | null>(null);
  return <>
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="border-b pb-3 text-xl">Role Management</CardTitle>
        <Button onClick={() => setDialog({})}><Plus className="mr-2 h-4 w-4" />Add Role</Button>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-lg border"><Table className="min-w-[640px]"><TableHeader className="bg-muted/50"><TableRow>
          <TableHead className="px-6">Role Name</TableHead><TableHead className="px-6">Role Description</TableHead>
          <TableHead className="px-6 text-center">Screen Permissions</TableHead><TableHead className="px-6 text-center">Actions</TableHead>
        </TableRow></TableHeader><TableBody>
          {!roles.length && <TableRow><TableCell colSpan={4} className="py-12 text-center text-muted-foreground">No roles yet</TableCell></TableRow>}
          {roles.map(role => <TableRow key={role.id}>
            <TableCell className="px-6 py-4"><span className="inline-block rounded-full border px-4 py-1.5">{role.name}</span></TableCell>
            <TableCell className="px-6 text-muted-foreground whitespace-normal">{role.description}</TableCell>
            <TableCell className="px-6 text-center"><Button variant="outline" className="bg-muted/40" onClick={() => setDialog({ role })}>
              <Shield className="mr-2 h-4 w-4" />Screens ({roleScreens(role).length})</Button></TableCell>
            <TableCell className="px-6 text-center whitespace-nowrap">
              <Button variant="ghost" size="icon" aria-label={`Edit role ${role.name}`} onClick={() => setDialog({ role })}><Pencil className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" aria-label={`Delete role ${role.name}`} onClick={() => onDelete(role)}><Trash2 className="h-4 w-4" /></Button>
            </TableCell>
          </TableRow>)}
        </TableBody></Table></div>
      </CardContent>
    </Card>
    {dialog && <RoleDialog role={dialog.role} roles={roles} onClose={() => setDialog(null)} onSave={onSave} />}
  </>;
};
