import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

const ResetPassword = () => {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { toast({ title: 'Could not update password', description: error.message, variant: 'destructive' }); return; }
    toast({ title: 'Password updated' });
    navigate('/');
  };
  return <div className="flex min-h-screen items-center justify-center bg-background p-4">
    <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-card p-6">
      <h1 className="text-xl font-semibold text-foreground">Set a new password</h1>
      <Input type="password" aria-label="New password" placeholder="New password" minLength={6} required value={password} onChange={e => setPassword(e.target.value)} />
      <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</Button>
    </form>
  </div>;
};
export default ResetPassword;
