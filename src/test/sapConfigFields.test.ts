import { describe, expect, it } from 'vitest';
import { buildBodyTemplateJson, reconcileFieldsWithBodyTemplate, type SapFieldMapping } from '@/lib/sapConfig';
import { CREATE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD } from '@/lib/sapFunctionalLocationCreate';

const defaults: SapFieldMapping[] = Object.keys(CREATE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD).map((sapParameter, index) => ({
  id: `fl-${index + 1}`,
  uiFieldName: `Label ${sapParameter}`,
  sapParameter,
  dataType: sapParameter === 'START_FROM' ? 'Date' : 'String',
  required: index < 6,
}));

describe('Functional Location field generation', () => {
  it('fills missing mappings from every key in the actual payload', () => {
    const partial = defaults.slice(0, 14).map(field => ({ ...field }));
    const tplnrIndex = partial.findIndex(field => field.sapParameter === 'TPLNR');
    partial[tplnrIndex] = { ...partial[tplnrIndex], uiFieldName: 'Saved Functional Location', required: false };
    const payload = JSON.stringify({
      ...CREATE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD,
      TPLNR: '1100-RD',
    });

    const reconciled = reconcileFieldsWithBodyTemplate(partial, payload, defaults);

    expect(reconciled).toHaveLength(28);
    expect(reconciled.map(field => field.sapParameter)).toEqual(Object.keys(CREATE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD));
    expect(reconciled.find(field => field.sapParameter === 'TPLNR')).toMatchObject({
      id: `fl-${tplnrIndex + 1}`,
      uiFieldName: 'Saved Functional Location',
      sapParameter: 'TPLNR',
      required: false,
    });
    expect(new Set(reconciled.map(field => field.sapParameter))).toHaveLength(28);
    expect(JSON.parse(buildBodyTemplateJson(reconciled, '', payload))).toEqual({
      ...CREATE_FUNCTIONAL_LOCATION_SAMPLE_PAYLOAD,
      TPLNR: '1100-RD',
    });
  });

  it('adds unknown payload keys dynamically without dropping saved mappings', () => {
    const payload = JSON.stringify({ TPLNR: 'A-1', NEW_SAP_FIELD: 'live value' });
    const reconciled = reconcileFieldsWithBodyTemplate([defaults[0]], payload, defaults);

    expect(reconciled.map(field => field.sapParameter)).toEqual(['TPLNR', 'NEW_SAP_FIELD', 'ACTION']);
    expect(reconciled[1]).toMatchObject({
      uiFieldName: 'NEW_SAP_FIELD',
      sapParameter: 'NEW_SAP_FIELD',
      dataType: 'String',
      required: false,
    });
    expect(JSON.parse(buildBodyTemplateJson(reconciled, '', payload))).toEqual({
      TPLNR: 'A-1',
      NEW_SAP_FIELD: 'live value',
      ACTION: '',
    });
  });
});

describe('nested payload field generation', () => {
  it('generates every Work Center leaf key dynamically and preserves the payload', () => {
    const payload = JSON.stringify({
      arbpl: '3750EL22',
      werks: '3750',
      enabled: true,
      capacity: 2,
      items: [{
        kapart: '002',
        planr: '001',
        KAPTER: 'X',
        utilization: 99.5,
      }],
    });

    const reconciled = reconcileFieldsWithBodyTemplate([], payload);

    expect(reconciled.map(field => field.sapParameter)).toEqual([
      'arbpl',
      'werks',
      'enabled',
      'capacity',
      'items[].kapart',
      'items[].planr',
      'items[].KAPTER',
      'items[].utilization',
    ]);
    expect(reconciled.map(field => field.dataType)).toEqual([
      'String', 'String', 'Boolean', 'Integer', 'String', 'String', 'String', 'Decimal',
    ]);
    expect(JSON.parse(buildBodyTemplateJson(reconciled, '', payload))).toEqual(JSON.parse(payload));
  });

  it('merges matching nested mappings without duplicates', () => {
    const payload = JSON.stringify({ items: [{ ktext: 'TEST1', PLANR: '001' }] });
    const saved: SapFieldMapping[] = [{
      id: 'saved-item-ktext',
      uiFieldName: 'Item Description',
      sapParameter: 'items[].ktext',
      dataType: 'String',
      required: true,
    }];

    const reconciled = reconcileFieldsWithBodyTemplate(saved, payload);

    expect(reconciled).toHaveLength(2);
    expect(reconciled[0]).toMatchObject({
      id: 'saved-item-ktext',
      uiFieldName: 'Item Description',
      sapParameter: 'items[].ktext',
      required: true,
    });
    expect(reconciled[1]?.sapParameter).toBe('items[].PLANR');
  });
});