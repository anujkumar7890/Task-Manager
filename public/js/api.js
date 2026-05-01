// ===== API helper =====
const API = (() => {
  const BASE = '/api';

  function getToken() { return localStorage.getItem('token'); }

  async function req(method, path, body) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    const tok = getToken();
    if (tok) opts.headers['Authorization'] = `Bearer ${tok}`;
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(BASE + path, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || 'Request failed'), { status: res.status, data });
    return data;
  }

  return {
    get: (p) => req('GET', p),
    post: (p, b) => req('POST', p, b),
    put: (p, b) => req('PUT', p, b),
    patch: (p, b) => req('PATCH', p, b),
    delete: (p) => req('DELETE', p),
  };
})();
