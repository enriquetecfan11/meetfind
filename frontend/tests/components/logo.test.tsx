import React from 'react';
import { afterAll, afterEach, expect, mock, test } from 'bun:test';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

const originals = await Promise.all([
  '../../src/components/ui/dialog',
  '../../src/components/About',
  'next/image',
].map(async path => [path, { ...await import(path) }] as const));
afterAll(() => { for (const [path, exports] of originals) mock.module(path, () => exports); });

const Container = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
mock.module('../../src/components/ui/dialog', () => ({
  Dialog: Container, DialogContent: Container, DialogTitle: Container, DialogTrigger: Container,
}));
mock.module('../../src/components/About', () => ({ About: () => null }));
mock.module('next/image', () => ({
  default: ({ priority, ...props }: React.ImgHTMLAttributes<HTMLImageElement> & { priority?: boolean }) => <img {...props} />,
}));
const { default: Logo } = await import('../../src/components/Logo');

let renderer: ReactTestRenderer | undefined;
afterEach(async () => {
  if (renderer) await act(async () => renderer!.unmount());
  renderer = undefined;
});

test('collapsed logo uses the bundled icon', async () => {
  await act(async () => { renderer = create(<Logo isCollapsed />); });
  const image = renderer!.root.findByType('img');
  expect(image.props.src).toBe('/logo-collapsed.png');
  expect(image.props.alt).toBe('Meet Find');
});

test('expanded logo shows the product name as text', async () => {
  await act(async () => { renderer = create(<Logo isCollapsed={false} />); });
  expect(renderer!.root.findAllByType('img')).toHaveLength(0);
  expect(renderer!.root.findByType('button').props['aria-label']).toBe('About Meet Find');
  expect(renderer!.root.findByType('button').findByType('span').children).toEqual(['Meet Find']);
});
