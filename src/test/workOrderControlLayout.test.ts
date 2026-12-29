import { describe, it, expect } from 'vitest';
import { workOrderSapSections } from '@/components/work-orders/workOrderPresentation';

describe('Work Order Control tab layout', () => {
  const control = workOrderSapSections.filter(section => section.tab === 'control');
  it('follows SAP section order', () => {
    expect(control.map(section => section.title)).toEqual(['Administrative data', 'Planning indicator', 'Parameters', 'Reservations/purchase requisitions']);
  });
  it('lists SAP parameter fields', () => {
    expect(control[2].slots.map(slot => slot.label)).toEqual(['Costing Sheet', 'Status Profile', 'Overhead key', 'PriorityType', 'Plnd Costing Va', 'Category', 'Act. Costing Va', 'MaintProfile', 'RA Key', 'ExternProfile', 'Op./act. incrmt', 'Mat.Profile', 'Network Profile']);
  });
  it('binds the SAP Planning indicator radio choices to Order Planning ID codes', () => {
    expect(control[1].slots[0]).toMatchObject({ label: 'Indicator', aliases: ['ORDPLANID'], kind: 'radio', options: [{ value: '1', label: 'Planned order' }, { value: '3', label: 'Immediate order' }, { value: '2', label: 'Unplanned order' }] });
  });
});
