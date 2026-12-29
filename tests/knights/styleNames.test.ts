// Every page's styles stay in the document, so a name that two files style is styled by both: the wagon's bed once squashed the infirmary's.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const UI = new URL('../../src/knights/ui/', import.meta.url);

it('gives each part of a page a style name of its own', () => {
  const owners = new Map<string, Set<string>>();
  for (const file of readdirSync(UI, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts'))) {
    for (const [, name] of readFileSync(new URL(file.split('\\').join('/'), UI), 'utf8').matchAll(/\.kh \.(kh-[a-z0-9-]+)\s*(?=[{,])/g)) owners.set(name!, (owners.get(name!) ?? new Set()).add(file));
  }
  expect(owners.size).toBeGreaterThan(50);
  expect([...owners].filter(([, files]) => files.size > 1).map(([name, files]) => `${name}: ${[...files].join(', ')}`)).toEqual([]);
});
