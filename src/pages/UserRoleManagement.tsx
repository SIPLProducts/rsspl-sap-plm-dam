import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { PageHeader } from '@/components/shared/StatusBadges';
import { Plus, Pencil, Trash2, Users, ShieldCheck, Search, Factory } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

/* ── mock data ── */
interface AppRole {
  id: string;
  name: string;
  description: string;
  plant: string;
  permissions: string[];
}

interface AppUser {
  id: string;
  userId: string;
  name: string;
  email: string;
  plant: string;
  roles: string[];     // role ids
  status: 'Active' | 'Inactive';
  createdAt: string;
}

const plants = ['1710 - Main Plant', '1710 - Main Plant', '1710 - Main Plant'];

const defaultPermissions = [
  'View Dashboard', 'Create Work Order', 'Approve Work Order',
  'Create Notification', 'Manage Equipment', 'Manage Inventory',
  'View Reports', 'Manage Users', 'Manage Roles',
];

const initialRoles: AppRole[] = [
  { id: 'R1', name: 'Admin', description: 'Full access to all features', plant: '1710 - Main Plant', permissions: [...defaultPermissions] },
  { id: 'R2', name: 'Manager', description: 'Approve and manage operations', plant: '1710 - Main Plant', permissions: ['View Dashboard', 'Create Work Order', 'Approve Work Order', 'Create Notification', 'View Reports'] },
  { id: 'R3', name: 'Technician', description: 'Execute and update work orders', plant: '1710 - Main Plant', permissions: ['View Dashboard', 'Create Work Order', 'Create Notification', 'Manage Equipment'] },
  { id: 'R4', name: 'Viewer', description: 'Read-only access', plant: '1710 - Main Plant', permissions: ['View Dashboard', 'View Reports'] },
];

const initialUsers: AppUser[] = [
  { id: 'U1', userId: 'ADMIN01', name: 'Rajesh Kumar', email: 'rajesh@plant.com', plant: '1710 - Main Plant', roles: ['R1'], status: 'Active', createdAt: '2025-01-15' },
  { id: 'U2', userId: 'MGR001', name: 'Priya Sharma', email: 'priya@plant.com', plant: '1710 - Main Plant', roles: ['R2'], status: 'Active', createdAt: '2025-02-10' },
  { id: 'U3', userId: 'TECH01', name: 'Suresh Patel', email: 'suresh@plant.com', plant: '1710 - Main Plant', roles: ['R3'], status: 'Active', createdAt: '2025-03-01' },
  { id: 'U4', userId: 'VIEW01', name: 'Anita Desai', email: 'anita@plant.com', plant: '1710 - Main Plant', roles: ['R4'], status: 'Inactive', createdAt: '2025-04-20' },
];

/* ── component ── */
const UserRoleManagement = () => {
  const [activeTab, setActiveTab] = useState<'users' | 'roles'>('users');
  const [users, setUsers] = useState<AppUser[]>(initialUsers);
  const [roles, setRoles] = useState<AppRole[]>(initialRoles);
  const [searchTerm, setSearchTerm] = useState('');
  const [plantFilter, setPlantFilter] = useState('all');

  // dialogs
  const [userDialogOpen, setUserDialogOpen] = useState(false);
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [editingRole, setEditingRole] = useState<AppRole | null>(null);

  // user form
  const [userForm, setUserForm] = useState({ userId: '', name: '', email: '', plant: '', roles: [] as string[], status: 'Active' as 'Active' | 'Inactive' });
  // role form
  const [roleForm, setRoleForm] = useState({ name: '', description: '', plant: '', permissions: [] as string[] });

  const getRoleName = (roleId: string) => roles.find(r => r.id === roleId)?.name ?? roleId;

  /* ── user CRUD ── */
  const openCreateUser = () => {
    setEditingUser(null);
    setUserForm({ userId: '', name: '', email: '', plant: '', roles: [], status: 'Active' });
    setUserDialogOpen(true);
  };
  const openEditUser = (u: AppUser) => {
    setEditingUser(u);
    setUserForm({ userId: u.userId, name: u.name, email: u.email, plant: u.plant, roles: [...u.roles], status: u.status });
    setUserDialogOpen(true);
  };
  const saveUser = () => {
    if (!userForm.userId || !userForm.name || !userForm.plant) { toast.error('Please fill required fields'); return; }
    if (editingUser) {
      setUsers(prev => prev.map(u => u.id === editingUser.id ? { ...u, ...userForm } : u));
      toast.success(`User ${userForm.userId} updated`);
    } else {
      const newUser: AppUser = { id: `U${Date.now()}`, ...userForm, createdAt: new Date().toISOString().slice(0, 10) };
      setUsers(prev => [...prev, newUser]);
      toast.success(`User ${userForm.userId} created`);
    }
    setUserDialogOpen(false);
  };
  const deleteUser = (u: AppUser) => {
    setUsers(prev => prev.filter(x => x.id !== u.id));
    toast.success(`User ${u.userId} deleted`);
  };

  /* ── role CRUD ── */
  const openCreateRole = () => {
    setEditingRole(null);
    setRoleForm({ name: '', description: '', plant: '', permissions: [] });
    setRoleDialogOpen(true);
  };
  const openEditRole = (r: AppRole) => {
    setEditingRole(r);
    setRoleForm({ name: r.name, description: r.description, plant: r.plant, permissions: [...r.permissions] });
    setRoleDialogOpen(true);
  };
  const saveRole = () => {
    if (!roleForm.name || !roleForm.plant) { toast.error('Please fill required fields'); return; }
    if (editingRole) {
      setRoles(prev => prev.map(r => r.id === editingRole.id ? { ...r, ...roleForm } : r));
      toast.success(`Role "${roleForm.name}" updated`);
    } else {
      const newRole: AppRole = { id: `R${Date.now()}`, ...roleForm };
      setRoles(prev => [...prev, newRole]);
      toast.success(`Role "${roleForm.name}" created`);
    }
    setRoleDialogOpen(false);
  };
  const deleteRole = (r: AppRole) => {
    setRoles(prev => prev.filter(x => x.id !== r.id));
    toast.success(`Role "${r.name}" deleted`);
  };

  const togglePermission = (perm: string) => {
    setRoleForm(prev => ({
      ...prev,
      permissions: prev.permissions.includes(perm) ? prev.permissions.filter(p => p !== perm) : [...prev.permissions, perm],
    }));
  };

  const toggleUserRole = (roleId: string) => {
    setUserForm(prev => ({
      ...prev,
      roles: prev.roles.includes(roleId) ? prev.roles.filter(r => r !== roleId) : [...prev.roles, roleId],
    }));
  };

  /* ── filters ── */
  const filteredUsers = users.filter(u => {
    const matchSearch = !searchTerm || u.name.toLowerCase().includes(searchTerm.toLowerCase()) || u.userId.toLowerCase().includes(searchTerm.toLowerCase());
    const matchPlant = plantFilter === 'all' || u.plant === plantFilter;
    return matchSearch && matchPlant;
  });
  const filteredRoles = roles.filter(r => {
    const matchSearch = !searchTerm || r.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchPlant = plantFilter === 'all' || r.plant === plantFilter;
    return matchSearch && matchPlant;
  });

  return (
    <div className="space-y-6">
      <PageHeader title="User & Role Management" description="Admin — Manage users and roles per plant">
        {activeTab === 'users' ? (
          <Button onClick={openCreateUser} className="gradient-primary border-0 text-white">
            <Plus className="h-4 w-4 mr-1" /> Create User
          </Button>
        ) : (
          <Button onClick={openCreateRole} className="gradient-primary border-0 text-white">
            <Plus className="h-4 w-4 mr-1" /> Create Role
          </Button>
        )}
      </PageHeader>

      {/* Tabs */}
      <div className="flex items-center gap-2">
        <Button variant={activeTab === 'users' ? 'default' : 'outline'} onClick={() => setActiveTab('users')} className="gap-1.5">
          <Users className="h-4 w-4" /> Users ({users.length})
        </Button>
        <Button variant={activeTab === 'roles' ? 'default' : 'outline'} onClick={() => setActiveTab('roles')} className="gap-1.5">
          <ShieldCheck className="h-4 w-4" /> Roles ({roles.length})
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by name or ID..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9" />
            </div>
            <Select value={plantFilter} onValueChange={setPlantFilter}>
              <SelectTrigger><SelectValue placeholder="Filter by Plant" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Plants</SelectItem>
                {plants.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* ── Users Table ── */}
      {activeTab === 'users' && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Users className="h-5 w-5 text-primary" /> Users</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Plant</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No users found</TableCell></TableRow>
                )}
                {filteredUsers.map(u => (
                  <TableRow key={u.id}>
                    <TableCell className="font-mono font-medium">{u.userId}</TableCell>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell className="text-muted-foreground">{u.email}</TableCell>
                    <TableCell><Badge variant="outline" className="gap-1"><Factory className="h-3 w-3" />{u.plant.split(' - ')[0]}</Badge></TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {u.roles.map(rId => (
                          <Badge key={rId} className="text-[10px]">{getRoleName(rId)}</Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={u.status === 'Active' ? 'default' : 'secondary'}
                        className={u.status === 'Active' ? 'bg-emerald-500/15 text-emerald-700 border-emerald-300' : ''}>
                        {u.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="icon" variant="ghost" onClick={() => openEditUser(u)}><Pencil className="h-4 w-4" /></Button>
                        <Button size="icon" variant="ghost" className="text-destructive" onClick={() => deleteUser(u)}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* ── Roles Table ── */}
      {activeTab === 'roles' && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /> Roles</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Role ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Plant</TableHead>
                  <TableHead>Permissions</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRoles.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No roles found</TableCell></TableRow>
                )}
                {filteredRoles.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono font-medium">{r.id}</TableCell>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{r.description}</TableCell>
                    <TableCell><Badge variant="outline" className="gap-1"><Factory className="h-3 w-3" />{r.plant.split(' - ')[0]}</Badge></TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {r.permissions.slice(0, 3).map(p => <Badge key={p} variant="secondary" className="text-[10px]">{p}</Badge>)}
                        {r.permissions.length > 3 && <Badge variant="secondary" className="text-[10px]">+{r.permissions.length - 3}</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="icon" variant="ghost" onClick={() => openEditRole(r)}><Pencil className="h-4 w-4" /></Button>
                        <Button size="icon" variant="ghost" className="text-destructive" onClick={() => deleteRole(r)}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* ── User Dialog ── */}
      <Dialog open={userDialogOpen} onOpenChange={setUserDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingUser ? 'Edit User' : 'Create User'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><Label>User ID *</Label><Input value={userForm.userId} onChange={e => setUserForm(p => ({ ...p, userId: e.target.value }))} /></div>
              <div><Label>Full Name *</Label><Input value={userForm.name} onChange={e => setUserForm(p => ({ ...p, name: e.target.value }))} /></div>
            </div>
            <div><Label>Email</Label><Input type="email" value={userForm.email} onChange={e => setUserForm(p => ({ ...p, email: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Plant *</Label>
                <Select value={userForm.plant} onValueChange={v => setUserForm(p => ({ ...p, plant: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select plant" /></SelectTrigger>
                  <SelectContent>{plants.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={userForm.status} onValueChange={v => setUserForm(p => ({ ...p, status: v as 'Active' | 'Inactive' }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Assign Roles</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {roles.filter(r => !userForm.plant || r.plant === userForm.plant).map(r => (
                  <Badge
                    key={r.id}
                    variant={userForm.roles.includes(r.id) ? 'default' : 'outline'}
                    className="cursor-pointer select-none"
                    onClick={() => toggleUserRole(r.id)}
                  >
                    {r.name}
                  </Badge>
                ))}
                {userForm.plant && roles.filter(r => r.plant === userForm.plant).length === 0 && (
                  <p className="text-xs text-muted-foreground">No roles found for this plant. Create one first.</p>
                )}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUserDialogOpen(false)}>Cancel</Button>
            <Button onClick={saveUser} className="gradient-primary border-0 text-white">{editingUser ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Role Dialog ── */}
      <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingRole ? 'Edit Role' : 'Create Role'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Role Name *</Label><Input value={roleForm.name} onChange={e => setRoleForm(p => ({ ...p, name: e.target.value }))} /></div>
              <div>
                <Label>Plant *</Label>
                <Select value={roleForm.plant} onValueChange={v => setRoleForm(p => ({ ...p, plant: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select plant" /></SelectTrigger>
                  <SelectContent>{plants.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div><Label>Description</Label><Input value={roleForm.description} onChange={e => setRoleForm(p => ({ ...p, description: e.target.value }))} /></div>
            <div>
              <Label>Permissions</Label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {defaultPermissions.map(perm => (
                  <Badge
                    key={perm}
                    variant={roleForm.permissions.includes(perm) ? 'default' : 'outline'}
                    className="cursor-pointer select-none justify-center py-1.5"
                    onClick={() => togglePermission(perm)}
                  >
                    {perm}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRoleDialogOpen(false)}>Cancel</Button>
            <Button onClick={saveRole} className="gradient-primary border-0 text-white">{editingRole ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default UserRoleManagement;
