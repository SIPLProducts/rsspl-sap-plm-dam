import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { OperationExternalDialog } from '@/components/work-orders/OperationExternalDialog';

describe('Services popup Tax Tariff Code', () => {
  it('fills from SAP TAX_TARIF in Display', () => {
    const services = [{ ACTIVITY: '0010', SRVPOS: '5102626', MENGE: '10', TAX_TARIF: '998729' }];
    render(<OperationExternalDialog {...({ open: true, onOpenChange: () => {}, title: 'T', shortText: '', quantity: '2', unit: 'H', sapRow: { ACTIVITY: '0010' }, sapServices: services, drafts: {}, onConfirm: () => {}, readOnly: true } as any)} />);
    expect(screen.getByDisplayValue('998729')).toBeTruthy();
  });
});
