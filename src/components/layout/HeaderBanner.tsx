import { supabase } from '@/integrations/supabase/client';
import { useState, useEffect } from 'react';
import { MapPin, Cloud, Clock, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export function HeaderBanner() {
  const navigate = useNavigate();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedDate = time.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
  const formattedTime = time.toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });

  return (
    <div className="gradient-primary px-4 py-3 sm:px-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-white">SAP Plant Maintenance</h2>
          <p className="text-xs text-white/70">Welcome, <span className="font-semibold text-white/90">SAP User</span> — {formattedDate}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-white/90">
          <div className="flex items-center gap-1.5 text-xs">
            <MapPin className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Plant 1710 - Main</span>
            <span className="sm:hidden">P-1710</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs hidden sm:flex">
            <Cloud className="h-3.5 w-3.5" />
            <span>28°C</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-mono font-medium">
            <Clock className="h-3.5 w-3.5" />
            <span>{formattedTime}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => { localStorage.removeItem('demo_session'); localStorage.removeItem('sap_session'); await supabase.auth.signOut(); navigate('/login'); }}
            className="text-white/80 hover:text-white hover:bg-white/10 gap-1.5 text-xs h-8"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
