import { describe, it, expect } from 'vitest';
import { installNumberWheelGuard } from '@/lib/numberWheelGuard';

describe('number wheel guard', () => {
  it('releases a focused number box on scroll so its value cannot step', () => {
    const off = installNumberWheelGuard();
    const input = document.createElement('input'); input.type = 'number'; input.value = '5';
    document.body.appendChild(input); input.focus();
    input.dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaY: 100 }));
    expect(document.activeElement).not.toBe(input);
    expect(input.value).toBe('5');
    off(); input.remove();
  });
});
