import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { OperationExternalDialog } from '@/components/work-orders/OperationExternalDialog';

describe('Operation External Processing popup', () => {
  it.each([true, false])('closes without confirming changes when readOnly is %s', readOnly => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(<OperationExternalDialog open readOnly={readOnly} onOpenChange={onOpenChange} title="External Processing" shortText="" quantity="" unit="" drafts={{}} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close services popup' }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    onOpenChange.mockClear();
    fireEvent.click(screen.getByText('Close', { selector: 'button' }));
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });
  it('shows the row text and live SAP values and returns edits on OK', () => {
    const onConfirm = vi.fn();
    render(<OperationExternalDialog open onOpenChange={() => {}} title="External Processing" shortText="Pump repair" quantity="1" unit="MIN"
      sapRow={{ EKORG: '3000', LIFNR: 'V100' }} drafts={{}} onConfirm={onConfirm} />);
    expect(screen.getByText('Tax Tariff Code')).toBeInTheDocument();
    expect(screen.queryByText('Sort Term')).not.toBeInTheDocument();
    expect(screen.getByLabelText('EKORG')).toHaveValue('3000');
    fireEvent.change(screen.getByLabelText('MATKL'), { target: { value: 'MG01' } });
    fireEvent.click(screen.getByLabelText('OK'));
    expect(onConfirm).toHaveBeenCalledWith('Pump repair', expect.objectContaining({ MATKL: 'MG01', LIFNR: 'V100' }));
  });
  it('is read-only without OK in Display', () => {
    render(<OperationExternalDialog open readOnly onOpenChange={() => {}} title="t" shortText="x" quantity="" unit="" drafts={{}} onConfirm={() => {}} />);
    expect(screen.queryByLabelText('OK')).not.toBeInTheDocument();
  });
  it('lets the user edit Operation Qty, starting from the SAP value', () => {
    const onConfirm = vi.fn();
    render(<OperationExternalDialog open onOpenChange={() => {}} title="t" shortText="x" quantity="5" unit="H" drafts={{}} onConfirm={onConfirm} />);
    const qty = screen.getByLabelText('MENGE');
    expect(qty).toHaveValue('5');
    expect(qty).not.toHaveAttribute('readonly');
    fireEvent.change(qty, { target: { value: '9' } });
    fireEvent.click(screen.getByLabelText('OK'));
    expect(onConfirm).toHaveBeenCalledWith('x', expect.objectContaining({ MENGE: '9', MEINS: 'H' }));
  });
  it('opens blank when there is no live SAP row (Create)', () => {
    render(<OperationExternalDialog open onOpenChange={() => {}} title="t" shortText="" quantity="" unit="" sapRow={{}} drafts={{}} onConfirm={() => {}} />);
    expect(screen.getByLabelText('MENGE')).toHaveValue('');
    expect(screen.getByLabelText('PREIS')).toHaveValue('');
    expect(screen.getByLabelText('PEINH')).toHaveValue('');
  });
});
