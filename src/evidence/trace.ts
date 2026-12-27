import { readFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';
import { redact } from './redact.ts';
import type { NetworkRequest } from './types.ts';

const MAX_BODY = 1500;
const MAX_CONSOLE = 30;
/** Scripts, styles and images say nothing about a failure unless they failed to load. */
const STATIC = /\.(js|mjs|css|map|png|jpe?g|avif|webp|svg|ico|woff2?|ttf)(\?|$)|\/@(vite|fs|ng)\/|\/assets\/|^wss?:/;

interface TraceBody { _file?: string; _sha1?: string; text?: string; mimeType?: string }

/** Reads the parts of a Playwright trace.zip that explain a failure: API traffic and console messages. */
export function readTrace(path: string): { network: NetworkRequest[]; console: string[] } {
  const files = unzipSync(readFileSync(path), {
    filter: ({ name }) => /\.(network|trace)$/.test(name) || name.startsWith('resources/'),
  });
  const lines = (suffix: string) =>
    Object.keys(files)
      .filter((name) => name.endsWith(suffix))
      .flatMap((name) => strFromU8(files[name]).split('\n').filter(Boolean).map((line) => JSON.parse(line)));

  const body = (content?: TraceBody): string | null => {
    if (!content) return null;
    if (content.text) return clip(content.text);
    const file = files[content._file ?? `resources/${content._sha1}`];
    const isText = !content.mimeType || /json|text|xml|form/.test(content.mimeType);
    return file && isText ? clip(strFromU8(file)) : null;
  };

  const network = lines('.network')
    .filter((entry) => entry.type === 'resource-snapshot')
    .map(({ snapshot }) => snapshot)
    .sort((a, b) => (a._monotonicTime ?? 0) - (b._monotonicTime ?? 0))
    .filter(({ request, response }) => {
      if (request.method === 'OPTIONS') return false;
      return !STATIC.test(request.url) || response.status >= 400 || response.status <= 0;
    })
    .map(({ request, response, time }): NetworkRequest => {
      const isPage = /html/.test(response.content?.mimeType ?? '');
      return {
        method: request.method,
        url: redact(request.url),
        status: response.status,
        failure: response._failureText ?? null,
        durationMs: Math.round(time ?? 0),
        requestBody: body(request.postData),
        // The page itself is covered by the page snapshot; its HTML shell would only take up room.
        responseBody: isPage && response.status < 400 ? null : body(response.content),
      };
    });

  const console = lines('.trace')
    .filter((e) => (e.type === 'console' && /error|warning/.test(e.messageType)) || (e.type === 'event' && e.method === 'pageError'))
    .map((e) => e.type === 'console'
      ? `[${e.messageType}] ${e.text}`
      : `[page error] ${e.params?.error?.error?.message ?? JSON.stringify(e.params)}`)
    .map((text) => redact(text).slice(0, 600));

  return { network, console: console.slice(0, MAX_CONSOLE) };
}

function clip(text: string): string {
  const safe = redact(text);
  return safe.length <= MAX_BODY ? safe : `${safe.slice(0, MAX_BODY)}… [cut, ${safe.length} characters in total]`;
}
