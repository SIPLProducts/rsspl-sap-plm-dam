import { confirmDialog } from '@/components/shared/ConfirmDialog';
import { createUuid } from '@/lib/uuid';
import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { swalTarget } from '@/lib/swalTarget';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ArrowLeft, RefreshCw, UserPlus, Users } from 'lucide-react';
import { UserList } from '@/components/user-management/UserList';
import { UserForm } from '@/components/user-management/UserForm';
import { RolesTab } from '@/components/user-management/RolesTab';
import { loadSavedRoles, upsertSavedRole, deleteSavedRole, mergeSapRoleCodes } from '@/lib/savedRoles';
import { AuditHistory } from '@/components/user-management/AuditHistory';
import { CreateUserWizard } from '@/components/user-management/CreateUserWizard';
import { createUser, deleteUser, deleteRole as deleteSapRole, editUser, fetchUsers, getSapPassword, type SapUserRow } from '@/lib/userManagementService';
import { getCurrentRole } from '@/lib/roles';
import { emptyUserForm, newOperationId, passwordProblems, type UmAudit, type UmMaster, type UmRole, type UmUser, type UserFormValues, buildCreateUserPayload, buildEditUserPayload, editPlantRoles, displayNameOf, type CreateUserWizardValues } from '@/lib/userManagement';

const LOCAL_NOTE = 'Saved on this screen only – SAP sync not connected yet.';
const toForm = (u: UmUser): UserFormValues => { const pw = getSapPassword(u.sapUserId || u.userId) ?? getSapPassword(u.userId); return { ...emptyUserForm(), ...u, plantRoles: u.plantRoles ?? u.plants.flatMap(plant => u.roleIds.map(roleId => ({ plant, roleId }))), password: pw?.password ?? '', confirmPassword: pw?.confirm ?? '' }; };

const UserRoleManagement = () => {
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState<UmUser[]>([]);
  const [roles, setRoles] = useState<UmRole[]>([]);
  const [departments, setDepartments] = useState<UmMaster[]>([]);
  const [designations, setDesignations] = useState<UmMaster[]>([]);
  const [audit, setAudit] = useState<UmAudit[]>([]);
  const [editing, setEditing] = useState<UmUser | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [resetFor, setResetFor] = useState<UmUser | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [pw, setPw] = useState({ a: '', b: '', err: '' });
  const [viewing, setViewing] = useState<UmUser | null>(null);
  const [loading, setLoading] = useState(false);

  const toUmUser = (r: SapUserRow, rs: UmRole[]): UmUser => {
    const roleId = (code: string) => rs.find(x => (x.code ?? '').toUpperCase() === code.toUpperCase())?.id ?? code;
    const plantRoles = r.plantRoles.map(p => ({ plant: p.plant, roleId: roleId(p.role) }));
    return { id: `sap-${r.userId}`, userId: r.userId, username: r.userId, sapUserId: r.userId,
      name: [r.firstName, r.lastName].filter(Boolean).join(' '), firstName: r.firstName, lastName: r.lastName,
      email: r.email, phone: r.contact, plantRoles,
      plants: [...new Set(plantRoles.map(p => p.plant).filter(Boolean))], roleIds: [...new Set(plantRoles.map(p => p.roleId).filter(Boolean))],
      department: '', designation: '', status: r.status.toUpperCase() === 'ACTIVE' ? 'Active' : 'Inactive', createdAt: '' };
  };
  const loadUsers = useCallback(async (notify: boolean) => {
    setLoading(true);
    const [res, saved] = await Promise.all([
      fetchUsers(),
      loadSavedRoles().then(roles => ({ roles, error: '' })).catch(e => ({ roles: [] as UmRole[], error: e instanceof Error ? e.message : 'Roles could not be loaded.' })),
    ]);
    setLoading(false);
    setRoles(rs => {
      const next = saved.error ? [] : mergeSapRoleCodes(saved.roles.length || !rs.length ? saved.roles : rs, res.ok ? res.users.flatMap(u => u.plantRoles.map(p => p.role)) : []);
      if (res.ok) setUsers(res.users.map(r => toUmUser(r, next)));
      return next;
    });
    if (!res.ok || saved.error) {
      const text = [!res.ok ? res.message : '', saved.error].filter(Boolean).join(' ');
      if (notify || res.connected || saved.error) Swal.fire({ icon: 'error', title: 'User Management could not be loaded', text, confirmButtonColor: 'hsl(var(--primary))' });
      if (!res.ok) return;
    }
    if (notify && !saved.error) Swal.fire({ icon: 'success', title: 'Users loaded', text: res.message, confirmButtonColor: 'hsl(var(--primary))' });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { loadUsers(false); }, [loadUsers]);

  const log = (action: string, targetUser: string) => setAudit(a => [{ operationId: newOperationId(), action, targetUser, doneBy: getCurrentRole(), timestamp: new Date().toISOString(), status: 'Local only', sapMessage: 'SAP not connected' }, ...a]);
  const done = (title: string) => Swal.fire({ icon: 'success', title, text: LOCAL_NOTE, confirmButtonColor: 'hsl(var(--primary))' });
  const confirm = (title: string, text: string) => confirmDialog({ title, description: text, confirmText: 'Delete', cancelText: 'Cancel', destructive: true });

  const create = (v: UserFormValues) => {
    const { password: _p, confirmPassword: _c, ...rest } = v;
    setUsers(u => [...u, { ...rest, id: createUuid(), userId: rest.userId.trim().toUpperCase(), createdAt: new Date().toISOString() }]);
    log('Add User', v.userId.trim().toUpperCase()); setFormKey(k => k + 1); setTab('users'); done('User created');
  };
  const createFromWizard = async (v: CreateUserWizardValues) => {
    const res = await createUser(buildCreateUserPayload(v, roles));
    const id = v.userId.trim();
    setAudit(a => [{ operationId: newOperationId(), action: 'Add User', targetUser: id, doneBy: getCurrentRole(), timestamp: new Date().toISOString(), status: res.ok ? 'Success' : 'Failed', sapMessage: res.message }, ...a]);
    if (!res.ok) {
      await Swal.fire({ target: swalTarget(), icon: 'error', title: 'User not created', text: res.message, confirmButtonColor: 'hsl(var(--primary))' });
      return;
    }
    setUsers(u => [...u, {
      id: createUuid(), userId: id, username: id, sapUserId: id, name: displayNameOf(v),
      firstName: v.firstName.trim(), lastName: v.lastName.trim(), email: v.email.trim(), phone: v.phone.trim(),
      plantRoles: v.plantRoles, plants: [...new Set(v.plantRoles.map(r => r.plant))], roleIds: [...new Set(v.plantRoles.map(r => r.roleId))],
      department: '', designation: '', status: 'Active', createdAt: new Date().toISOString(),
    }]);
    setWizardOpen(false); setTab('users');
    await Swal.fire({ icon: 'success', title: 'User created', text: res.message, confirmButtonColor: 'hsl(var(--primary))' });
    loadUsers(false);
  };
  const save = async (v: UserFormValues) => {
    if (!editing) return;
    const res = await editUser(buildEditUserPayload(v, editing, roles));
    setAudit(a => [{ operationId: newOperationId(), action: 'Edit User', targetUser: editing.userId, doneBy: getCurrentRole(), timestamp: new Date().toISOString(), status: res.ok ? 'Success' : 'Failed', sapMessage: res.message }, ...a]);
    if (!res.ok) { await Swal.fire({ icon: 'error', title: 'User not updated', text: res.message, confirmButtonColor: 'hsl(var(--primary))' }); return; }
    const { password: _p, confirmPassword: _c, ...rest } = v;
    const parts = rest.name.trim().split(/\s+/);
    const nameChanged = rest.name.trim() !== editing.name.trim();
    setUsers(us => us.map(u => u.id === editing.id ? { ...u, ...rest, userId: u.userId, sapUserId: u.sapUserId, plantRoles: editPlantRoles(v, editing),
      firstName: nameChanged ? parts[0] ?? '' : u.firstName, lastName: nameChanged ? parts.slice(1).join(' ') : u.lastName } : u));
    setEditing(null); setTab('users');
    await Swal.fire({ icon: 'success', title: 'User updated', text: res.message, confirmButtonColor: 'hsl(var(--primary))' });
    loadUsers(false);
  };
  const del = async (u: UmUser) => {
    if (deleting) return;
    if (!(await confirm(`Delete ${u.userId}?`, 'The user will be deleted in SAP. This cannot be undone.'))) return;
    setDeleting(true);
    const res = await deleteUser(u.sapUserId || u.userId).finally(() => setDeleting(false));
    setAudit(a => [{ operationId: newOperationId(), action: 'Delete User', targetUser: u.userId, doneBy: getCurrentRole(), timestamp: new Date().toISOString(), status: res.ok ? 'Success' : 'Failed', sapMessage: res.message }, ...a]);
    if (!res.ok) { await Swal.fire({ icon: 'error', title: 'User not deleted', text: res.message, confirmButtonColor: 'hsl(var(--primary))' }); return; }
    setUsers(us => us.filter(x => x.id !== u.id));
    await Swal.fire({ icon: 'success', title: 'User deleted', text: res.message, confirmButtonColor: 'hsl(var(--primary))' });
    loadUsers(false);
  };
  const doReset = () => {
    if (!resetFor) return;
    const probs = passwordProblems(pw.a);
    if (probs.length) return setPw(p => ({ ...p, err: `Needs ${probs.join(', ')}` }));
    if (pw.a !== pw.b) return setPw(p => ({ ...p, err: 'Passwords do not match' }));
    log('Reset Password', resetFor.userId); setResetFor(null); setPw({ a: '', b: '', err: '' }); done('Password reset');
  };

  const tabs = [
    { v: 'users', label: 'Users' },
    { v: 'roles', label: 'Roles' },
    { v: 'audit', label: 'Permission Audit' },
  ];
  const deleteRole = async (r: UmRole) => {
    if (users.some(u => u.roleIds.includes(r.id))) return Swal.fire({ icon: 'error', title: 'Role in use', text: 'Remove this role from its users first.' });
    if (deleting || !(await confirm(`Delete role ${r.name}?`, 'The role will be deleted in SAP. This cannot be undone.'))) return;
    setDeleting(true);
    const res = await deleteSapRole(r.code ?? r.name).finally(() => setDeleting(false));
    setAudit(a => [{ operationId: newOperationId(), action: 'Delete Role', targetUser: r.code ?? r.name, doneBy: getCurrentRole(), timestamp: new Date().toISOString(), status: res.ok ? 'Success' : 'Failed', sapMessage: res.message }, ...a]);
    if (!res.ok) { await Swal.fire({ icon: 'error', title: 'Role not deleted', text: res.message, confirmButtonColor: 'hsl(var(--primary))' }); return; }
    try { await deleteSavedRole(r); } catch { /* role may exist only on SAP users */ }
    setRoles(rs => rs.filter(x => x.id !== r.id));
    await Swal.fire({ icon: 'success', title: 'Role deleted', text: res.message, confirmButtonColor: 'hsl(var(--primary))' });
    loadUsers(false);
  };

  return (
    <div className="-m-3 sm:-m-4 md:-m-6">
      <div className="flex flex-col gap-4 border-b bg-card px-4 py-6 md:flex-row md:items-center md:justify-between md:px-8">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border bg-muted text-foreground"><Users className="h-6 w-6" /></div>
          <div><h1 className="text-2xl font-semibold tracking-tight">User Management</h1>
            <p className="text-muted-foreground">Manage application users, plant access, roles and acting SAP User IDs.</p></div>
        </div>
        <div className="flex gap-2 self-start md:self-auto">
          <Button variant="outline" onClick={() => loadUsers(true)} disabled={loading}><RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />Refresh</Button>
          <Button onClick={() => setWizardOpen(true)}><UserPlus className="h-4 w-4 mr-2" />Create User</Button>
        </div>
      </div>
      <div className="px-4 py-6 md:px-8">
      <Tabs value={tab} onValueChange={t => { setEditing(null); setTab(t); }} className="space-y-6">
        <div className="overflow-x-auto"><TabsList className="h-auto rounded-lg border bg-muted p-1">
          {tabs.map(t => <TabsTrigger key={t.v} value={t.v} className="px-4 py-2 text-sm">{t.label}</TabsTrigger>)}
        </TabsList></div>
        <TabsContent value="users">{editing
          ? <div className="space-y-3"><Button variant="ghost" size="sm" onClick={() => setEditing(null)}><ArrowLeft className="h-4 w-4 mr-1" />Back to users</Button>
              <UserForm key={editing.id} mode="edit" initial={toForm(editing)} users={users} editingId={editing.id} roles={roles} onSubmit={save} onCancel={() => setEditing(null)} /></div>
          : <UserList users={users} roles={roles} onView={u => setViewing(u)} onEdit={u => setEditing(u)} onReset={u => { setResetFor(u); setPw({ a: '', b: '', err: '' }); }} onDelete={del} />}</TabsContent>
        <TabsContent value="roles"><RolesTab roles={roles} users={users} onSave={async role => {
          const exists = roles.some(r => r.id === role.id);
          setRoles(current => exists ? current.map(r => r.id === role.id ? role : r) : [...current, role]);
          try {
            const stored = await upsertSavedRole(role);
            setRoles(current => current.map(r => r.id === role.id ? stored : r));
            log(exists ? 'Edit Role' : 'Create Role', role.name);
            return true;
          } catch (e) {
            setRoles(current => exists ? current.map(r => r.id === role.id ? roles.find(x => x.id === role.id) ?? r : r) : current.filter(r => r.id !== role.id));
            Swal.fire({ icon: 'warning', title: 'Role not stored', text: `SAP accepted the role, but the app could not keep it for later: ${(e as Error).message}` });
            return false;
          }
        }} onDelete={deleteRole} /></TabsContent>
        <TabsContent value="audit"><AuditHistory entries={audit} /></TabsContent>
      </Tabs>
      </div>

      <CreateUserWizard open={wizardOpen} onOpenChange={setWizardOpen} users={users} roles={roles} onCreate={createFromWizard} />
      <Dialog open={!!viewing} onOpenChange={o => !o && setViewing(null)}>
        <DialogContent className="max-w-lg"><DialogHeader><DialogTitle>User details – {viewing?.userId}</DialogTitle>
          <DialogDescription>Read-only details from SAP.</DialogDescription></DialogHeader>
          {viewing && <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {([['User ID', viewing.userId], ['Display Name', viewing.name], ['First Name', viewing.firstName ?? ''], ['Last Name', viewing.lastName ?? ''], ['Email', viewing.email], ['Contact', viewing.phone], ['Status', viewing.status]] as [string, string][]).map(([l, v]) => (
                <div key={l} className="space-y-1.5"><Label>{l}</Label><Input value={v} readOnly disabled /></div>))}
            </div>
            <div className="space-y-1.5"><Label>Plant access</Label>
              <div className="rounded-md border divide-y text-sm">{(viewing.plantRoles ?? []).length ? viewing.plantRoles!.map((p, i) => (
                <div key={i} className="grid grid-cols-2 px-3 py-2"><span className="font-mono">{p.plant}</span><span>{roles.find(r => r.id === p.roleId)?.name ?? p.roleId}</span></div>))
                : <div className="px-3 py-2 text-muted-foreground">No plant access</div>}</div></div>
          </div>}
          <DialogFooter><Button variant="outline" onClick={() => setViewing(null)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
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
