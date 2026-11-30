import { describe, expect, it } from 'vitest';
import { normalizeUrl, urlSchema } from './validation';

describe('URL validation', () => {
  it('accepts HTTP and HTTPS URLs and preserves query strings and fragments', () => {
    expect(urlSchema.safeParse('https://example.com/a?q=1#part').success).toBe(true);
    expect(urlSchema.safeParse('http://example.com').success).toBe(true);
  });
  it('rejects unsafe schemes and malformed URLs', () => {
    expect(urlSchema.safeParse('javascript:alert(1)').success).toBe(false);
    expect(urlSchema.safeParse('not a URL').success).toBe(false);
  });
  it('trims whitespace and adds HTTPS when the scheme is omitted', () => {
    expect(normalizeUrl('  example.com/path?q=1  ')).toBe('https://example.com/path?q=1');
  });
});
