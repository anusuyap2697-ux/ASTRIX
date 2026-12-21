import express from 'express';
import {Readable} from 'node:stream';
import worker from '../dist/server/index.js';
import {d1Http} from './d1-http.js';

export function createApp(settings = process.env, db = d1Http(settings)) {
  const app = express();
  app.disable('x-powered-by');
  // A standalone deployment never accepts headers that only a private Sites gateway can vouch for.
  const env = {...settings, DB: db, AUTH_PROVIDER: 'firebase', SEVA_TRUST_SITES_IDENTITY: 'false'};
  app.use(async (incoming, outgoing) => {
    try {
      const host = incoming.headers.host;
      if (!host || !/^[A-Za-z0-9.-]+(?::[0-9]{1,5})?$/.test(host) ||
          !incoming.originalUrl.startsWith('/') || incoming.originalUrl.startsWith('//')) {
        outgoing.status(400).end();
        return;
      }
      const headers = new Headers();
      for (let i = 0; i < incoming.rawHeaders.length; i += 2) {
        headers.append(incoming.rawHeaders[i], incoming.rawHeaders[i + 1]);
      }
      const init = {method: incoming.method, headers};
      if (incoming.method !== 'GET' && incoming.method !== 'HEAD') {
        init.body = Readable.toWeb(incoming);
        init.duplex = 'half';
      }
      const origin = (settings.VERCEL === '1' || incoming.socket.encrypted ? 'https://' : 'http://') + host;
      const response = await worker.fetch(new Request(origin + incoming.originalUrl, init), env);
      outgoing.status(response.status);
      for (const [name, value] of response.headers) outgoing.setHeader(name, value);
      if (!response.body || incoming.method === 'HEAD') outgoing.end();
      else {
        const stream = Readable.fromWeb(response.body);
        stream.once('error', () => outgoing.destroy());
        outgoing.once('close', () => stream.destroy());
        stream.pipe(outgoing);
      }
    } catch {
      if (outgoing.headersSent) outgoing.destroy();
      else outgoing.set('Cache-Control', 'no-store').status(503).json({error: 'The support desk is temporarily unavailable.'});
    }
  });
  return app;
}

export default createApp();
