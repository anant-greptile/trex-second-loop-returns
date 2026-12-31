import { createServer } from 'node:http';
import { Problem } from './ui.js';

const services = {
  mail: { service: 'Parcel Post', prefix: 'MAIL', instructions: 'Attach the label and hand the parcel to a postal clerk.' },
  dropoff: { service: 'Loop Counter', prefix: 'DROP', instructions: 'Show this label at a Loop Counter drop-off location.' },
};

export const labelPort = Number(process.env.LABEL_PORT ?? 3203);

export async function labelRequest(path, data) {
  try {
    const response = await fetch(`http://127.0.0.1:${labelPort}${path}`, {
      method: data ? 'POST' : 'GET',
      headers: data ? { 'Content-Type': 'application/json' } : {},
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) throw new Error('Unexpected status from the label service.');
    return await response.json();
  } catch {
    throw new Problem(`Label service is unavailable at 127.0.0.1:${labelPort}. Start it with npm run start:labels or run npm start to start both services.`, 503);
  }
}

export function labelServer() {
  return createServer(async (request, response) => {
    const json = (status, body) => {
      response.writeHead(status, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify(body));
    };
    if (request.method === 'GET' && request.url === '/healthz') return json(200, { ready: true });
    if (request.method !== 'POST' || request.url !== '/labels') return json(404, { error: 'Unavailable' });
    try {
      let raw = '';
      for await (const chunk of request) {
        raw += chunk;
        if (raw.length > 1000) return json(413, { error: 'Request too large' });
      }
      const { id, method } = JSON.parse(raw);
      if (typeof id !== 'string' || !/^RT-\d+$/.test(id) || !Object.hasOwn(services, method)) {
        return json(400, { error: 'Unknown return or method' });
      }
      const { prefix, service, instructions } = services[method];
      return json(201, { method, service, instructions, tracking: prefix + '-' + id.slice(3) });
    } catch {
      return json(400, { error: 'Invalid label request' });
    }
  });
}
