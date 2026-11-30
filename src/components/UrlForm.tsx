import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowUpRight, Check, Copy, Link2, LoaderCircle, Share2, Sparkles } from 'lucide-react';
import { urlsApi, errorMessage, type ShortUrl, aiApi } from '../lib/api';
import { normalizeUrl, urlSchema } from '../lib/validation';

const schema = z.object({ originalUrl: urlSchema, customAlias: z.string().max(32).regex(/^[a-zA-Z0-9_-]*$/, 'Use letters, numbers, underscores, or hyphens').optional(), expiresAt: z.string().optional() });
type Values = z.infer<typeof schema>;
export default function UrlForm({ onCreated, compact = false }: { onCreated?: (url: ShortUrl) => void; compact?: boolean }) {
  const [result, setResult] = useState<ShortUrl | null>(null); const [error, setError] = useState(''); const [copied, setCopied] = useState(false); const [suggesting, setSuggesting] = useState(false); const [suggestion, setSuggestion] = useState('');
  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { originalUrl: '', customAlias: '', expiresAt: '' } });
  const original = watch('originalUrl');
  const submit = handleSubmit(async (values) => { setError(''); setResult(null); try { const created = await urlsApi.create({ originalUrl: normalizeUrl(values.originalUrl), ...(values.customAlias?.trim() ? { customAlias: values.customAlias.trim() } : {}), ...(values.expiresAt ? { expiresAt: new Date(values.expiresAt).toISOString() } : {}) }); setResult(created); onCreated?.(created); } catch (e) { setError(typeof e === 'object' && e !== null && 'response' in e && (e as { response?: { status?: number } }).response?.status === 401 ? 'Sign in or create an account to shorten links. Your backend requires an account.' : errorMessage(e)); } });
  const copy = async () => { if (!result) return; await navigator.clipboard.writeText(result.shortUrl); setCopied(true); window.setTimeout(() => setCopied(false), 1800); };
  const share = async () => { if (!result || !navigator.share) return; try { await navigator.share({ title: 'Short link', url: result.shortUrl }); } catch (e) { if (e instanceof Error && e.name !== 'AbortError') setError(e.message); } };
  const suggest = async () => { try { setSuggesting(true); const data = await aiApi.suggest({ originalUrl: normalizeUrl(original) }); const item = data.suggestions?.[0] || data.seoFriendlyAlias || data.requestedAlias; if (item) { setSuggestion(item); setValue('customAlias', item); } } catch (e) { setError(errorMessage(e)); } finally { setSuggesting(false); } };
  return <div className={`rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6 ${compact ? '' : 'max-w-3xl'}`}>
    <form onSubmit={submit} noValidate>
      <label className="mb-2 block text-sm font-semibold text-ink" htmlFor="destination">Paste your long URL</label>
      <div className="flex flex-col gap-3 sm:flex-row"><div className="relative min-w-0 flex-1"><Link2 className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input id="destination" autoComplete="url" placeholder="https://yourwebsite.com/your-long-link" {...register('originalUrl')} className="field pl-11" aria-invalid={Boolean(errors.originalUrl)} /></div><button disabled={isSubmitting} className="button-primary shrink-0" type="submit">{isSubmitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <span>Shorten link</span>}<ArrowUpRight className="h-4 w-4" /></button></div>
      {errors.originalUrl && <p className="mt-2 text-sm text-red-600">{errors.originalUrl.message}</p>}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center"><span className="text-sm text-muted">Custom alias</span><input aria-label="Custom alias (optional)" placeholder="optional" {...register('customAlias')} className="field h-10 flex-1" /><button type="button" onClick={suggest} disabled={!original?.trim() || suggesting} className="button-quiet h-10"><Sparkles className="h-4 w-4" />{suggesting ? 'Thinking…' : 'Suggest alias'}</button></div>
      {errors.customAlias && <p className="mt-2 text-sm text-red-600">{errors.customAlias.message}</p>}{suggestion && <p className="mt-2 text-xs text-green">AI suggested “{suggestion}” · edit it before shortening</p>}
      <label className="mt-3 flex flex-col gap-2 text-xs text-muted sm:flex-row sm:items-center">Optional expiration<input type="datetime-local" min={new Date().toISOString().slice(0, 16)} {...register('expiresAt')} className="field h-10 sm:max-w-xs" /></label>
    </form>
    {error && <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</div>}
    {result && <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl bg-[#f3f7f3] p-4 sm:flex-row sm:items-center"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-green">Your short link is ready</p><a href={result.shortUrl} target="_blank" rel="noreferrer" className="mt-1 block truncate text-lg font-semibold text-green hover:underline">{result.shortUrl}<ArrowUpRight className="ml-1 inline h-4 w-4" /></a></div><div className="flex gap-2"><button className="button-secondary" onClick={copy} type="button">{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? 'Copied' : 'Copy link'}</button>{typeof navigator.share === 'function' && <button className="button-secondary" onClick={share} type="button"><Share2 className="h-4 w-4"/>Share</button>}</div></div>}
  </div>;
}
