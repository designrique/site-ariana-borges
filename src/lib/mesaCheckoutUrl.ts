// Both InfinitePay response formats, shared by the API and browser redirect guard.
export function mesaCheckoutUrl(raw: string): URL {
  const url = new URL(raw);
  const invoice = /^\/institutoarianaborges\/[a-zA-Z0-9_-]{1,160}\/?$/.test(url.pathname);
  const encrypted = /^\/institutoarianaborges\/?$/.test(url.pathname) &&
    url.searchParams.getAll('lenc').length === 1 && /^[a-zA-Z0-9_.-]+$/.test(url.searchParams.get('lenc') || '');
  if (url.protocol !== 'https:' || url.hostname !== 'checkout.infinitepay.io' || url.username || url.password || url.port || url.hash || !(invoice || encrypted)) {
    throw new Error('Destino de pagamento inválido.');
  }
  return url;
}
