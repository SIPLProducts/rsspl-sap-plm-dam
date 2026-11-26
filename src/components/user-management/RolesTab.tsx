import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MoreHorizontal, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import type { UmRole, UmUser } from '@/lib/userManagement';
import { roleUserCount } from '@/lib/userManagementRoles';
import { RoleDialog } from './RoleDialog';

export const RolesTab = ({ roles, users, onSave, onDelete }: {
  roles: UmRole[]; users: UmUser[]; onSave: (role: UmRole) => void; onDelete: (role: UmRole) => void;
}) => {
  const [dialog, setDialog] = useState<{ role?: UmRole } | null>(null);
  return <>
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-col gap-3 border-b sm:flex-row sm:items-center sm:justify-between space-y-0">
        <CardTitle className="flex items-center gap-3 text-base"><ShieldCheck className="h-5 w-5" />Application roles</CardTitle>
        <Button className="self-start sm:self-auto" onClick={() => setDialog({})}><Plus className="mr-2 h-4 w-4" />Create Role</Button>
      </CardHeader>
      <CardContent className="p-0">
        <Table><TableHeader className="bg-muted/50"><TableRow>
          {['Role', 'Code', 'Description', 'Type', 'Users', 'Actions'].map(title => <TableHead key={title} className={title === 'Actions' ? 'text-right px-6' : 'px-6 text-foreground'}>{title}</TableHead>)}
        </TableRow></TableHeader><TableBody>
          {!roles.length && <TableRow><TableCell colSpan={6} className="py-12 text-center text-muted-foreground">No roles yet</TableCell></TableRow>}
          {roles.map(role => <TableRow key={role.id}>
            <TableCell className="px-6 py-5 font-medium">{role.name}</TableCell>
            <TableCell className="px-6 font-mono">{role.code ?? ''}</TableCell>
            <TableCell className="px-6 max-w-sm whitespace-normal">{role.description}</TableCell>
            <TableCell className="px-6"><Badge variant="secondary" className="font-normal">{role.type ?? 'Custom'}</Badge></TableCell>
            <TableCell className="px-6">{roleUserCount(users, role.id)}</TableCell>
            <TableCell className="px-6 text-right"><DropdownMenu><DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={`Actions for role ${role.name}`}><MoreHorizontal className="h-4 w-4" /></Button>
            </DropdownMenuTrigger><DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setDialog({ role })}><Pencil className="h-4 w-4 mr-2" />Edit</DropdownMenuItem>
              <DropdownMenuSeparator /><DropdownMenuItem className="text-destructive" onClick={() => onDelete(role)}><Trash2 className="h-4 w-4 mr-2" />Delete</DropdownMenuItem>
            </DropdownMenuContent></DropdownMenu></TableCell>
          </TableRow>)}
        </TableBody></Table>
        <p className="border-t px-6 py-4 text-sm text-muted-foreground">Assign a role to users from the Users tab. Configure screen access in the Role Screen Permissions tab.</p>
      </CardContent>
    </Card>
    {dialog && <RoleDialog role={dialog.role} roles={roles} onClose={() => setDialog(null)} onSave={onSave} />}
  </>;
};