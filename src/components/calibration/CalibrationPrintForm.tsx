import { CAL_ACCURACY, CAL_ADDRESS, CAL_COMPANY, CAL_ENV, CAL_REMARKS, calibrationForm, type CalibrationType } from '@/lib/calibrationForms';

export type CalibrationValues = Record<string, string>;
const cell = 'border border-foreground/60 px-2 py-1 align-middle';

const Field = ({ id, v, set, className = '' }: { id: string; v: CalibrationValues; set: (k: string, x: string) => void; className?: string }) => (
  <input aria-label={id} value={v[id] ?? ''} onChange={e => set(id, e.target.value)} className={`w-full bg-transparent outline-none ${className}`} />
);

export const CalibrationPrintForm = ({ type, head, v, set }: { type: CalibrationType; head: CalibrationValues; v: CalibrationValues; set: (k: string, x: string) => void }) => {
  const f = calibrationForm(type);
  const F = (id: string, c?: string) => <Field id={id} v={v} set={set} className={c} />;
  const pair = (l1: string, k1: React.ReactNode, l2: string, k2: React.ReactNode) => (
    <tr><td className={`${cell} font-semibold`}>{l1}</td><td className={cell}>{k1}</td><td className={`${cell} font-semibold`}>{l2}</td><td className={cell}>{k2}</td></tr>
  );
  const readCols = f.transmitter ? ['S.No', f.columns[0], f.columns[1], f.columns[2]] : ['S.No', f.columns[0], f.columns[1]];
  const obs = f.transmitter ? f.columns[3] : f.columns[2];
  const err = f.transmitter ? f.columns[4] : f.columns[3];
  return (
    <div className="cal-print mx-auto min-w-[700px] max-w-4xl rounded-md border bg-background p-6 text-foreground text-[11px] print:min-w-0 print:max-w-none print:border-0 print:p-0">
      <div className="flex items-center gap-3 border-b border-foreground/60 pb-2">
        <img src="/renvion-logo.png" alt="Renvion" className="h-12 w-auto" />
        <div className="flex-1 text-center"><div className="text-base font-bold">{CAL_COMPANY}</div><div>{CAL_ADDRESS}</div></div>
      </div>
      <h1 className="my-2 text-center text-sm font-bold">CALIBRATION CERTIFICATE — {f.label.toUpperCase()}</h1>
      <table className="w-full table-fixed border-collapse"><colgroup><col className="w-[18%]" /><col className="w-[32%]" /><col className="w-[20%]" /><col className="w-[30%]" /></colgroup><tbody>
        {pair('Certificate No', F('certNo'), 'Date of Calibration', F('calDate'))}
        {pair('Date of Issue', F('issueDate'), 'Calibration Valid Up to', F('validUpto'))}
        {pair('Plant', head.plant, 'Plant Name', F('plantName'))}
        {pair('Maintenance Order No', head.order, 'Inspection Lot No', head.lot)}
      </tbody></table>
      <h2 className="mt-3 mb-1 font-bold">Details of Instrument under Calibration</h2>
      <table className="w-full table-fixed border-collapse"><colgroup><col className="w-[15%]" /><col className="w-[45%]" /><col className="w-[12%]" /><col className="w-[28%]" /></colgroup><tbody>
        {pair('Nomenclature', F('nomenclature'), 'Tag No', F('tagNo'))}
        {pair('Make', F('make'), 'Range', F('range'))}
        {pair('Service', F('service'), 'Accuracy', CAL_ACCURACY)}
        {pair('Serial No', F('serialNo'), 'Type', F('instType'))}
      </tbody></table>
      <h2 className="mt-3 mb-1 font-bold">Master Instrument Digital Details &amp; Calibration Data</h2>
      <table className="w-full border-collapse">
        <thead><tr>{[['Nomenclature','w-[25%]'],['Make/Model','w-[20%]'],['Serial No','w-[15%]'],['Certificate No','w-[25%]'],['Validity','w-[15%]']].map(([h,w]) => <th key={h} className={`${cell} ${w}`}>{h}</th>)}</tr></thead>
        <tbody>{Array.from({ length: f.masterRows }, (_, i) => (
          <tr key={i}>{['nom', 'make', 'serial', 'cert', 'validity'].map(k => <td key={k} className={cell}>{F(`m${i}_${k}`)}</td>)}</tr>
        ))}</tbody>
      </table>
      <table className="mt-3 w-full border-collapse text-center">
        <thead>
          <tr>{readCols.map(h => <th key={h} rowSpan={2} className={cell}>{h}</th>)}<th colSpan={2} className={cell}>{obs}</th><th colSpan={2} className={cell}>{err}</th></tr>
          <tr>{['UP ↑', 'DOWN ↓', 'UP ↑', 'DOWN ↓'].map((h, i) => <th key={i} className={cell}>{h}</th>)}</tr>
        </thead>
        <tbody>{Array.from({ length: f.rows }, (_, r) => (
          <tr key={r}><td className={cell}>{r + 1}</td>
            {Array.from({ length: readCols.length - 1 + 4 }, (_, c) => <td key={c} className={cell}>{F(`r${r}_${c}`, 'text-center')}</td>)}
          </tr>
        ))}</tbody>
      </table>
      <table className="mt-3 w-full border-collapse"><tbody>
        <tr><td rowSpan={2} className={`${cell} font-semibold`}>Environmental Condition</td><td className={cell}>Temperature(deg C)</td><td className={cell}>{CAL_ENV.temperature}</td>
          {f.transmitter && <><td className={cell}>Calibration Reference</td><td className={cell}>{F('calRef')}</td></>}</tr>
        <tr><td className={cell}>Humidity(%RH)</td><td className={cell}>{CAL_ENV.humidity}</td>
          {f.transmitter && <><td className={cell}>Calibration Procedure</td><td className={cell}>{F('calProc')}</td></>}</tr>
      </tbody></table>
      {f.transmitter && <div className="mt-2"><div className="font-semibold">Remarks:</div>{CAL_REMARKS.map(r => <div key={r}>{r}</div>)}</div>}
      <table className="cal-sign mt-3 w-full border-collapse"><tbody>
        <tr><td className={cell} /><th className={cell}>Calibrated By</th><th className={cell}>Witnessed BY</th><th className={cell}>Accepted BY</th></tr>
        {['NAME', 'SIGNATURE', 'DATE'].map(l => (
          <tr key={l}><td className={`${cell} font-semibold`}>{l}</td>{['cal', 'wit', 'acc'].map(k => <td key={k} className={`${cell} h-8`}>{l !== 'SIGNATURE' && F(`s_${l}_${k}`)}</td>)}</tr>
        ))}
      </tbody></table>
    </div>
  );
};

