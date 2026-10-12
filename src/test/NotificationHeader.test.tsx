import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { NotificationHeader } from '@/components/shared/NotificationHeader';
import { notificationHeaderValues } from '@/lib/notificationHeader';

afterEach(cleanup);
describe('SAP Notification header', () => {
  it('retains exact returned numbers and multiple status codes', () => {
    expect(notificationHeaderValues({ QMNUM: '001100000454', notificationStatus: 'ATCO NOPR', AUFNR: '00040001' })).toEqual({ number: '001100000454', status: 'ATCO NOPR', order: '00040001' });
  });
  it('resolves configured status mappings before aliases', () => {
    expect(notificationHeaderValues({ Z_STATE: 'Custom live status', TXT04: 'OSNO' }, [{ uiFieldName: 'Notific. Status', sapParameter: 'z_state' }]).status).toBe('Custom live status');
  });
  it('handles text aliases without tokenizing or inventing values', () => {
    for (const key of ['STTXT', 'TXT04', 'STATUS_TEXT', 'NOTIFICATION_STATUS', 'STATUS']) expect(notificationHeaderValues({ [key]: 'OSNO, OSTS' }).status).toBe('OSNO, OSTS');
    expect(notificationHeaderValues({ SYSTEM_STATUS: 'ATCO NOPR', USER_STATUS: 'USER' }).status).toBe('ATCO NOPR USER');
  });
  it('does not display business flags or derive status from an order', () => {
    for (const flag of ['TRUE', 'FALSE', true, false, 0, 1, 'S', 'E']) expect(notificationHeaderValues({ STATUS: flag, AUFNR: '40001' }).status).toBe('');
    expect(notificationHeaderValues({ STATUS: 'TRUE', TXT04: 'NOPR' }).status).toBe('NOPR');
    expect(notificationHeaderValues({})).toEqual({ number: '', status: '', order: '' });
  });
  it('shows SAP labels and read-only values in stacked rows', () => {
    render(<NotificationHeader number="001100000454" type="R1" description="Live description" status="ATCO NOPR" order="40001" />);
    expect(screen.getByLabelText('Notification')).toHaveValue('001100000454');
    expect(screen.getByLabelText('Notific. Status')).toHaveValue('ATCO NOPR');
    expect(screen.getByLabelText('Notification type')).toHaveValue('R1');
    expect(screen.getByLabelText('Notification short description')).toHaveValue('Live description');
    expect(screen.getByLabelText('Order')).toHaveValue('40001');
    for (const input of screen.getAllByRole('textbox')) expect(input).toHaveAttribute('readonly');
  });
});
