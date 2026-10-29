import type { WorkOrderConfiguredField } from '@/lib/sapWorkOrderCreate';

/**
 * Edit/Display use the Create screen's field list as their layout.
 * Each Create field is bound to the matching Change/detail field (same section, case-insensitive key)
 * so saves keep writing to the configured Change key; Create fields without a Change match become
 * screen-only fields (ui.* path) that still show live SAP values. Change-only fields are not shown.
 */
export function alignEditFieldsToCreate(createFields: WorkOrderConfiguredField[], detailFields: WorkOrderConfiguredField[]): WorkOrderConfiguredField[] {
  if (!createFields.length) return detailFields;
  return createFields.map(field => {
    const match = detailFields.find(detail => detail.section === field.section && detail.key.toUpperCase() === field.key.toUpperCase());
    return match ? { ...match, label: field.label, required: field.required } : { ...field, path: `ui.${field.section}.${field.key}` };
  });
}
