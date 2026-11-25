import { describe, expect, test } from 'bun:test';
import { crop, transformOptions } from '../data/index.js';

const rect = { x: 10, y: 20, width: 300, height: 200, rotate: 0, flip: false, pictureWidth: 800, pictureHeight: 600 };
const fake = () => {
  const calls = [];
  return { calls, fs: {
    mkdir: async (...a) => { calls.push(['mkdir', ...a]); },
    transformImage: async (from, to, options) => { calls.push(['transform', from, to, options]); return { path: `${to}.jpg` }; },
  } };
};

describe('transformOptions', () => {
  test('passes the crop alone when nothing is turned', () => {
    expect(transformOptions(rect)).toEqual({ crop: { x: 10, y: 20, width: 300, height: 200 } });
  });
  test('passes the turn, the mirroring, the type and the quality', () => {
    expect(transformOptions({ ...rect, rotate: 270, flip: true }, { format: 'webp', quality: 0.5, metadata: 'none' })).toEqual({
      rotate: 270, flip: 'horizontal', crop: { x: 10, y: 20, width: 300, height: 200 }, type: 'image/webp', quality: 0.5, metadata: 'none',
    });
  });
  test('shrinks to a width and never enlarges', () => {
    expect(transformOptions(rect, { width: 100 }).resizeWidth).toBe(100);
    expect(transformOptions(rect, { width: 300 }).resizeWidth).toBeUndefined();
    expect(transformOptions(rect, { width: 900 }).resizeWidth).toBeUndefined();
  });
  test('refuses what is not a crop', () => {
    for (const r of [null, { ...rect, x: -1 }, { ...rect, width: 0 }, { ...rect, y: 1.5 }, { ...rect, rotate: 45 }]) expect(() => transformOptions(r)).toThrow(TypeError);
    for (const o of [{ format: 'gif' }, { format: 'toString' }, { quality: 2 }, { quality: NaN }, { width: 0 }, { width: 1.5 }]) expect(() => transformOptions(rect, o)).toThrow(TypeError);
  });
});

describe('crop', () => {
  test('makes the folder, writes, and answers the written path', async () => {
    const s = fake();
    expect(await crop(s, 'app:/data/a.jpg', rect, { to: 'app:/data/avatars/me' })).toBe('app:/data/avatars/me.jpg');
    expect(s.calls[0]).toEqual(['mkdir', 'app:/data/avatars']);
    expect(s.calls[1][1]).toBe('app:/data/a.jpg');
  });
  test('names the file after the crop, the same each time', async () => {
    const s = fake();
    const a = await crop(s, 'app:/data/a.jpg', rect);
    const b = await crop(s, 'app:/data/a.jpg', rect);
    const c = await crop(s, 'app:/data/a.jpg', { ...rect, x: 11 });
    expect(a).toBe(b);
    expect(c).not.toBe(a);
    expect(a).toMatch(/^app:\/tmp\/exact-crop\/[0-9a-f]{16}\.jpg$/);
  });
  test('refuses paths that are not the app\'s, before touching storage', async () => {
    const s = fake();
    await expect(crop(s, 'https://example.com/a.jpg', rect)).rejects.toThrow(TypeError);
    await expect(crop(s, 'app:/data/a.jpg', rect, { to: '/tmp/x' })).rejects.toThrow(TypeError);
    expect(s.calls).toEqual([]);
  });
  test('lets the host\'s refusal through', async () => {
    const s = fake();
    s.fs.transformImage = async () => { throw Object.assign(new Error('no encoder'), { code: 'unsupported' }); };
    await expect(crop(s, 'app:/data/a.jpg', rect)).rejects.toMatchObject({ code: 'unsupported' });
  });
});
