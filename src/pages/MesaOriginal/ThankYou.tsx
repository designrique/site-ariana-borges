import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useSearchParams } from 'react-router-dom';

export default function MesaThankYou() {
  const [params] = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'paid' | 'pending' | 'error' | 'missing'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [groupUrl, setGroupUrl] = useState('');
  useEffect(() => {
    const order_nsu = params.get('order_nsu'), slug = params.get('slug'), transaction_nsu = params.get('transaction_nsu');
    if (!order_nsu || !slug || !transaction_nsu) { setStatus('missing'); return; }
    let active = true;
    const controller = new AbortController();
    setStatus('loading');
    setGroupUrl('');
    fetch('/api/verify-payment', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      signal: controller.signal, body: JSON.stringify({ product: 'mesa-salomao-2026', order_nsu, slug, transaction_nsu }),
    }).then(async response => {
      if (!response.ok) throw new Error('Verification failed');
      const data = await response.json();
      if (active) {
        const paid = data.success === true && data.paid === true && data.product === 'mesa-salomao-2026' && data.amount === 69800;
        setGroupUrl(paid && typeof data.group_url === 'string' && data.group_url.startsWith('https://chat.whatsapp.com/') ? data.group_url : '');
        setStatus(paid ? 'paid' : 'pending');
      }
    }).catch(() => { if (active) setStatus('error'); });
    return () => { active = false; controller.abort(); };
  }, [params, attempt]);
  const titles = { loading: 'Verificando pagamento da Mesa de Salomão', paid: 'Pagamento da Mesa de Salomão confirmado', pending: 'Pagamento ainda não confirmado', error: 'Não foi possível verificar o pagamento', missing: 'Dados de pagamento não informados' };
  return <main className="mx-auto max-w-2xl px-6 py-20 text-center">
    <Helmet><title>Mesa de Salomão: confirmação de pagamento</title><meta name="robots" content="noindex, nofollow" /></Helmet>
    <h1 className="font-serif text-4xl text-brand-dark mb-6" aria-live="polite">{titles[status]}</h1>
    {status === 'paid' ? <p>Seu pagamento de R$698,00 da Jornada Completa foi confirmado. Para orientações de acesso, fale com o Instituto Ariana Borges.</p> : <p>A inscrição só é confirmada após a consulta à InfinitePay. Não refaça o pagamento se você já concluiu a compra.</p>}
    {status === 'paid' && groupUrl && <a className="block mt-8 rounded-xl bg-brand-dark px-6 py-3 text-white" href={groupUrl} target="_blank" rel="noopener noreferrer">Entrar no grupo da Mesa de Salomão</a>}
    {['error', 'pending'].includes(status) && <button className="mt-6 rounded-xl bg-brand-dark px-6 py-3 text-white" onClick={() => setAttempt(n => n + 1)}>Verificar novamente</button>}
    <a className="block mt-8 underline" href="https://wa.me/558199878407" target="_blank" rel="noopener noreferrer">Falar com o Instituto Ariana Borges</a>
    <Link className="block mt-6 underline" to="/mesa-de-salomao">Voltar para a Mesa de Salomão</Link>
  </main>;
}
