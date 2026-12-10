import { describe, it, expect, afterEach, vi } from 'vitest';
import { shareFile } from './share';

const nav = navigator as any;
afterEach(() => { delete nav.canShare; delete nav.share; vi.restoreAllMocks(); });

describe('shareFile', () => {
  it('compartilhado', async () => {
    nav.canShare = () => true; nav.share = vi.fn().mockResolvedValue(undefined);
    expect(await shareFile('a.json', '{}', 'application/json')).toBe('shared');
  });
  it('cancelado pela pessoa', async () => {
    nav.canShare = () => true; nav.share = vi.fn().mockRejectedValue(Object.assign(new Error('x'), { name: 'AbortError' }));
    expect(await shareFile('a.json', '{}', 'application/json')).toBe('cancelled');
  });
  it('erro do navegador não conta como backup feito', async () => {
    nav.canShare = () => true; nav.share = vi.fn().mockRejectedValue(Object.assign(new Error('x'), { name: 'NotAllowedError' }));
    expect(await shareFile('a.json', '{}', 'application/json')).toBe('failed');
  });
  it('sem compartilhamento, baixa o arquivo', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:x'); URL.revokeObjectURL = vi.fn();
    expect(await shareFile('a.json', '{}', 'application/json')).toBe('downloaded');
  });
});
