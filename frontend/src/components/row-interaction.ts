import type { KeyboardEvent, MouseEvent } from 'react';

export function isRowAction(event: MouseEvent<HTMLElement>): boolean {
  return !(event.target as Element).closest('button, a, input, select, textarea, details, [data-row-ignore]');
}

export function activateRow(event: KeyboardEvent<HTMLElement>, toggle: () => void) {
  if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    toggle();
  }
}
