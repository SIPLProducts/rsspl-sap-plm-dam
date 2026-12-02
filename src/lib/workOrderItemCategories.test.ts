import { describe, it, expect } from 'vitest';
import { WORK_ORDER_ITEM_CATEGORIES, itemCategoryOptions } from './workOrderItemCategories';
describe('item categories', () => {
  it('lists C, L, M, N, R, T', () => expect(WORK_ORDER_ITEM_CATEGORIES.map(o => o.code)).toEqual(['C', 'L', 'M', 'N', 'R', 'T']));
  it('keeps an unknown SAP value', () => expect(itemCategoryOptions('X').map(o => o.code)).toEqual(['C', 'L', 'M', 'N', 'R', 'T', 'X']));
});
