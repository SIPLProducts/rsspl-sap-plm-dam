const HMSW_ADDRESS = {
  company: 'Hyderabad MSW Energy Solutions Private Limited',
  address: 'Survey No: 173, Jawahar Nagar, CRPF Road, Near Army College of Dental Sciences, Kapra Mandal, Medchal Dt, Telangana State 500087',
};

/** Company address shown on the Requisition Letter; only plants 3750 and 3764 have one. */
export const getRlLetterAddress = (plant?: string) =>
  ['3750', '3764'].includes((plant ?? '').trim()) ? HMSW_ADDRESS : null;

const RlLetterHeader = ({ plant }: { plant?: string }) => {
  const a = getRlLetterAddress(plant);
  return (
    <div className="border-b pb-3 text-center">
      <div className="mb-2 flex justify-start">
        <img src="/renvion-logo.png" alt="Renvion" className="h-10 w-auto object-contain" />
      </div>
      {a && (<>
        <div className="text-base font-bold">{a.company}</div>
        <div className="text-xs">{a.address}</div>
      </>)}
    </div>
  );
};

export default RlLetterHeader;
