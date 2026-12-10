import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Button } from '@/components/ui/button';
import { SwitchCamera } from 'lucide-react';

/** Live camera QR scanner; starts on mount, always stops the camera on unmount. */
export const QrCameraScanner = ({ onResult }: { onResult: (text: string) => void }) => {
  const id = useRef(`qr-cam-${Math.random().toString(36).slice(2)}`).current;
  const [cams, setCams] = useState<{ id: string }[]>([]);
  const [camIdx, setCamIdx] = useState(-1);
  const [error, setError] = useState('');
  const done = useRef(false);
  const cb = useRef(onResult); cb.current = onResult;

  useEffect(() => {
    const scanner = new Html5Qrcode(id, { verbose: false });
    let stopped = false;
    const source = camIdx >= 0 && cams[camIdx] ? cams[camIdx].id : { facingMode: 'environment' };
    setError('');
    scanner.start(source as any, { fps: 10, qrbox: { width: 220, height: 220 } }, text => {
      if (done.current) return; done.current = true; cb.current(text);
    }, () => {}).then(() => {
      if (stopped) scanner.stop().catch(() => {});
      else if (!cams.length) Html5Qrcode.getCameras().then(setCams).catch(() => {});
    }).catch((e: unknown) => {
      const msg = String((e as any)?.name || e);
      setError(!window.isSecureContext ? 'Camera needs a secure (https) address.' : /NotAllowed|Permission/i.test(msg) ? 'Camera access was blocked. Allow camera permission for this site in your browser settings, then reopen Scan QR.' : /NotFound|no camera/i.test(msg) ? 'No camera was found on this device.' : 'Could not start the camera.');
    });
    return () => { stopped = true; if (scanner.isScanning) scanner.stop().then(() => scanner.clear()).catch(() => {}); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camIdx]);

  return <div className="space-y-2">
    <div id={id} className="w-full overflow-hidden rounded-lg border bg-muted/30 min-h-[200px]" />
    {error && <p role="alert" className="text-xs text-destructive">{error} You can still paste the QR content below.</p>}
    {cams.length > 1 && !error && <Button type="button" variant="outline" size="sm" onClick={() => setCamIdx(i => (i + 1) % cams.length)}><SwitchCamera className="h-4 w-4 mr-1" /> Switch camera</Button>}
  </div>;
};
