import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { OperationExternalDialog } from '@/components/work-orders/OperationExternalDialog';

describe('Operation External Processing popup', () => {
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
});
