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
async function resumeMesaSheets() {
  if (!sheetsConfigured()) return;
  let files;
  try {
    files = await (await import("node:fs/promises")).readdir(directory());
  } catch (error) {
    if (error.code === "ENOENT") return;
    throw error;
  }
  for (const file of files) {
    const id = file.replace(/\.json$/, "");
    if (!file.endsWith(".json") || !ORDER_RE.test(id)) continue;
    try {
      const order = await load(id);
      if (order.paid === true && order.product === MESA_PRODUCT && order.amount === PRICE && order.sheetSync !== "synced") scheduleMesaSheet(id);
    } catch {
      console.error("Mesa sheet recovery skipped an unreadable order", id);
    }
  }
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

// api/verify-payment.ts
var INFINITEPAY_VERIFY_URL = "https://api.infinitepay.io/invoices/public/checkout/payment_check";
var HANDLE2 = "institutoarianaborges";
async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }
  try {
    let body;
    try {
      body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    } catch {
      return res.status(400).json({ error: "JSON inv\xE1lido." });
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) return res.status(400).json({ error: "Payload inv\xE1lido." });
    if (body?.product === MESA_PRODUCT || typeof body?.order_nsu === "string" && body.order_nsu.startsWith(MESA_PREFIX)) return mesaResponse(res, () => mesaVerify(body));
    if (process.env.MESA_PREVIEW_ONLY === "1") return res.status(403).json({ error: "Apenas a integra\xE7\xE3o da Mesa est\xE1 dispon\xEDvel nesta pr\xE9via." });
    const { order_nsu, transaction_nsu, slug } = body;
    if (!order_nsu || !transaction_nsu || !slug) {
      return res.status(400).json({ error: "Missing required parameters" });
    }
    const response = await fetch(INFINITEPAY_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ handle: HANDLE2, order_nsu, transaction_nsu, slug })
    });
    if (!response.ok) {
      const errorText = await response.text();
      console.error("InfinitePay verification error:", errorText);
      throw new Error(`Failed to verify payment: ${response.statusText}`);
    }
    return res.status(200).json(await response.json());
  } catch (error) {
    console.error("Error in verify-payment:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}
export {
  handler as default,
  resumeMesaSheets
};
