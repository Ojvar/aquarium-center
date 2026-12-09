import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import en from '@/i18n/en';
import fa from '@/i18n/fa';
import ar from '@/i18n/ar';
import de from '@/i18n/de';

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [k, v] of Object.entries(tree)) {
    const key = prefix ? prefix + '.' + k : k;
    if (typeof v === 'string') out.set(key, v);
    else for (const [ck, cv] of flatten(v, key)) out.set(ck, cv);
  }
  return out;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === '__tests__' || name === 'i18n' ? [] : sourceFiles(p);
    return /\.(ts|vue)$/.test(name) ? [p] : [];
  });
}

const enKeys = flatten(en);
const placeholders = (s: string): string[] => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '').sort();

describe('i18n', () => {
  it('every literal key used in the source exists in English', () => {
    const missing = new Set<string>();
    const call = /\b(?:t|te)\(\s*'([A-Za-z0-9_.-]+)'\s*[,)]/g;
    const namespaces = Object.keys(en).join('|');
    const literal = new RegExp("'((?:" + namespaces + ")\\.[A-Za-z0-9_.-]*[A-Za-z0-9_-])'(?!\\s*\\+)", 'g');
    for (const file of sourceFiles(join(__dirname, '..'))) {
      const src = readFileSync(file, 'utf8');
      for (const re of [call, literal]) for (const m of src.matchAll(re)) if (m[1] && !enKeys.has(m[1])) missing.add(m[1]);
    }
    expect([...missing]).toEqual([]);
  });

  it.each([
    ['fa', fa],
    ['ar', ar],
    ['de', de],
  ])('%s has exactly the English keys, non-empty, with matching placeholders', (_locale, messages) => {
    const keys = flatten(messages);
    expect([...keys.keys()].sort()).toEqual([...enKeys.keys()].sort());
    for (const [k, v] of keys) {
      expect(v.trim(), k).not.toBe('');
      expect(placeholders(v), k).toEqual(placeholders(enKeys.get(k) ?? ''));
    }
  });
});
