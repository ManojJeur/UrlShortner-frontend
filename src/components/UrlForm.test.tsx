import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import UrlForm from './UrlForm';
import { urlsApi } from '../lib/api';

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/api')>();
  return { ...actual, urlsApi: { create: vi.fn() }, aiApi: { suggest: vi.fn() } };
});

describe('URL shortening form', () => {
  beforeEach(() => vi.clearAllMocks());
  it('submits a validated destination and renders the real API result', async () => {
    vi.mocked(urlsApi.create).mockResolvedValue({ id: 5, originalUrl: 'https://example.com', shortCode: 'abc1234', shortUrl: 'http://localhost:8080/r/abc1234', customAlias: null, clickCount: 0, enabled: true, expiresAt: null, createdAt: '2026-01-01T00:00:00Z' });
    render(<UrlForm />);
    fireEvent.change(screen.getByLabelText('Paste your long URL'), { target: { value: ' example.com ' } });
    fireEvent.click(screen.getByRole('button', { name: /shorten link/i }));
    expect(await screen.findByRole('link', { name: /http:\/\/localhost:8080\/r\/abc1234/ })).toBeInTheDocument();
    expect(urlsApi.create).toHaveBeenCalledWith({ originalUrl: 'https://example.com' });
  });
  it('shows API failures and never renders a successful result', async () => {
    vi.mocked(urlsApi.create).mockRejectedValue(new Error('Conflict: alias already exists'));
    render(<UrlForm />);
    fireEvent.change(screen.getByLabelText('Paste your long URL'), { target: { value: 'https://example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /shorten link/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Conflict: alias already exists');
    expect(screen.queryByText('Your short link is ready')).not.toBeInTheDocument();
  });
  it('copies the returned URL to the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    vi.mocked(urlsApi.create).mockResolvedValue({ id: 2, originalUrl: 'https://example.com', shortCode: 'tiny', shortUrl: 'https://s.example/tiny', customAlias: null, clickCount: 0, enabled: true, expiresAt: null, createdAt: '2026-01-01T00:00:00Z' });
    render(<UrlForm />);
    fireEvent.change(screen.getByLabelText('Paste your long URL'), { target: { value: 'https://example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /shorten link/i }));
    await screen.findByText('https://s.example/tiny');
    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('https://s.example/tiny'));
  });
});
