// api/_mesa-checkout.ts
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile, rename, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
var MESA_PRODUCT = "mesa-salomao-2026";
var MESA_PREFIX = `${MESA_PRODUCT}-`;
var HANDLE = "institutoarianaborges";
var PRICE = 69800;
var API = "https://api.checkout.infinitepay.io";
var ORDER_RE = /^mesa-salomao-2026-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
var MesaError = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
};
function directory() {
  const dir = process.env.MESA_ORDERS_DIR;
  const publicDir = path.resolve(fileURLToPath(new URL("../../dist/", import.meta.url)));
  if (!dir || !path.isAbsolute(dir) || path.resolve(dir) === publicDir || path.resolve(dir).startsWith(publicDir + path.sep)) {
    throw new MesaError(503, "Persist\xEAncia da Mesa n\xE3o configurada.");
  }
  return dir;
}
function orderPath(id) {
  if (!ORDER_RE.test(id)) throw new MesaError(400, "Pedido da Mesa inv\xE1lido.");
  return path.join(directory(), id + ".json");
}
async function load(id) {
  try {
    return JSON.parse(await readFile(orderPath(id), "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") throw new MesaError(404, "Pedido n\xE3o encontrado.");
    throw error;
  }
}
async function save(order) {
  const file = orderPath(order.id);
  const temp = file + "." + randomUUID();
  await writeFile(temp, JSON.stringify(order), { mode: 384, flag: "wx" });
  await rename(temp, file);
}
async function provider(endpoint, payload) {
  try {
    const response = await fetch(API + endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15e3)
    });
    if (!response.ok) throw new Error("Upstream refused request");
    return await response.json();
  } catch {
    throw new MesaError(502, "N\xE3o foi poss\xEDvel consultar a InfinitePay. Tente novamente.");
  }
}
function mesaGroupUrl() {
  const raw = process.env.MESA_WHATSAPP_GROUP_URL;
  if (!raw || raw !== raw.trim()) return;
  try {
    const url = new URL(raw);
    if (url.protocol === "https:" && url.hostname === "chat.whatsapp.com" && !url.username && !url.password && !url.port && /^\/[A-Za-z0-9]{22}$/.test(url.pathname)) return raw;
  } catch {
  }
}
async function notify(order) {
  const key = process.env.BREVO_API_KEY;
  const groupUrl = mesaGroupUrl();
  if (!key || ["sent", "sending", "uncertain"].includes(order.notification)) return;
  order.notification = "sending";
  await save(order);
  try {
    const result = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-key": key },
      signal: AbortSignal.timeout(15e3),
      body: JSON.stringify({
        sender: { name: "Instituto Ariana Borges", email: "nao-responda@arianaborges.com" },
        to: [order.customer],
        subject: "Pagamento confirmado: Mesa de Salom\xE3o",
        textContent: "Seu pagamento da Mesa de Salom\xE3o, Jornada Completa de 21 Dias, foi confirmado. Per\xEDodo: 21/12/2026 a 10/01/2027. Para orienta\xE7\xF5es de acesso, fale com o Instituto Ariana Borges: https://wa.me/558199878407 . Pedido: " + order.id + (groupUrl ? "\n\nEntre no grupo de WhatsApp da Mesa de Salom\xE3o: " + groupUrl : "")
      })
    });
    if (!result.ok) {
      order.notification = "failed";
      throw new Error("Email provider refused");
    }
    order.notification = "sent";
  } catch {
    if (order.notification !== "failed") order.notification = "uncertain";
  }
  await save(order);
  if (order.notification === "failed") throw new MesaError(502, "Pagamento confirmado; notifica\xE7\xE3o pendente de reenvio.");
}
var sheetJobsKey = Symbol.for("ariana.mesa.sheet.jobs");
function sheetsConfigured() {
  return process.env.MESA_SHEETS_URL === "http://100.101.198.46:9148/mesa-paid" && (process.env.MESA_SHEETS_TOKEN || "").length >= 32;
}
function scheduleMesaSheet(id, delay = 0) {
  if (!sheetsConfigured() || !ORDER_RE.test(id)) return;
  const shared = globalThis;
  const jobs = shared[sheetJobsKey] ||= /* @__PURE__ */ new Map();
  if (jobs.has(id)) return;
  const timer = setTimeout(async () => {
    jobs.set(id, null);
    let locked = false, retry = false, order;
    let lock;
    try {
      lock = orderPath(id) + ".lock";
      await mkdir(lock);
      locked = true;
      order = await load(id);
      if (order.paid !== true || order.product !== MESA_PRODUCT || order.amount !== PRICE || order.sheetSync === "synced") return;
      order.sheetSync = "pending";
      await save(order);
      await rm(lock, { recursive: true, force: true });
      locked = false;
      const response = await fetch(process.env.MESA_SHEETS_URL, {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(5e3),
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.MESA_SHEETS_TOKEN },
        body: JSON.stringify({ id: order.id, product: order.product, paid: order.paid, amount: order.amount, customer: order.customer, createdAt: order.createdAt, transaction: order.transaction, slug: order.slug, notification: order.notification })
      });
      if (!response.ok) throw new Error("Sheet relay unavailable");
      const result = await response.json();
      if (result.synced !== true || result.order_id !== id) throw new Error("Sheet acknowledgment mismatch");
      await mkdir(lock);
      locked = true;
      order = await load(id);
      order.sheetSync = "synced";
      order.sheetSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
      await save(order);
    } catch (error) {
      retry = !(error instanceof MesaError && error.status === 404);
      if (order && locked) {
        order.sheetSync = "pending";
        try {
          await save(order);
        } catch {
        }
      }
      if (error.code !== "EEXIST") console.error("Mesa sheet sync pending", id, error.name);
    } finally {
      if (locked && lock) {
        try {
          await rm(lock, { recursive: true, force: true });
        } catch {
          console.error("Mesa sheet lock cleanup pending", id);
        }
      }
      jobs.delete(id);
      if (retry) scheduleMesaSheet(id, 3e4);
    }
  }, delay);
  timer.unref();
  jobs.set(id, timer);
}
async function mesaVerify(body) {
  const id = body.order_nsu;
  const slug = body.slug ?? body.invoice_slug;
  const transaction = body.transaction_nsu;
  if (typeof id !== "string" || typeof slug !== "string" || typeof transaction !== "string" || !/^[a-zA-Z0-9_-]{1,160}$/.test(transaction)) {
    throw new MesaError(400, "Dados de confirma\xE7\xE3o inv\xE1lidos.");
  }
  const order = await load(id);
  if (order.product !== MESA_PRODUCT || order.amount !== PRICE || order.slug !== slug || order.transaction && order.transaction !== transaction) {
    throw new MesaError(400, "Fatura n\xE3o corresponde ao pedido da Mesa.");
  }
  const lock = orderPath(id) + ".lock";
  try {
    await mkdir(lock);
  } catch (error) {
    if (error.code === "EEXIST") throw new MesaError(409, "Confirma\xE7\xE3o em andamento. Tente novamente.");
    throw error;
  }
  let queueSheet = false;
  try {
    const current = await load(id);
    if (current.transaction && current.transaction !== transaction) throw new MesaError(400, "Transa\xE7\xE3o n\xE3o corresponde ao pedido.");
    const checked = await provider("/payment_check", { handle: HANDLE, order_nsu: id, transaction_nsu: transaction, slug });
    if (checked.success !== true || checked.paid !== true) return { success: false, paid: false, product: MESA_PRODUCT };
    if (checked.amount !== PRICE) throw new MesaError(400, "Valor confirmado n\xE3o corresponde \xE0 jornada.");
    current.paid = true;
    current.transaction = transaction;
    await save(current);
    queueSheet = true;
    await notify(current);
    const groupUrl = mesaGroupUrl();
    return { success: true, paid: true, product: MESA_PRODUCT, amount: PRICE, notification: current.notification || "not_configured", ...groupUrl ? { group_url: groupUrl } : {} };
  } finally {
    await rm(lock, { recursive: true, force: true });
    if (queueSheet) scheduleMesaSheet(id);
  }
}
async function mesaResponse(res, task) {
  try {
    return res.status(200).json(await task());
  } catch (error) {
    return res.status(error instanceof MesaError ? error.status : 500).json({ error: error instanceof MesaError ? error.message : "Erro interno ao processar a Mesa." });
  }
}
async function mesaWebhook(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method Not Allowed" });
  return mesaResponse(res, async () => {
    let body;
    try {
      body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    } catch {
      throw new MesaError(400, "JSON inv\xE1lido.");
    }
    if (!body || typeof body !== "object") throw new MesaError(400, "Payload inv\xE1lido.");
    const checked = await mesaVerify(body);
    if (!checked.paid) throw new MesaError(503, "Pagamento ainda n\xE3o confirmado. Tente novamente.");
    return checked;
  });
}

// api/webhook-infinitepay.ts
import crypto from "crypto";

// api/_portals.ts
var PORTALS = [
  { id: "01-01", date: "2026-01-01", displayDate: "1 de Janeiro", displayTime: "20h", title: "Portal 1/1", subtitle: "In\xEDcio + manifesta\xE7\xE3o + abertura de ano", tagline: "O ano em que tudo recome\xE7a pede sua decis\xE3o." },
  { id: "02-02", date: "2026-02-02", displayDate: "2 de Fevereiro", displayTime: "20h", title: "Portal 2/2", subtitle: "Intui\xE7\xE3o + rela\xE7\xF5es + equil\xEDbrio emocional", tagline: "O primeiro n\xFAmero espiritual te chama de volta para casa." },
  { id: "03-03", date: "2026-03-03", displayDate: "3 de Mar\xE7o", displayTime: "20h", title: "Portal 3/3", subtitle: "Voz + criatividade + verdade que cura", tagline: "Diga em voz alta o que sua alma vem sussurrando." },
  { id: "04-04", date: "2026-04-04", displayDate: "4 de Abril", displayTime: "20h", title: "Portal 4/4", subtitle: "Estrutura + ancoragem + materializa\xE7\xE3o", tagline: "O c\xE9u desce e pede ch\xE3o para acontecer." },
  { id: "05-05", date: "2026-05-05", displayDate: "5 de Maio", displayTime: "20h", title: "Portal 5/5", subtitle: "Mudan\xE7a + liberdade + quebra de padr\xF5es", tagline: "A vida pede que voc\xEA saia do lugar onde j\xE1 n\xE3o cabe." },
  { id: "06-06", date: "2026-06-06", displayDate: "6 de Junho", displayTime: "20h", title: "Portal 6/6", subtitle: "Amor + harmonia + cura do feminino", tagline: "O amor verdadeiro come\xE7a pela maneira como voc\xEA se trata." },
  { id: "07-07", date: "2026-07-07", displayDate: "7 de Julho", displayTime: "20h", title: "Portal 7/7", subtitle: "Sabedoria + introspec\xE7\xE3o + canal espiritual", tagline: "O sil\xEAncio \xE9 onde sua alma fala mais alto." },
  { id: "08-08", date: "2026-08-08", displayDate: "8 de Agosto", displayTime: "20h", title: "Portal 8/8", subtitle: "Prosperidade + poder pessoal + Portal do Le\xE3o", tagline: "A abund\xE2ncia encontra quem se reconhece como soberano." },
  { id: "09-09", date: "2026-09-09", displayDate: "9 de Setembro", displayTime: "20h", title: "Portal 9/9", subtitle: "Encerramento + perd\xE3o + liberta\xE7\xE3o k\xE1rmica", tagline: "Para o novo nascer, o velho precisa ser sepultado com honra." },
  { id: "10-10", date: "2026-10-10", displayDate: "10 de Outubro", displayTime: "20h", title: "Portal 10/10", subtitle: "Virada + destino + Roda da Fortuna", tagline: "O destino se move quando voc\xEA toma a sua posi\xE7\xE3o." },
  { id: "11-11", date: "2026-11-11", displayDate: "11 de Novembro", displayTime: "20h", title: "Portal 11/11", subtitle: "Despertar + ilumina\xE7\xE3o + prop\xF3sito de alma", tagline: "O c\xE9u te chama pelo nome que s\xF3 sua alma conhece." },
  { id: "12-12", date: "2026-12-12", displayDate: "12 de Dezembro", displayTime: "20h", title: "Portal 12/12", subtitle: "Integra\xE7\xE3o + s\xEDntese + \xFAltimo portal do ano", tagline: "O \xFAltimo portal do ano colhe tudo o que voc\xEA plantou." }
];
var getCurrentPortal = (now = /* @__PURE__ */ new Date()) => {
  const todayStr = now.toISOString().slice(0, 10);
  const upcoming = PORTALS.filter((p) => p.date >= todayStr);
  if (upcoming.length > 0) return upcoming[0];
  return { ...PORTALS[0], date: `${now.getFullYear() + 1}-01-01` };
};

// api/webhook-infinitepay.ts
var PIXEL_ID = process.env.META_PIXEL_ID || "1414964383316703";
var META_ACCESS_TOKEN = process.env.META_ACCESS_TOKEN;
var BREVO_API_KEY = process.env.BREVO_API_KEY;
var WHATSAPP_GROUP_LINK = "https://chat.whatsapp.com/EAEoS3N7tCWKMO81NY9Uv8";
var PORTAL_5_5_WHATSAPP_LINK = "https://chat.whatsapp.com/Ger8AXq6rUyGxic3ijbXlf";
var PORTAL_5_5_AMOUNT_CENTS = 19800;
var MESA_AVULSA_AMOUNT_CENTS = 13e3;
var DNA_BASICO_THRESHOLD_CENTS = 1e5;
var DNA_BASICO_COUPON_AMOUNTS_CENTS = /* @__PURE__ */ new Set([
  99800,
  // cupom ALBANY — R$998
  9800
  // cupom RECONEXAO — R$98
]);
var buildPortalEmailHtml = (firstName, portal) => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${portal.title} \u2014 Pagamento Confirmado</title>
</head>
<body style="margin:0;padding:0;background-color:#0a0420;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0420;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#1a0d33;border-radius:16px;overflow:hidden;max-width:600px;width:100%;border:1px solid rgba(212,175,55,0.3);">
        <tr>
          <td style="background:linear-gradient(135deg,#1a0d33,#0a0420);padding:40px 40px 32px;text-align:center;border-bottom:1px solid rgba(212,175,55,0.2);">
            <p style="color:#D4AF37;font-size:12px;letter-spacing:4px;text-transform:uppercase;margin:0 0 14px;font-family:Arial,sans-serif;">${portal.displayDate} \xB7 ${portal.displayTime} \xB7 Online</p>
            <h1 style="color:#ffffff;font-size:30px;margin:0 0 6px;font-weight:normal;font-family:Georgia,serif;">${portal.title}</h1>
            <p style="color:#D4AF37;font-size:15px;margin:0;font-style:italic;font-family:Georgia,serif;">Pagamento confirmado \u2728</p>
          </td>
        </tr>
        <tr>
          <td style="padding:40px;">
            <p style="color:#f5e8c8;font-size:18px;line-height:1.7;margin:0 0 20px;font-family:Georgia,serif;">Ol\xE1, <strong>${firstName}</strong>!</p>
            <p style="color:#cfc4a8;font-size:16px;line-height:1.7;margin:0 0 20px;font-family:Arial,sans-serif;">
              Sua entrada na <strong>Mesa de Salom\xE3o Coletiva + Ativa\xE7\xE3o da Kundalini</strong> est\xE1 garantida.
            </p>
            <p style="color:#cfc4a8;font-size:16px;line-height:1.7;margin:0 0 32px;font-family:Arial,sans-serif;">
              Acesse o grupo exclusivo no bot\xE3o abaixo \u2014 todos os detalhes do encontro chegar\xE3o l\xE1:
            </p>
            <table cellpadding="0" cellspacing="0" style="margin:0 auto 32px;">
              <tr>
                <td style="background:#25D366;border-radius:999px;padding:16px 36px;text-align:center;">
                  <a href="${PORTAL_5_5_WHATSAPP_LINK}" style="color:#ffffff;font-size:16px;font-weight:bold;text-decoration:none;display:block;font-family:Arial,sans-serif;">
                    Entrar no grupo do WhatsApp
                  </a>
                </td>
              </tr>
            </table>
            <p style="color:#8a7d5e;font-size:13px;line-height:1.6;margin:0 0 8px;font-family:Arial,sans-serif;">
              Caso o bot\xE3o n\xE3o funcione, copie e cole o link abaixo no seu navegador:
            </p>
            <p style="color:#D4AF37;font-size:13px;word-break:break-all;margin:0 0 32px;font-family:Arial,sans-serif;">
              ${PORTAL_5_5_WHATSAPP_LINK}
            </p>
            <hr style="border:none;border-top:1px solid rgba(212,175,55,0.15);margin:0 0 24px;">
            <p style="color:#cfc4a8;font-size:14px;line-height:1.7;margin:0 0 6px;font-family:Arial,sans-serif;"><strong style="color:#D4AF37;">Pr\xF3ximos passos:</strong></p>
            <ol style="color:#cfc4a8;font-size:14px;line-height:1.8;margin:0 0 24px;padding-left:20px;font-family:Arial,sans-serif;">
              <li>Entre no grupo agora pelo bot\xE3o acima</li>
              <li>Marque na agenda: <strong>${portal.displayDate} \xE0s ${portal.displayTime}</strong></li>
              <li>O link de transmiss\xE3o ser\xE1 enviado no grupo no dia</li>
            </ol>
            <p style="color:#cfc4a8;font-size:14px;line-height:1.7;margin:0 0 4px;font-family:Georgia,serif;font-style:italic;">Com presen\xE7a,</p>
            <p style="color:#ffffff;font-size:15px;font-weight:bold;margin:0;font-family:Georgia,serif;">Ariana Borges</p>
            <p style="color:#8a7d5e;font-size:12px;margin:4px 0 0;font-family:Arial,sans-serif;">Instituto Ariana Borges</p>
          </td>
        </tr>
        <tr>
          <td style="background:#0a0420;padding:20px 40px;text-align:center;border-top:1px solid rgba(212,175,55,0.1);">
            <p style="color:#5a5440;font-size:11px;margin:0;font-family:Arial,sans-serif;">
              Este e-mail foi enviado automaticamente ap\xF3s a confirma\xE7\xE3o do seu pagamento.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
var hashData = (data) => crypto.createHash("sha256").update(data.trim().toLowerCase()).digest("hex");
var getFirstString = (...values) => {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value;
    }
  }
  return void 0;
};
var buildEmailHtml = (firstName) => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Pagamento Confirmado</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f0eb;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f0eb;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;max-width:600px;width:100%;">
          <tr>
            <td style="background:#1a1a2e;padding:40px 40px 32px;text-align:center;">
              <p style="color:#c9a227;font-size:13px;letter-spacing:3px;text-transform:uppercase;margin:0 0 12px;font-family:Arial,sans-serif;">Instituto Ariana Borges</p>
              <h1 style="color:#ffffff;font-size:26px;margin:0;font-weight:normal;">Pagamento confirmado \u2728</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px;">
              <p style="color:#333333;font-size:17px;line-height:1.7;margin:0 0 20px;font-family:Georgia,serif;">Ol\xE1, <strong>${firstName}</strong>!</p>
              <p style="color:#555555;font-size:16px;line-height:1.7;margin:0 0 20px;font-family:Arial,sans-serif;">
                Seu pagamento para o <strong>Clube do Livro \u2014 A Psicologia da Mulher&#8209;Maravilha</strong> foi confirmado com sucesso.
              </p>
              <p style="color:#555555;font-size:16px;line-height:1.7;margin:0 0 32px;font-family:Arial,sans-serif;">
                Clique no bot\xE3o abaixo para entrar no grupo do WhatsApp e garantir o seu lugar:
              </p>
              <table cellpadding="0" cellspacing="0" style="margin:0 auto 32px;">
                <tr>
                  <td style="background:#c9a227;border-radius:10px;padding:16px 32px;text-align:center;">
                    <a href="${WHATSAPP_GROUP_LINK}" style="color:#1a1a2e;font-size:16px;font-weight:bold;text-decoration:none;display:block;font-family:Arial,sans-serif;">
                      \u{1F449} Entrar no grupo do WhatsApp
                    </a>
                  </td>
                </tr>
              </table>
              <p style="color:#999999;font-size:13px;line-height:1.6;margin:0 0 8px;font-family:Arial,sans-serif;">
                Caso o bot\xE3o n\xE3o funcione, copie e cole o link abaixo no seu navegador:
              </p>
              <p style="color:#c9a227;font-size:13px;word-break:break-all;margin:0 0 32px;font-family:Arial,sans-serif;">
                ${WHATSAPP_GROUP_LINK}
              </p>
              <hr style="border:none;border-top:1px solid #eeeeee;margin:0 0 32px;">
              <p style="color:#555555;font-size:15px;line-height:1.7;margin:0 0 4px;font-family:Georgia,serif;">Com amor e gratid\xE3o,</p>
              <p style="color:#333333;font-size:16px;font-weight:bold;margin:0;font-family:Georgia,serif;">Ariana Borges</p>
              <p style="color:#999999;font-size:13px;margin:4px 0 0;font-family:Arial,sans-serif;">Instituto Ariana Borges</p>
            </td>
          </tr>
          <tr>
            <td style="background:#f5f0eb;padding:24px 40px;text-align:center;">
              <p style="color:#bbbbbb;font-size:12px;margin:0;font-family:Arial,sans-serif;">
                Este email foi enviado automaticamente ap\xF3s a confirma\xE7\xE3o do seu pagamento.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  try {
    const data = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    if (typeof data?.order_nsu === "string" && data.order_nsu.startsWith(MESA_PREFIX)) return mesaWebhook({ ...req, body: data }, res);
    console.log("Received webhook from InfinitePay:", JSON.stringify(data, null, 2));
    const isTestPayload = data._test === true || typeof data.order_nsu === "string" && data.order_nsu.toUpperCase().startsWith("TEST") || typeof data.transaction_nsu === "string" && data.transaction_nsu.toUpperCase().startsWith("TEST");
    if (isTestPayload) {
      console.warn("[webhook-infinitepay] TEST payload detected \u2014 skipping CAPI Purchase + email");
      return res.status(200).json({ success: true, test_mode: true, skipped: "CAPI + email" });
    }
    if (data.status === "approved" || data.paid === true) {
      console.log("Payment confirmed. Processing...");
      const email = data.customer?.email || "";
      const phone = data.customer?.phone_number || "";
      const name = data.customer?.name || "cliente";
      const amountCents = typeof data.amount === "number" ? data.amount : 0;
      const isPortal5_5 = amountCents === PORTAL_5_5_AMOUNT_CENTS || amountCents === MESA_AVULSA_AMOUNT_CENTS;
      const isDnaBasico = !isPortal5_5 && (amountCents >= DNA_BASICO_THRESHOLD_CENTS || DNA_BASICO_COUPON_AMOUNTS_CENTS.has(amountCents));
      const currentPortal = getCurrentPortal();
      const value = amountCents ? amountCents / 100 : isPortal5_5 ? 198 : isDnaBasico ? 1298 : 298;
      const orderNsu = getFirstString(data.order_nsu, data.orderNsu, data.invoice?.order_nsu, data.invoice?.orderNsu);
      const transactionNsu = getFirstString(
        data.transaction_nsu,
        data.transactionNsu,
        data.transaction?.nsu,
        data.payment?.transaction_nsu
      );
      const eventPrefix = isPortal5_5 ? "portal-5-5-purchase" : isDnaBasico ? "dna-basico-purchase" : "clube-purchase";
      const eventId = orderNsu && transactionNsu ? `${eventPrefix}-${orderNsu}-${transactionNsu}` : orderNsu ? `${eventPrefix}-${orderNsu}` : transactionNsu ? `${eventPrefix}-${transactionNsu}` : void 0;
      if (META_ACCESS_TOKEN) {
        const eventTime = Math.floor(Date.now() / 1e3);
        const capiPayload = {
          data: [{
            event_name: "Purchase",
            event_time: eventTime,
            action_source: "website",
            ...eventId ? { event_id: eventId } : {},
            event_source_url: isPortal5_5 ? "https://arianaborges.com/portal/obrigado" : isDnaBasico ? "https://arianaborges.com/dna-basico/obrigado" : "https://arianaborges.com/clube-do-livro/obrigado",
            user_data: {
              em: email ? [hashData(email)] : [],
              ph: phone ? [hashData(phone)] : []
            },
            attribution_data: { attribution_share: "1.0" },
            custom_data: {
              currency: "BRL",
              value: value.toString(),
              content_name: isPortal5_5 ? `${currentPortal.title} \u2014 Mesa de Salom\xE3o + Kundalini AO VIVO` : isDnaBasico ? "DNA Basico - ThetaHealing" : "Clube do Livro - A Psicologia da Mulher-Maravilha",
              content_category: isPortal5_5 ? "energy_portal" : isDnaBasico ? "thetahealing_basico" : "book_club",
              source: "webhook_infinitepay"
            },
            original_event_data: { event_name: "Purchase", event_time: eventTime }
          }]
        };
        const metaResponse = await fetch(
          `https://graph.facebook.com/v17.0/${PIXEL_ID}/events?access_token=${META_ACCESS_TOKEN}`,
          { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(capiPayload) }
        );
        console.log("Meta CAPI Response:", JSON.stringify(await metaResponse.json()));
      } else {
        console.warn("META_ACCESS_TOKEN not set. Skipping Meta CAPI.");
      }
      if (BREVO_API_KEY && email) {
        const firstName = name.split(" ")[0];
        const emailPayload = {
          sender: { name: "Instituto Ariana Borges", email: "contato@arianaborges.com" },
          to: [{ email, name }],
          subject: isPortal5_5 ? `Pagamento confirmado \u2014 ${currentPortal.title} \u2728` : "Pagamento confirmado \u2014 Clube do Livro Mulher Maravilha \u2728",
          htmlContent: isPortal5_5 ? buildPortalEmailHtml(firstName, currentPortal) : buildEmailHtml(firstName)
        };
        const brevoResponse = await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: { "Content-Type": "application/json", "api-key": BREVO_API_KEY },
          body: JSON.stringify(emailPayload)
        });
        console.log("Brevo Response:", JSON.stringify(await brevoResponse.json()));
      } else {
        console.warn("BREVO_API_KEY not set or customer email missing. Skipping email.");
      }
    }
    return res.status(200).json({ success: true, message: "Webhook processed" });
  } catch (error) {
    console.error("Error in webhook-infinitepay:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}
export {
  handler as default
};
