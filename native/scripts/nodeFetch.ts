// Jest replaces fetch with a stand-in that sends nothing, so real requests go through Node's HTTPS. Callers put their own guard in front of this.
type Done = (res: { statusCode?: number; statusMessage?: string; headers: Record<string, string | string[] | undefined>; setEncoding(e: string): void; on(ev: string, cb: (chunk: string) => void): void }) => void;
const https = jest.requireActual('node:https') as { request(url: URL, o: object, cb: Done): { on(ev: string, cb: (e: Error) => void): void; setTimeout(ms: number, cb: () => void): void; destroy(e: Error): void; end(body?: string): void } };
export function send(url: URL, init: RequestInit | undefined): Promise<Response> {
  const headers: Record<string, string> = {};
  const h = init?.headers as unknown;
  if (h && typeof (h as Headers).forEach === 'function') (h as Headers).forEach((v, k) => { headers[k] = v; }); else Object.assign(headers, h ?? {});
  return new Promise((ok, no) => {
    const req = https.request(url, { method: init?.method ?? 'GET', headers }, (res) => {
      let text = '';
      res.setEncoding('utf8'); res.on('data', (c) => { text += c; });
      res.on('end', () => {
        const status = res.statusCode ?? 0;
        const out = {
          ok: status >= 200 && status < 300, status, statusText: res.statusMessage ?? '', url: url.href,
          headers: { get: (k: string) => { const v = res.headers[k.toLowerCase()]; return v === undefined ? null : String(v); } },
          text: async () => text, json: async () => JSON.parse(text), clone: () => out,
        };
        ok(out as unknown as Response);
      });
    });
    req.on('error', no); req.setTimeout(20000, () => req.destroy(new Error('timed out')));
    req.end(typeof init?.body === 'string' ? init.body : undefined);
  });
}
