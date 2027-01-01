import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OperationExternalDialog } from '@/components/work-orders/OperationExternalDialog';
import { componentPurchasingValues } from '@/lib/workOrderComponentPurchasing';

const props = { open: true, onOpenChange: () => {}, title: 'Component', shortText: '', quantity: '1', unit: 'NOS', hideServices: true, drafts: {} };

describe('Component GL Account', () => {
  it('loads the existing GL_ACCOUNT mapping, retains leading zeros and confirms edits and clears', () => {
    const onConfirm = vi.fn();
    render(<OperationExternalDialog {...props} onConfirm={onConfirm} sapRow={{ GL_ACCOUNT: '0400003195', SAKTO: '999' }} />);
    const input = screen.getByRole('textbox', { name: /^GL Account$/ });
    expect(input).toHaveValue('0400003195');
    fireEvent.change(input, { target: { value: '0500000001' } });
    fireEvent.click(screen.getByRole('button', { name: /^OK$/ }));
    expect(componentPurchasingValues({}, onConfirm.mock.calls[0][1])).toHaveProperty('GL_ACCOUNT', '0500000001');
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /^OK$/ }));
    expect(componentPurchasingValues({}, onConfirm.mock.calls[1][1])).toHaveProperty('GL_ACCOUNT', '');
    expect(onConfirm.mock.calls[1][1]).not.toHaveProperty('GL_ACCOUNT');
  });
  it.each([{ readOnly: true, hideServices: true }, { readOnly: false, hideServices: false }])('leaves other popup modes unchanged: %j', mode => {
    render(<OperationExternalDialog {...props} {...mode} onConfirm={() => {}} sapRow={{ SAKTO: '400' }} />);
    expect(screen.getByLabelText('SAKTO')).toHaveValue('400');
    expect(screen.queryByRole('textbox', { name: /^GL Account$/ })).not.toBeInTheDocument();
  });
});