import React from 'react';
import { afterAll, afterEach, expect, mock, test } from 'bun:test';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

const originals = await Promise.all([
  '../../src/components/ui/dialog',
  '../../src/components/About',
].map(async path => [path, { ...await import(path) }] as const));
afterAll(() => { for (const [path, exports] of originals) mock.module(path, () => exports); });

const Container = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
mock.module('../../src/components/ui/dialog', () => ({
  Dialog: Container, DialogContent: Container, DialogTitle: Container, DialogTrigger: Container,
}));
mock.module('../../src/components/About', () => ({ About: () => null }));
const { default: Logo } = await import('../../src/components/Logo');

let renderer: ReactTestRenderer | undefined;
afterEach(async () => {
  if (renderer) await act(async () => renderer!.unmount());
  renderer = undefined;
});

test('collapsed logo shows only the brand mark', async () => {
  await act(async () => { renderer = create(<Logo isCollapsed />); });
  expect(renderer!.root.findAllByType('svg')).toHaveLength(1);
  // The dialog title is also a span, so only look inside the button.
  expect(renderer!.root.findByType('button').findAllByType('span')).toHaveLength(0);
  expect(renderer!.root.findByType('button').props['aria-label']).toBe('About MeetFind');
});

test('expanded logo shows the mark and the product name', async () => {
  await act(async () => { renderer = create(<Logo isCollapsed={false} />); });
  expect(renderer!.root.findAllByType('svg')).toHaveLength(1);
  expect(renderer!.root.findByType('button').props['aria-label']).toBe('About MeetFind');
  expect(renderer!.root.findByType('button').findByType('span').children).toEqual(['MeetFind']);
});
