import { MESA_PRODUCT, MESA_PREFIX, mesaVerify, mesaResponse } from './_mesa-checkout';
export { resumeMesaSheets } from './_mesa-checkout';
const INFINITEPAY_VERIFY_URL = 'https://api.infinitepay.io/invoices/public/checkout/payment_check';
const HANDLE = 'institutoarianaborges';

export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
        let body;
        try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; }
        catch { return res.status(400).json({ error: 'JSON inválido.' }); }
        if (!body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ error: 'Payload inválido.' });
        if (body?.product === MESA_PRODUCT || (typeof body?.order_nsu === 'string' && body.order_nsu.startsWith(MESA_PREFIX))) return mesaResponse(res, () => mesaVerify(body));
        if (process.env.MESA_PREVIEW_ONLY === '1') return res.status(403).json({ error: 'Apenas a integração da Mesa está disponível nesta prévia.' });
        const { order_nsu, transaction_nsu, slug } = body;

        if (!order_nsu || !transaction_nsu || !slug) {
            return res.status(400).json({ error: 'Missing required parameters' });
        }

        const response = await fetch(INFINITEPAY_VERIFY_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ handle: HANDLE, order_nsu, transaction_nsu, slug }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('InfinitePay verification error:', errorText);
            throw new Error(`Failed to verify payment: ${response.statusText}`);
        }

        return res.status(200).json(await response.json());
    } catch (error) {
        console.error('Error in verify-payment:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
}
