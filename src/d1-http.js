// Adapter for the small D1 binding surface used by the shared complaint Worker.
export function d1Http(env, send = fetch) {
  const account = env.CLOUDFLARE_ACCOUNT_ID || '';
  const database = env.CLOUDFLARE_D1_DATABASE_ID || '';
  const token = env.CLOUDFLARE_D1_API_TOKEN || '';
  if (!/^[a-f0-9]{32}$/i.test(account) ||
      !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(database) ||
      !/^[A-Za-z0-9_-]+$/.test(token)) return undefined;
  const endpoint = 'https://api.cloudflare.com/client/v4/accounts/' + account + '/d1/database/' + database + '/query';
  function prepare(sql, params = []) {
    async function query() {
      const response = await send(endpoint, {
        method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(8000),
        headers: {authorization: 'Bearer ' + token, 'content-type': 'application/json'},
        body: JSON.stringify({sql, params: params.map(String)}),
      });
      if (!response.ok) throw new Error('Ticket database unavailable');
      const body = await response.json();
      const result = body.result?.[0];
      if (body.success !== true || result?.success !== true || !Array.isArray(result.results)) {
        throw new Error('Ticket database unavailable');
      }
      return result.results;
    }
    return {
      bind: (...bound) => prepare(sql, bound),
      first: async () => (await query())[0] ?? null,
      all: async () => ({results: await query()}),
    };
  }
  return {prepare};
}
