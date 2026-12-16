import React, { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export default function CheckoutButton({ children, className }: { children: React.ReactNode; className: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const titleId = useId();
  const nameId = useId();
  const emailId = useId();
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/create-checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({ product: 'mesa-salomao-2026', customer: { name: form.get('name'), email: form.get('email') } }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não foi possível iniciar o pagamento.');
      const url = new URL(data.checkout_url);
      if (url.protocol !== 'https:' || url.hostname !== 'checkout.infinitepay.io' || url.username || url.password || url.port || !url.pathname.startsWith('/institutoarianaborges/')) {
        throw new Error('Destino de pagamento inválido.');
      }
      window.location.assign(url.href);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Falha ao iniciar o pagamento. Tente novamente.');
      busyRef.current = false;
      setBusy(false);
    }
  };
  return <>
    <button type="button" className={className} onClick={() => { setError(''); dialog.current?.showModal(); }}>{children}</button>
    {createPortal(<dialog ref={dialog} aria-labelledby={titleId} className="fixed inset-0 m-auto max-h-[calc(100dvh_-_2rem)] overflow-y-auto w-[calc(100%_-_2rem)] max-w-lg rounded-2xl bg-white p-6 text-brand-dark shadow-xl backdrop:bg-black/50" onCancel={event => { if (busy) event.preventDefault(); }}>
      <h2 id={titleId} className="font-serif text-3xl mb-4">Inscrição na Mesa de Salomão</h2>
      <p className="mb-5">Jornada Completa de 21 Dias: <strong>R$698,00</strong>. O pagamento será feito no ambiente da InfinitePay.</p>
      <form onSubmit={submit} className="space-y-4">
        <div><label htmlFor={nameId} className="block font-semibold">Nome completo</label><input id={nameId} name="name" autoComplete="name" required minLength={2} maxLength={120} className="w-full rounded-lg border border-gray-400 p-3" /></div>
        <div><label htmlFor={emailId} className="block font-semibold">E-mail</label><input id={emailId} name="email" type="email" autoComplete="email" required maxLength={254} className="w-full rounded-lg border border-gray-400 p-3" /></div>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button type="submit" disabled={busy} className="w-full rounded-xl bg-brand-dark p-4 font-bold text-white disabled:opacity-60">{busy ? 'Preparando pagamento...' : 'Continuar para InfinitePay'}</button>
        <button type="button" disabled={busy} onClick={() => dialog.current?.close()} className="w-full p-3 underline">Fechar inscrição</button>
      </form>
    </dialog>, document.body)}
  </>;
}
