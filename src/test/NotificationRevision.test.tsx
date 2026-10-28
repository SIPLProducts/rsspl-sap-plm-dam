import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useState } from 'react';
import { NotificationWorkspace } from '@/components/shared/NotificationWorkspace';

afterEach(cleanup);
function H({ editable }: { editable: boolean }) {
  const [v, setV] = useState('');
  return <NotificationWorkspace activeTab="Notification" onTabChange={() => {}} fields={{}} dynamicFields={[]}
    items={null} causes={null} tasks={null} activities={null}
    revisionEditable={editable} revisionValue={v} onRevisionChange={setV} />;
}
describe('Revision box', () => {
  it('is editable on Create/Edit', () => {
    render(<H editable />);
    const box = screen.getByLabelText('Revision') as HTMLInputElement;
    fireEvent.change(box, { target: { value: 'R01' } });
    expect(box.value).toBe('R01');
    expect(box.readOnly).toBe(false);
  });
  it('stays read-only on Display', () => {
    render(<H editable={false} />);
    expect((screen.getByLabelText('Revision') as HTMLInputElement).readOnly).toBe(true);
  });
});
