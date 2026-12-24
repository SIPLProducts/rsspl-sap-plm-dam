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
  it('moves the existing duration control beside the indicator and retains values across tabs', () => {
    function DurationHarness({ activeTab }: { activeTab: string }) {
      const [value, setValue] = useState('12');
      return <NotificationWorkspace activeTab={activeTab} onTabChange={() => {}}
        fields={{ breakdown: <input type="checkbox" aria-label="Breakdown Indicator" defaultChecked /> }}
        dynamicFields={[{ key: 'DOWNTIME', label: 'Breakdown Duration', node: <input aria-label="Breakdown Duration" value={value} onChange={event => setValue(event.target.value)} /> }]}
        items={null} causes={null} tasks={null} activities={null} />;
    }
    const { rerender } = render(<DurationHarness activeTab="Malfunction data" />);
    const start = screen.getByRole('heading', { name: 'Start date' }).closest('section');
    const breakdown = screen.getByRole('heading', { name: 'Breakdown' }).closest('section');
    if (!start || !breakdown) throw new Error('Missing expected section');
    const duration = within(breakdown).getByLabelText('Breakdown Duration');
    expect(within(start).queryByLabelText('Breakdown Duration')).not.toBeInTheDocument();
    expect(screen.getAllByLabelText('Breakdown Duration')).toHaveLength(1);
    expect(duration.closest('.notification-duration-row')?.previousElementSibling).toBe(screen.getByLabelText('Breakdown Indicator'));
    expect(duration).toHaveValue('12');
    fireEvent.change(duration, { target: { value: '15' } });
    rerender(<DurationHarness activeTab="Items" />);
    rerender(<DurationHarness activeTab="Malfunction data" />);
    expect(screen.getByLabelText('Breakdown Duration')).toHaveValue('15');
    expect(screen.getByLabelText('Breakdown Indicator')).toBeChecked();
  });
  it('keeps the unmapped duration blank and read-only beside the indicator', () => {
    render(<NotificationWorkspace activeTab="Malfunction data" onTabChange={() => {}}
      fields={{ breakdown: <input type="checkbox" aria-label="Breakdown Indicator" /> }}
      dynamicFields={[]} items={null} causes={null} tasks={null} activities={null} />);
    const duration = screen.getByLabelText('Breakdown Duration');
    expect(duration).toHaveValue('');
    expect(duration).toHaveAttribute('readonly');
    expect(duration.closest('.notification-duration-row')?.previousElementSibling).toBe(screen.getByLabelText('Breakdown Indicator'));
  });
  it('places the Notification Breakdown Indicator in the same row as QMTXT', () => {
    render(<NotificationWorkspace activeTab="Notification" onTabChange={() => {}}
      fields={{ description: <input aria-label="Description (QMTXT)" />, notificationBreakdown: <input type="checkbox" aria-label="Breakdown Indicator (MSAUS)" />, breakdown: <input type="checkbox" aria-label="Malfunction Breakdown Indicator" /> }}
      dynamicFields={[]} items={null} causes={null} tasks={null} activities={null} />);
    const description = screen.getByLabelText('Description (QMTXT)');
    expect(description.parentElement).toBe(screen.getByLabelText('Breakdown Indicator (MSAUS)').parentElement);
    expect(screen.queryByLabelText('Malfunction Breakdown Indicator')).not.toBeInTheDocument();
  });
  it('keeps Description in Notification Details and Long Text once in its panel', () => {
    render(<NotificationWorkspace activeTab="Notification" onTabChange={() => {}}
      fields={{ description: <input aria-label="Short description" defaultValue="Short value" /> }}
      dynamicFields={[{ key: 'LONG_TEXT', label: 'Long Text', node: <textarea aria-label="Long Text" defaultValue="Detailed value" /> }]}
      items={null} causes={null} tasks={null} activities={null} />);
    const reference = screen.getByRole('heading', { name: 'Notification Details' }).closest('section');
    const subject = screen.getByRole('heading', { name: 'Long Text' }).closest('section');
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
    expect(screen.queryByLabelText('Additional notes')).not.toBeInTheDocument();
    expect(screen.queryByText('Additional Notes')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Additional API Fields' })).not.toBeInTheDocument();
  });
  it('keeps unmapped Long Text blank and read-only', () => {
    render(<Harness />);
    expect(screen.getByLabelText('Long Text')).toHaveValue('');
    expect(screen.getByLabelText('Long Text')).toHaveAttribute('readonly');
  });
  it('keeps shared location fields on Notification without exposing location-only controls', () => {
    render(<NotificationWorkspace activeTab="Notification" onTabChange={() => {}}
      fields={{ functionalLocation: <input aria-label="Functional Location" defaultValue="Live location" />, equipment: <input aria-label="Equipment" defaultValue="Live equipment" />, planningPlant: <input aria-label="Planning Plant" defaultValue="Live planning plant" />, maintenancePlant: <input aria-label="Maintenance Plant" defaultValue="Hidden plant" /> }}
      dynamicFields={[{ key: 'COST_CENTER', label: 'Cost Center', node: <input aria-label="Cost Center" defaultValue="Hidden cost center" /> }]}
      items={null} causes={null} tasks={null} activities={null} />);
    expect(screen.getByLabelText('Functional Location')).toHaveValue('Live location');
    expect(screen.getByLabelText('Equipment')).toHaveValue('Live equipment');
    expect(screen.getByLabelText('Planning Plant')).toHaveValue('Live planning plant');
    expect(screen.queryByLabelText('Maintenance Plant')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Cost Center')).not.toBeInTheDocument();
  });
  it('omits additional header controls, attachments and notes while retaining item controls', () => {
    const labels = ['ACTION', 'Sort Number for Item', 'Notification Item Short Text', 'Code Group - Object Parts', 'Part of Object', 'Code Group - Problem', 'Problem or Damage Code', 'Status Code', 'Status Text', 'Order Number', 'Message Text', 'Message Number', 'STATUS'];
    const props = {
      fields: { attachment: <div>File Attachment</div> },
      dynamicFields: labels.map((label, index) => ({ key: `HEADER_${index}`, label, node: <input aria-label={label} defaultValue="Configured value" /> })),
      items: <input aria-label="Item damage code" defaultValue="Live item code" />, causes: null, tasks: null, activities: null,
      onTabChange: () => {},
    };
    const { rerender } = render(<NotificationWorkspace {...props} activeTab="Notification" />);
    expect(screen.queryByRole('heading', { name: 'Additional API Fields' })).not.toBeInTheDocument();
    expect(screen.queryByText('File Attachment')).not.toBeInTheDocument();
    for (const label of labels) expect(screen.queryByLabelText(label)).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Additional Notes')).not.toBeInTheDocument();
    expect(screen.queryByText('Additional Notes')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Long Text')).toHaveAttribute('readonly');
    rerender(<NotificationWorkspace {...props} activeTab="Items" />);
    expect(screen.getByLabelText('Item damage code')).toHaveValue('Live item code');
  });
  it('hides matching configured headers without hiding unrelated responsibility or defect fields', () => {
    const hidden = [
      { key: 'ASSEMBLY', label: 'Custom assembly label' },
      { key: 'ZZ_DEPARTMENT', label: 'Department Responsible' },
      { key: 'USER_RESPONSIBLE', label: 'Custom user label' },
      { key: 'DEFECT_TYPE', label: 'Custom defect label' },
    ].map(field => ({ ...field, node: <input aria-label={field.label} defaultValue="Configured value" /> }));
    const preserved = [
      { key: 'OTHER_RESPONSIBILITY', label: 'Other Responsibility' },
      { key: 'DEFECT_CODE', label: 'Defect Code' },
    ].map(field => ({ ...field, node: <input aria-label={field.label} defaultValue="Keep value" /> }));
    render(<NotificationWorkspace activeTab="Notification" onTabChange={() => {}}
      fields={{ reportedBy: <input aria-label="Reported By" defaultValue="Reporter" /> }}
      dynamicFields={[...hidden, ...preserved]} items={null} causes={null} tasks={null} activities={null} />);
    for (const field of hidden) expect(screen.queryByLabelText(field.label)).not.toBeInTheDocument();
    for (const field of preserved) expect(screen.getByLabelText(field.label)).toHaveValue('Keep value');
    expect(screen.getByLabelText('Reported By')).toHaveValue('Reporter');
  });
  it('hides the malfunction functional location and equipment boxes without disturbing their neighbours', () => {
    const hidden = [
      { key: 'MALFUNCTION_TPLNR', label: 'MALFUNCTION_TPLNR' },
      { key: 'MALFUNCTION_EQUIPMENT', label: 'MALFUNCTION_EQUIPMENT' },
      { key: 'ZZ_MFLLOC', label: 'Malfunction Functional Location' },
      { key: 'ZZ_MFLEQUIP', label: 'Malfunction Equipment' },
      { key: 'STRMLFNTIME', label: 'Start of Malfunction Time' },
    ].map(field => ({ ...field, node: <input aria-label={field.label} defaultValue="Configured value" /> }));
    const preserved = [
      { key: 'ENDMLFNTIME', label: 'End of Malfunction Time' },
      { key: 'DOWNTIME_UNIT', label: 'Breakdown Duration Unit' },
    ].map(field => ({ ...field, node: <input aria-label={field.label} defaultValue="Keep value" /> }));
    render(<NotificationWorkspace activeTab="Malfunction data" onTabChange={() => {}} fields={{}}
      dynamicFields={[...hidden, ...preserved]} items={null} causes={null} tasks={null} activities={null} />);
    for (const field of hidden) expect(screen.queryByLabelText(field.label)).not.toBeInTheDocument();
    for (const field of preserved) expect(screen.getByLabelText(field.label)).toHaveValue('Keep value');
  });
  it('does not leave an empty Additional API Fields section for hidden configured fields', () => {
    render(<NotificationWorkspace activeTab="Notification" onTabChange={() => {}} fields={{}}
      dynamicFields={[{ key: 'CUSTOM_FIELD', label: 'Department Responsible', node: <input aria-label="Department Responsible" /> }]}
      items={null} causes={null} tasks={null} activities={null} />);
    expect(screen.queryByRole('heading', { name: 'Additional API Fields' })).not.toBeInTheDocument();
  });
  it('omits Malfunction Effect, Location data and Dates and retains all four item tabs and authoritative values', () => {
    render(<Harness />);
    expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual(['General Information', 'Malfunction Data', 'Items']);
    expect(screen.queryByRole('tab', { name: /^Dates$/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Notification Date' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Required Start / End' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Location data' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Location and Organization' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Malfunction Effect' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Effect on the System' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'System Availability' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Existing description'), { target: { value: 'User value' } });
    const sections = within(screen.getByRole('tablist', { name: 'Notification sections' }));
    for (const name of ['Malfunction Data', 'Items']) {
      fireEvent.mouseDown(sections.getByRole('tab', { name: new RegExp(`^${name}$`) }), { button: 0, ctrlKey: false });
      expect(sections.getByRole('tab', { name: new RegExp(`^${name}$`) })).toHaveAttribute('data-state', 'active');
    }
    expect(screen.getAllByRole('tab').map(tab => tab.textContent).slice(3)).toEqual(['Object & Damage Parts', 'Causes', 'Tasks', 'Activities']);
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Tasks$/ }), { button: 0, ctrlKey: false });
    expect(screen.getByText('Live tasks')).toBeVisible();
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^General Information$/ }), { button: 0, ctrlKey: false });
    expect(screen.getByLabelText('Existing description')).toHaveValue('User value');
  });
  it('shows required start/end times beside the required dates', () => {
    render(<NotificationWorkspace activeTab="Notification" onTabChange={() => {}}
      fields={{ requiredStart: <input aria-label="Required Start" defaultValue="2026-10-12" />, requiredEnd: <input aria-label="Required End" defaultValue="2026-10-13" />, notificationDate: <input aria-label="Notification Date" defaultValue="2026-10-11" />, notificationTime: <input aria-label="Notification Time" defaultValue="12:30" /> }}
      dynamicFields={[{ key: 'DESSTTIME', label: 'Required Start Time', node: <input aria-label="Required Start Time" defaultValue="09:00" /> }]}
      items={null} causes={null} tasks={null} activities={null} />);
    expect(screen.getByLabelText('Required Start')).toHaveValue('2026-10-12');
    expect(screen.getByLabelText('Required End')).toHaveValue('2026-10-13');
    expect(screen.getByLabelText('Notification Date')).toHaveValue('2026-10-11');
    expect(screen.getByLabelText('Notification Time')).toHaveValue('12:30');
    expect(screen.getByLabelText('Required Start Time')).toHaveValue('09:00');
    expect(screen.getByLabelText('Required End Time (DESENDTM)')).toBeInTheDocument();
  });
  it('groups live malfunction fields without adding a duplicate blank field', () => {
    render(<Harness />);
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Malfunction Data$/ }), { button: 0, ctrlKey: false });
    expect(screen.getByLabelText('Live end date')).toHaveValue('2026-10-08');
    expect(screen.queryByLabelText('Malfunction End Date')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Malfunction End Time')).toHaveAttribute('readonly');
  });
  it('does not duplicate supplied malformed-name aliases', () => {
    render(<NotificationWorkspace activeTab="Malfunction data" onTabChange={() => {}}
      fields={{}} dynamicFields={[{ key: 'ENDMLFENDATE', label: 'End of Malfunction Date', node: <input aria-label="SAP end date" /> }]}
      items={null} causes={null} tasks={null} activities={null} />);
    expect(screen.getByLabelText('SAP end date')).toBeVisible();
    expect(screen.queryByLabelText('Malfunction End Date')).not.toBeInTheDocument();
  });
  it('places Effect beside Reported By and removes it from Malfunction data without removing other fields', () => {
    const props = {
      onTabChange: () => {},
      fields: { reportedBy: <input aria-label="Reported By" />, malfunctionStartDate: <input aria-label="Malfunction Start Date" />, malfunctionStartTime: <input aria-label="Malfunction Start Time" /> },
      dynamicFields: [
        { key: 'ENDMLFENDATE', label: 'End of Malfunction Date', node: <input aria-label="Configured end date" /> },
        { key: 'STRMLFNTIME', label: 'Start of Malfunction Time', node: <input aria-label="Start of Malfunction Time" /> },
        { key: 'DOWNTIME', label: 'Breakdown Duration', node: <input aria-label="Breakdown Duration" /> },
        { key: 'ENDMLFNDATE', label: 'End of Malfunction Date', node: <input aria-label="Live end date" /> },
        { key: 'EFFECT', label: 'Effect', node: <input aria-label="Effect" defaultValue="2" /> },
      ],
      items: null, causes: null, tasks: null, activities: null,
    };
    const { rerender } = render(<NotificationWorkspace {...props} activeTab="Notification" />);
    const effect = screen.getByLabelText('Effect');
    expect(screen.getByText('Technical Object').closest('section')?.contains(effect)).toBe(true);
    expect(screen.getAllByLabelText('Effect')).toHaveLength(1);
    rerender(<NotificationWorkspace {...props} activeTab="Malfunction data" />);
    expect(screen.queryByLabelText('Effect')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Live end date')).toBeVisible();
    expect(screen.queryByLabelText('Configured end date')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Malfunction Start Date')).toBeVisible();
    expect(screen.getByLabelText('Breakdown Duration')).toBeVisible();
    expect(screen.queryByLabelText('Start of Malfunction Time')).not.toBeInTheDocument();
  });
});
describe('Breakdown Duration Unit', () => {
  it.each(['MAUEH', 'DOWNTIME_UNIT', 'CUSTOM_UNIT'])('keeps the configured %s unit with duration and out of End', key => {
    render(<NotificationWorkspace fields={{}} dynamicFields={[
      { key: 'DOWNTIME', label: 'Breakdown Duration', node: <input aria-label="Breakdown Duration" defaultValue="12" /> },
      { key, label: 'Breakdown Duration Unit', node: <input aria-label="Breakdown Duration Unit" defaultValue="H" /> },
    ]} items={null} causes={null} tasks={null} activities={null} activeTab="Malfunction data" onTabChange={() => {}} />);
    const section = screen.getByRole('heading', { name: 'Breakdown' }).closest('section')!;
    expect(within(section).getByLabelText('Breakdown Duration Unit')).toHaveValue('H');
    expect(screen.getAllByLabelText('Breakdown Duration Unit')).toHaveLength(1);
    fireEvent.change(screen.getByLabelText('Breakdown Duration Unit'), { target: { value: 'MIN' } });
    expect(screen.getByLabelText('Breakdown Duration Unit')).toHaveValue('MIN');
    expect(screen.getByLabelText('Breakdown Duration')).toHaveValue('12');
  });
  it('shows the SAP unit in the unit box', () => {
    render(<NotificationWorkspace fields={{}} dynamicFields={[]} items={null} causes={null} tasks={null} activities={null} activeTab="Malfunction data" onTabChange={() => {}} durationUnit="H" />);
    expect(screen.getByLabelText('Breakdown Duration Unit')).toHaveValue('H');
  });
});
