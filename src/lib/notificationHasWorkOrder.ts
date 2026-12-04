/** A notification already has a work order when SAP returned a nonblank Order Number. */
export const hasWorkOrder = (n: { OrderNumber?: unknown } | null | undefined) => Boolean(String(n?.OrderNumber ?? '').trim());
