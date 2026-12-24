import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Command, CommandInput, CommandItem, CommandList } from '@/components/ui/command';

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function Picker({ count = 50 }: { count?: number }) {
  return <Command><CommandInput placeholder="Search help" /><CommandList>
    {Array.from({ length: count }, (_, i) => <CommandItem key={i} value={`Unit ${i} matching`}>Unit {i} matching</CommandItem>)}
  </CommandList></Command>;
}

it('resets a scrolled F4 list on every search and when clearing it', async () => {
  render(<Picker />);
  const list = screen.getByRole('listbox');
  const input = screen.getByPlaceholderText('Search help');
  for (const query of ['matching', 'Unit 4', '']) {
    list.scrollTop = 900;
    fireEvent.change(input, { target: { value: query } });
    await waitFor(() => expect(list.scrollTop).toBe(0));
  }
});

it('resets when matching options arrive after searching', async () => {
  const view = render(<Picker count={0} />);
  fireEvent.change(screen.getByPlaceholderText('Search help'), { target: { value: 'matching' } });
  const list = screen.getByRole('listbox');
  await waitFor(() => expect(list.scrollTop).toBe(0));
  list.scrollTop = 900;
  view.rerender(<Picker />);
  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(50));
  await waitFor(() => expect(list.scrollTop).toBe(0));
});

it('preserves user scrolling and keyboard selection when the search is unchanged', async () => {
  render(<Picker />);
  const input = screen.getByPlaceholderText('Search help');
  const list = screen.getByRole('listbox');
  list.scrollTop = 900;
  fireEvent.change(input, { target: { value: 'matching' } });
  await waitFor(() => expect(list.scrollTop).toBe(0));
  list.scrollTop = 500;
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  await waitFor(() => expect(screen.getByRole('option', { name: 'Unit 1 matching' })).toHaveAttribute('aria-selected', 'true'));
  expect(list.scrollTop).toBe(500);
});