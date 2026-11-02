import { ArrowLeft, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';

const RlHodActionsScreen = ({ type }: { type: 'rgp' | 'nrgp' }) => {
  const navigate = useNavigate();
  const title = type === 'rgp' ? 'REQUISITION LETTER RETURNABLE GATE PASS' : 'REQUISITION LETTER NON-RETURNABLE GATE PASS';
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={() => navigate(`/gate-pass/${type}`)}><ArrowLeft className="mr-1 h-4 w-4" />Back</Button>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{title} — HOD ACTIONS</h1>
      </div>
      <Card className="glass-card"><CardContent className="flex items-center gap-3 p-6 text-muted-foreground">
        <UserCheck className="h-5 w-5 text-primary" />HOD Actions screen — content will be added here.
      </CardContent></Card>
    </div>
  );
};
export default RlHodActionsScreen;
