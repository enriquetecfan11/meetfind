import { expect, test } from 'bun:test';
import es from '../../src/i18n/locales/es.json';
import en from '../../src/i18n/locales/en.json';

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out[path] = value;
    else Object.assign(out, flatten(value, path));
  }
  return out;
}

const placeholders = (text: string) => [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map(m => m[1]).sort();
const tags = (text: string) => [...text.matchAll(/<\/?(\w+)\s*\/?>/g)].map(m => m[1]).sort();

const esFlat = flatten(es as Tree);
const enFlat = flatten(en as Tree);

test('es and en define the same keys', () => {
  const esKeys = new Set(Object.keys(esFlat));
  const enKeys = new Set(Object.keys(enFlat));
  expect([...enKeys].filter(k => !esKeys.has(k))).toEqual([]);
  expect([...esKeys].filter(k => !enKeys.has(k))).toEqual([]);
});

test('translations keep the same interpolation placeholders and markup tags', () => {
  const mismatches: string[] = [];
  for (const key of Object.keys(enFlat)) {
    if (!(key in esFlat)) continue;
    if (JSON.stringify(placeholders(enFlat[key])) !== JSON.stringify(placeholders(esFlat[key]))) {
      mismatches.push(`placeholders: ${key}`);
    }
    if (JSON.stringify(tags(enFlat[key])) !== JSON.stringify(tags(esFlat[key]))) {
      mismatches.push(`tags: ${key}`);
    }
  }
  expect(mismatches).toEqual([]);
});

test('no translation is empty', () => {
  const empty = [...Object.entries(esFlat), ...Object.entries(enFlat)].filter(([, v]) => !v.trim()).map(([k]) => k);
  expect(empty).toEqual([]);
});
