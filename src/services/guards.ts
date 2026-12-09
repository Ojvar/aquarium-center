import type { AquariumDesign, Order } from '@/types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isDesign(value: unknown): value is AquariumDesign {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    isRecord(value.tank) &&
    isRecord(value.background) &&
    isRecord(value.lighting) &&
    Array.isArray(value.items)
  );
}

export function isOrder(value: unknown): value is Order {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.total === 'number' &&
    isDesign(value.design) &&
    Array.isArray(value.lines)
  );
}
