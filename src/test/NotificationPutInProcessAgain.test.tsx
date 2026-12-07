import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { NotificationActionToolbar } from '@/components/shared/NotificationActionToolbar';

describe('Put in Process Again', () => {
  it('sits after Reset Deletion Flag and calls the existing Put in Process handler', () => {
    const put = vi.fn(() => new Promise<never>(() => {}));
    render(<NotificationActionToolbar notificationNumber="160000001280" onPutInProcess={put} />);
    const names = screen.getAllByRole('button').map(b => b.textContent);
    expect(names.indexOf('Put in Process Again')).toBe(names.indexOf('Reset Deletion Flag') + 1);
    fireEvent.click(screen.getByRole('button', { name: 'Put in Process Again' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Put in Process Again' }));
    expect(put).toHaveBeenCalledExactlyOnceWith('160000001280');
  });
});
