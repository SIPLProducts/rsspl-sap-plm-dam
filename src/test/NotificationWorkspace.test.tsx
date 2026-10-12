import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useState } from 'react';
import { NotificationWorkspace } from '@/components/shared/NotificationWorkspace';

afterEach(cleanup);
function Harness() {
  const [activeTab, setActiveTab] = useState('Notification');
  const [value, setValue] = useState('');
  return <NotificationWorkspace activeTab={activeTab} onTabChange={setActiveTab}
    fields={{ description: <input aria-label="Existing description" value={value} onChange={event => setValue(event.target.value)} /> }}
    dynamicFields={[{ key: 'ENDMLFNDATE', label: 'End of Malfunction Date', node: <input aria-label="Live end date" defaultValue="2026-10-08" /> }]}
    items={<div>Live items</div>} causes={<div>Live causes</div>} tasks={<div>Live tasks</div>} activities={<div>Live activities</div>} />;
}

describe('Notification SAP tab presentation', () => {
  it('keeps Description in Reference Object and Long Text once in Subject', () => {
    render(<NotificationWorkspace activeTab="Notification" onTabChange={() => {}}
      fields={{ description: <input aria-label="Short description" defaultValue="Short value" />, notes: <textarea aria-label="Additional notes" defaultValue="Separate notes" /> }}
      dynamicFields={[{ key: 'LONG_TEXT', label: 'Long Text', node: <textarea aria-label="Long Text" defaultValue="Detailed value" /> }]}
      items={null} causes={null} tasks={null} activities={null} />);
    const reference = screen.getByRole('heading', { name: 'Reference Object' }).closest('section');
    const subject = screen.getByRole('heading', { name: 'Subject' }).closest('section');
    expect(reference).not.toBeNull();
    expect(subject).not.toBeNull();
    if (!reference || !subject) return;
    expect(within(reference).getByLabelText('Short description')).toHaveValue('Short value');
    for (const label of ['Assembly', 'Department Responsible', 'User Responsible', 'Defect Type']) {
      expect(screen.queryByLabelText(label)).not.toBeInTheDocument();
      expect(screen.queryByText(label)).not.toBeInTheDocument();
    }
    expect(within(subject).getByLabelText('Long Text')).toHaveValue('Detailed value');
    expect(screen.getAllByLabelText('Long Text')).toHaveLength(1);
    expect(within(subject).getByLabelText('Additional notes')).toHaveValue('Separate notes');
    expect(screen.queryByRole('heading', { name: 'Additional API Fields' })).not.toBeInTheDocument();
  });
  it('keeps unmapped Long Text blank and read-only', () => {
    render(<Harness />);
    expect(screen.getByLabelText('Long Text')).toHaveValue('');
    expect(screen.getByLabelText('Long Text')).toHaveAttribute('readonly');
  });
  it('exposes all eight reference tabs and retains authoritative values across tabs', () => {
    render(<Harness />);
    expect(screen.getAllByRole('tab')).toHaveLength(8);
    fireEvent.change(screen.getByLabelText('Existing description'), { target: { value: 'User value' } });
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Tasks$/ }), { button: 0, ctrlKey: false });
    expect(screen.getByText('Live tasks')).toBeVisible();
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Notification$/ }), { button: 0, ctrlKey: false });
    expect(screen.getByLabelText('Existing description')).toHaveValue('User value');
  });
  it('groups live malfunction fields without adding a duplicate blank field', () => {
    render(<Harness />);
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Malfunction data$/ }), { button: 0, ctrlKey: false });
    expect(screen.getByLabelText('Live end date')).toHaveValue('2026-10-08');
    expect(screen.queryByLabelText('Malfunction End Date')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Malfunction End Time')).toHaveAttribute('readonly');
  });
  it('does not duplicate supplied malformed-name aliases or affected-object bindings', () => {
    render(<NotificationWorkspace activeTab="Malfunction data" onTabChange={() => {}}
      fields={{}} dynamicFields={[{ key: 'ENDMLFENDATE', label: 'End of Malfunction Date', node: <input aria-label="SAP end date" /> }]}
      items={null} causes={null} tasks={null} activities={null} />);
    expect(screen.getByLabelText('SAP end date')).toBeVisible();
    expect(screen.queryByLabelText('Malfunction End Date')).not.toBeInTheDocument();
  });
});