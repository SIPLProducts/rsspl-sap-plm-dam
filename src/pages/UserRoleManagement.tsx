import { useState } from 'react';
import Swal from 'sweetalert2';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/shared/StatusBadges';
import { Building2, BadgeCheck, Factory, History, Plus, ShieldCheck, UserPlus, Users, Pencil } from 'lucide-react';
import { UserList } from '@/components/user-management/UserList';
import { UserForm } from '@/components/user-management/UserForm';
import { RolesPermissions } from '@/components/user-management/RolesPermissions';
import { MasterList } from '@/components/user-management/MasterList';
import { PlantAssignments } from '@/components/user-management/PlantAssignments';
import { AuditHistory } from '@/components/user-management/AuditHistory';
import { CreateUserWizard } from '@/components/user-management/CreateUserWizard';
import { createUser } from '@/lib/userManagementService';
import { EmptyState } from '@/components/user-management/EmptyState';
import { getCurrentRole } from '@/lib/roles';
import { emptyUserForm, newOperationId, passwordProblems, type UmAudit, type UmMaster, type UmRole, type UmUser, type UserFormValues, buildCreateUserPayload, displayNameOf, type CreateUserWizardValues } from '@/lib/userManagement';

const LOCAL_NOTE = 'Saved on this screen only – SAP sync not connected yet.';
const toForm = (u: UmUser): UserFormValues => ({ ...emptyUserForm(), ...u, password: '', confirmPassword: '' });

const UserRoleManagement = () => {
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState<UmUser[]>([]);
  const [roles, setRoles] = useState<UmRole[]>([]);
  const [departments, setDepartments] = useState<UmMaster[]>([]);
  const [designations, setDesignations] = useState<UmMaster[]>([]);
  const [audit, setAudit] = useState<UmAudit[]>([]);
  const [editing, setEditing] = useState<UmUser | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [resetFor, setResetFor] = useState<UmUser | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [pw, setPw] = useState({ a: '', b: '', err: '' });

  const log = (action: string, targetUser: string) => setAudit(a => [{ operationId: newOperationId(), action, targetUser, doneBy: getCurrentRole(), timestamp: new Date().toISOString(), status: 'Local only', sapMessage: 'SAP not connected' }, ...a]);
  const done = (title: string) => Swal.fire({ icon: 'success', title, text: LOCAL_NOTE, confirmButtonColor: 'hsl(var(--primary))' });
  const confirm = async (title: string, text: string) => (await Swal.fire({ icon: 'warning', title, text, showCancelButton: true, confirmButtonText: 'Yes', cancelButtonText: 'No', confirmButtonColor: 'hsl(var(--destructive))' })).isConfirmed;

  const create = (v: UserFormValues) => {
    const { password: _p, confirmPassword: _c, ...rest } = v;
    setUsers(u => [...u, { ...rest, id: crypto.randomUUID(), userId: rest.userId.trim().toUpperCase(), createdAt: new Date().toISOString() }]);
    log('Add User', v.userId.trim().toUpperCase()); setFormKey(k => k + 1); setTab('users'); done('User created');
  };
  const createFromWizard = async (v: CreateUserWizardValues) => {
    const res = await createUser(buildCreateUserPayload(v, roles));
    const id = v.userId.trim();
    setUsers(u => [...u, {
      id: crypto.randomUUID(), userId: id, username: id, sapUserId: id, name: displayNameOf(v),
      firstName: v.firstName.trim(), lastName: v.lastName.trim(), email: v.email.trim(), phone: v.phone.trim(),
      plantRoles: v.plantRoles, plants: [...new Set(v.plantRoles.map(r => r.plant))], roleIds: [...new Set(v.plantRoles.map(r => r.roleId))],
      department: '', designation: '', status: res.ok ? 'Active' : 'Inactive', createdAt: new Date().toISOString(),
    }]);
    setAudit(a => [{ operationId: newOperationId(), action: 'Add User', targetUser: id, doneBy: getCurrentRole(), timestamp: new Date().toISOString(), status: res.connected ? (res.ok ? 'Success' : 'Failed') : 'Local only', sapMessage: res.message }, ...a]);
    setWizardOpen(false); setTab('users');
    Swal.fire({ icon: res.ok ? 'success' : 'info', title: 'User created', text: res.message, confirmButtonColor: 'hsl(var(--primary))' });
  };
  const save = (v: UserFormValues) => {
    if (!editing) return;
    const { password: _p, confirmPassword: _c, ...rest } = v;
    const rolesChanged = rest.roleIds.join() !== editing.roleIds.join(); const plantsChanged = rest.plants.join() !== editing.plants.join();
    setUsers(us => us.map(u => u.id === editing.id ? { ...u, ...rest, userId: u.userId, sapUserId: u.sapUserId } : u));
    log('Edit User', editing.userId); if (rolesChanged) log('Role Change', editing.userId); if (plantsChanged) log('Plant Assignment', editing.userId);
    setEditing(null); setTab('users'); done('User updated');
  };
  const del = async (u: UmUser) => {
    if (!(await confirm(`Delete ${u.userId}?`, 'Once SAP is connected, the user is removed in SAP first and only then here.'))) return;
    setUsers(us => us.filter(x => x.id !== u.id)); log('Delete User', u.userId); done('User deleted');
  };
  const doReset = () => {
    if (!resetFor) return;
    const probs = passwordProblems(pw.a);
    if (probs.length) return setPw(p => ({ ...p, err: `Needs ${probs.join(', ')}` }));
    if (pw.a !== pw.b) return setPw(p => ({ ...p, err: 'Passwords do not match' }));
    log('Reset Password', resetFor.userId); setResetFor(null); setPw({ a: '', b: '', err: '' }); done('Password reset');
  };

  const tabs = [
    { v: 'users', label: `Users (${users.length})`, icon: Users },
    { v: 'create', label: 'Create User', icon: UserPlus },
    { v: 'edit', label: 'Edit User', icon: Pencil },
    { v: 'roles', label: `Roles & Permissions (${roles.length})`, icon: ShieldCheck },
    { v: 'departments', label: 'Departments', icon: Building2 },
    { v: 'designations', label: 'Designations', icon: BadgeCheck },
    { v: 'plants', label: 'Plant Assignments', icon: Factory },
    { v: 'audit', label: 'Audit History', icon: History },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="User Management" description="Admin — Manage users, roles, plants and access">
        <Button onClick={() => setWizardOpen(true)}><Plus className="h-4 w-4 mr-2" />Create User</Button>
      </PageHeader>
      <Tabs value={tab} onValueChange={t => t === 'create' ? setWizardOpen(true) : setTab(t)}>
        <div className="overflow-x-auto -mx-1 px-1"><TabsList className="h-auto flex-wrap justify-start gap-1">
          {tabs.map(t => <TabsTrigger key={t.v} value={t.v} className="gap-1.5"><t.icon className="h-4 w-4" />{t.label}</TabsTrigger>)}
        </TabsList></div>
        <TabsContent value="users"><UserList users={users} roles={roles} onEdit={u => { setEditing(u); setTab('edit'); }} onReset={u => { setResetFor(u); setPw({ a: '', b: '', err: '' }); }} onDelete={del} /></TabsContent>
        <TabsContent value="create"><UserForm key={`c${formKey}`} mode="create" initial={emptyUserForm()} users={users} roles={roles} departments={departments} designations={designations} onSubmit={create} onCancel={() => setTab('users')} /></TabsContent>
        <TabsContent value="edit">{editing
          ? <UserForm key={editing.id} mode="edit" initial={toForm(editing)} users={users} editingId={editing.id} roles={roles} departments={departments} designations={designations} onSubmit={save} onCancel={() => { setEditing(null); setTab('users'); }} />
          : <EmptyState icon={Pencil} title="No user selected" hint="Pick Edit on a user in the Users list." />}</TabsContent>
        <TabsContent value="roles"><RolesPermissions roles={roles} onChange={setRoles} onDelete={async r => {
          if (users.some(u => u.roleIds.includes(r.id))) return Swal.fire({ icon: 'error', title: 'Role in use', text: 'Remove this role from its users first.' });
          if (await confirm(`Delete role ${r.name}?`, 'This cannot be undone.')) { setRoles(rs => rs.filter(x => x.id !== r.id)); log('Role Change', `Role ${r.name} deleted`); }
        }} /></TabsContent>
        <TabsContent value="departments"><MasterList title="Departments" icon={Building2} items={departments} onChange={setDepartments} onDelete={async d => { if (await confirm(`Delete ${d.name}?`, 'Users keep their current value.')) setDepartments(x => x.filter(i => i.id !== d.id)); }} /></TabsContent>
        <TabsContent value="designations"><MasterList title="Designations" icon={BadgeCheck} items={designations} onChange={setDesignations} onDelete={async d => { if (await confirm(`Delete ${d.name}?`, 'Users keep their current value.')) setDesignations(x => x.filter(i => i.id !== d.id)); }} /></TabsContent>
        <TabsContent value="plants"><PlantAssignments users={users} onSet={(u, plants) => { setUsers(us => us.map(x => x.id === u.id ? { ...x, plants } : x)); log('Plant Assignment', u.userId); }} /></TabsContent>
        <TabsContent value="audit"><AuditHistory entries={audit} /></TabsContent>
      </Tabs>

      <CreateUserWizard open={wizardOpen} onOpenChange={setWizardOpen} users={users} roles={roles} onCreate={createFromWizard} />
      <Dialog open={!!resetFor} onOpenChange={o => !o && setResetFor(null)}>
        <DialogContent><DialogHeader><DialogTitle>Reset password – {resetFor?.userId}</DialogTitle>
          <DialogDescription>Once SAP is connected, the SAP password is changed first, then the app password.</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5"><Label htmlFor="um-np">New password</Label><Input id="um-np" type="password" value={pw.a} onChange={e => setPw({ ...pw, a: e.target.value, err: '' })} /></div>
            <div className="space-y-1.5"><Label htmlFor="um-np2">Confirm password</Label><Input id="um-np2" type="password" value={pw.b} onChange={e => setPw({ ...pw, b: e.target.value, err: '' })} /></div>
            {pw.err && <p className="text-xs text-destructive">{pw.err}</p>}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setResetFor(null)}>Cancel</Button><Button onClick={doReset}>Reset Password</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UserRoleManagement;
