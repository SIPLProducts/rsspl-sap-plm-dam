import { useLayoutEffect, useRef } from 'react';

const controls = 'input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]), textarea, select, button[role="combobox"]';

/** Presentation only: measure labels, never values or SAP fields. */
export function useWorkOrderLabelWidths(enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!enabled || !root) return;
    let frame = 0;
    let disposed = false;
    const canvas = document.createElement('canvas');
    const measure = (label: HTMLElement) => {
      if (!label.getBoundingClientRect().width) return 0;
      const context = canvas.getContext('2d');
      if (!context) return 0;
      const font = getComputedStyle(label);
      context.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
      return Math.ceil(context.measureText(label.textContent?.trim() ?? '').width) + 24;
    };
    const size = (scope: HTMLElement, width: number) => {
      const fields = Array.from(scope.querySelectorAll<HTMLElement>(controls));
      if (!fields.length || !width) return 0;
      const fieldWidth = Math.max(width, ...fields.map(field => {
        if (field.matches('input[type="date"], input[type="datetime-local"]')) return 160;
        if (field.matches('input[type="time"]')) return 120;
        return field.matches('select, [role="combobox"]') ? width + 20 : width;
      }));
      fields.forEach(field => {
        field.dataset.labelSized = 'true';
        field.style.setProperty('--work-order-input-width', `${fieldWidth}px`);
      });
      // Lookup/service buttons occupy their own space, not the input's width.
      const buttons = Array.from(scope.querySelectorAll<HTMLElement>('button:not([role="combobox"]), [role="button"]'));
      return fieldWidth + buttons.reduce((sum, button) => sum + button.getBoundingClientRect().width + 4, 0);
    };
    const apply = () => {
      root.querySelectorAll<HTMLLabelElement>('label[for]').forEach(label => {
        const target = document.getElementById(label.htmlFor);
        const group = label.parentElement;
        if (!target || !group || !root.contains(target) || !target.matches(controls) || !group.contains(target)) return;
        const width = measure(label);
        if (size(group, width)) group.dataset.labelSizedGroup = 'true';
      });
      root.querySelectorAll<HTMLTableElement>('table').forEach(table => {
        const headings = Array.from(table.querySelectorAll<HTMLTableCellElement>('thead tr:first-child th'));
        headings.forEach((heading, index) => {
          const width = measure(heading);
          if (!width) return;
          let columnWidth = width;
          let hasFields = false;
          Array.from(table.tBodies).forEach(body => Array.from(body.rows).forEach(row => {
            if (row.cells.length !== headings.length) return;
            const cell = row.cells[index];
            if (!cell) return;
            const usedWidth = size(cell, width);
            if (usedWidth) { hasFields = true; columnWidth = Math.max(columnWidth, usedWidth + 16); }
          }));
          if (!hasFields) return;
          [heading, ...Array.from(table.tBodies).flatMap(body => Array.from(body.rows).filter(row => row.cells.length === headings.length).map(row => row.cells[index]))].forEach(cell => {
            if (!cell) return;
            cell.dataset.labelSizedColumn = 'true';
            cell.style.setProperty('--work-order-column-width', `${columnWidth}px`);
          });
        });
      });
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(apply); };
    const observer = new MutationObserver(schedule);
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    window.addEventListener('resize', schedule);
    schedule();
    void document.fonts?.ready.then(() => { if (!disposed) schedule(); });
    return () => { disposed = true; observer.disconnect(); window.removeEventListener('resize', schedule); cancelAnimationFrame(frame); };
  }, [enabled]);
  return ref;
}