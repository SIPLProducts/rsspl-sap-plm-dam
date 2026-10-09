import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NotificationCreateResult } from '@/components/shared/NotificationCreateResult';

describe('Persistent Create result', () => {
  it('shows uncertainty and on-demand redacted SAP details without claiming creation', () => {
    render(<NotificationCreateResult result={{ httpStatus: 200, configId: 'create-config', message: 'Saved data', number: '123', failed: false, reason: 'SAP did not return an affirmative creation result.', body: JSON.stringify({ status: '', notificationNumber: '123', password: 'do-not-show' }) }} />);
    expect(screen.getByRole('alert').textContent).toContain('Creation is unconfirmed');
    expect(screen.getByText('Returned notification number (unconfirmed): 123')).toBeInTheDocument();
    expect(screen.getByText(/Your values are retained/)).toBeInTheDocument();
    expect(screen.getByLabelText('Sanitized SAP creation response').textContent).not.toContain('do-not-show');
  });
});