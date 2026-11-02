// SAP PURCHASE_ORDER_FETCH response (EBELN) per plant (WERKS).
export const SAP_PURCHASE_ORDERS: Record<string, string[]> = {
  '3741': ['400024359', '400024940', '400027376', '400027400', '400027637', '400027720', '400028900', '400030887'],
};

export const getPurchaseOrders = (plant: string) => SAP_PURCHASE_ORDERS[plant.trim()] ?? [];
