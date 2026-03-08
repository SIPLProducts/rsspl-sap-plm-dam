import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/shared/StatusBadges';
import { useNavigate } from 'react-router-dom';
import { Save, X, Upload, MapPin, LocateFixed } from 'lucide-react';
import { toast } from 'sonner';

const CreateFunctionalLocation = () => {
  const navigate = useNavigate();
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [altitude, setAltitude] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);

  const fetchCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6));
        setLongitude(position.coords.longitude.toFixed(6));
        if (position.coords.altitude !== null) {
          setAltitude(position.coords.altitude.toFixed(2));
        }
        setGeoLoading(false);
        toast.success('GPS coordinates captured');
      },
      (error) => {
        setGeoLoading(false);
        toast.error(`Location error: ${error.message}`);
      },
      { enableHighAccuracy: true }
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Create Functional Location" description="Add a new location to the hierarchy">
        <Button onClick={() => { toast.success('Location created (mock)'); navigate('/functional-locations'); }} className="gradient-primary border-0 text-white"><Save className="h-4 w-4 mr-1" /> Save</Button>
        <Button variant="outline" onClick={() => navigate('/functional-locations')}><X className="h-4 w-4 mr-1" /> Cancel</Button>
      </PageHeader>
      <Card className="glass-card"><CardHeader><CardTitle className="text-base">Location Details</CardTitle></CardHeader><CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5"><Label className="text-xs">Location ID</Label><Input placeholder="FL-XXX-XXX" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Object Type</Label><Input placeholder="Object Type" /></div>
          <div className="space-y-1.5"><Label className="text-xs">FL Category</Label><Select><SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger><SelectContent><SelectItem value="A">A</SelectItem><SelectItem value="B">B</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Start From</Label><Input type="date" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Cost Centre</Label><Input placeholder="Cost Centre" /></div>
          <div className="space-y-1.5"><Label className="text-xs">Maintenance Plant</Label><Select><SelectTrigger><SelectValue placeholder="Plant" /></SelectTrigger><SelectContent><SelectItem value="1000">1000</SelectItem><SelectItem value="2000">2000</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5"><Label className="text-xs">Planning Plant</Label><Select><SelectTrigger><SelectValue placeholder="Plant" /></SelectTrigger><SelectContent><SelectItem value="1000">1000</SelectItem><SelectItem value="2000">2000</SelectItem></SelectContent></Select></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Description</Label><Textarea placeholder="Description" rows={2} /></div>
          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label className="text-xs">Notes</Label><Textarea placeholder="Notes" rows={2} /></div>
          <div className="space-y-1.5"><Label className="text-xs">File Attachment</Label>
            <div className="flex items-center gap-2 p-3 border border-dashed rounded-lg text-muted-foreground"><Upload className="h-4 w-4" /><span className="text-xs">Upload files</span></div>
          </div>
        </div>
      </CardContent></Card>

      {/* Geo Location */}
      <Card className="glass-card">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" /> Geo Location
            </CardTitle>
            <Button variant="outline" size="sm" className="text-xs" onClick={fetchCurrentLocation} disabled={geoLoading}>
              <LocateFixed className={`h-3.5 w-3.5 mr-1 ${geoLoading ? 'animate-spin' : ''}`} />
              {geoLoading ? 'Detecting...' : 'Use Current Location'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Latitude</Label>
              <Input placeholder="e.g. 25.276987" value={latitude} onChange={e => setLatitude(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Longitude</Label>
              <Input placeholder="e.g. 55.296249" value={longitude} onChange={e => setLongitude(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Altitude (m)</Label>
              <Input placeholder="e.g. 12.50" value={altitude} onChange={e => setAltitude(e.target.value)} />
            </div>
          </div>
          {latitude && longitude && (
            <div className="mt-4 p-3 rounded-lg bg-muted/50 border border-border">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Map Preview</p>
              <a
                href={`https://www.google.com/maps?q=${latitude},${longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary hover:underline flex items-center gap-1"
              >
                <MapPin className="h-3 w-3" />
                Open in Google Maps ({latitude}, {longitude})
              </a>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
export default CreateFunctionalLocation;
