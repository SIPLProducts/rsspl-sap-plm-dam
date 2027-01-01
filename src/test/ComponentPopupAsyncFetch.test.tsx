import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OperationExternalDialog } from '@/components/work-orders/OperationExternalDialog';

describe('Component popup fetched values', () => {
  const props = { open: true, onOpenChange: () => {}, title: 'Component', shortText: '', quantity: '', unit: '', hideServices: true, onConfirm: () => {} };
  it('fills late response fields without replacing edits made while waiting', () => {
    const { rerender } = render(<OperationExternalDialog {...props} drafts={{}} componentFetchValues={{}} />);
    fireEvent.change(screen.getByLabelText('PREIS'), { target: { value: '80' } });
    const values = { PREIS: '74', MATKL: 'ELEC_FABR', SAKTO: '430000005', WAERS: '' };
    rerender(<OperationExternalDialog {...props} drafts={values} componentFetchValues={values} />);
    expect(screen.getByLabelText('PREIS')).toHaveValue('80');
    expect(screen.getByLabelText('MATKL')).toHaveValue('ELEC_FABR');
    expect(screen.getByLabelText('GL Account')).toHaveValue('430000005');
    expect(screen.getByLabelText('WAERS')).toHaveValue('');
  });
  it('retains a blank fetched currency and explicit saved edits on reopening', () => {
    render(<OperationExternalDialog {...props} drafts={{ PREIS: '80', WAERS: '' }} componentFetchValues={{ PREIS: '74', WAERS: '' }} />);
    expect(screen.getByLabelText('PREIS')).toHaveValue('80');
    expect(screen.getByLabelText('WAERS')).toHaveValue('');
  });
});