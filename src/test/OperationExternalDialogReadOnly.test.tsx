import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { OperationExternalDialog } from '@/components/work-orders/OperationExternalDialog';

const services = [{ ACTIVITY: '0010', SRVPOS: '5102626', KTEXT1: 'Hiring of tractor with trolley', MENGE: '10' }];
const props = { open: true, onOpenChange: () => {}, title: 'T', shortText: '', quantity: '2', unit: 'H', sapRow: { ACTIVITY: '0010', MATKL: 'S_PM_HIRE' }, sapServices: services, drafts: {}, onConfirm: () => {} } as any;

describe('Services popup read-only in Display', () => {
  it('disables every box but keeps values visible in Display', () => {
    render(<OperationExternalDialog {...props} readOnly />);
    const inputs = screen.getAllByRole('textbox');
    expect(inputs.every(i => (i as HTMLInputElement).disabled)).toBe(true);
    expect(screen.getByDisplayValue('5102626')).toBeTruthy();
  });
  it('keeps service boxes editable in Create/Change', () => {
    render(<OperationExternalDialog {...props} readOnly={false} />);
    expect((screen.getByDisplayValue('5102626') as HTMLInputElement).disabled).toBe(false);
  });
  it('shows all highlighted component response values in Display', () => {
    const sapRow = { EKGRP: '362', GL_ACCOUNT: '0400003195', PRICE: 74, CURRENCY: 'INR', PRICE_UNIT: 1, MATL_GROUP: 'ELEC_FABR', PURCH_ORG: '3000', PREQ_NAME: 'Shivaprasad', TRACKINGNO: '12345' };
    render(<OperationExternalDialog {...props} sapRow={sapRow} hideServices readOnly />);
    const expected = { EKGRP: '362', SAKTO: '0400003195', PREIS: '74', WAERS: 'INR', PEINH: '1', MATKL: 'ELEC_FABR', EKORG: '3000', AFNAM: 'Shivaprasad', BEDNR: '12345' };
    Object.entries(expected).forEach(([key, value]) => expect(screen.getByLabelText(key)).toHaveValue(value));
  });
});
