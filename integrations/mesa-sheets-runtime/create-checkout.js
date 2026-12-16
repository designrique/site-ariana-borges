// api/_mesa-checkout.ts
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile, rename, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
var MESA_PRODUCT = "mesa-salomao-2026";
var MESA_PREFIX = `${MESA_PRODUCT}-`;
var HANDLE = "institutoarianaborges";
var PRICE = 69800;
var DESCRIPTION = "Mesa de Salom\xE3o - Jornada Completa de 21 Dias";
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
function customerInput(input) {
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const email = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  if (name.length < 2 || name.length > 120 || email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
    throw new MesaError(400, "Informe nome e e-mail v\xE1lidos.");
  }
  return { name, email };
}
async function mesaCreate(body, req) {
  if (process.env.MESA_CHECKOUT_ENABLED !== "1") throw new MesaError(503, "Checkout da Mesa ainda n\xE3o habilitado.");
  const origin = process.env.MESA_PUBLIC_ORIGIN;
  if (!["https://arianaborges.com", "https://mesa.arianaborges.com", "https://previa-mesa.arianaborges.com"].includes(origin || "")) {
    throw new MesaError(503, "Origem p\xFAblica da Mesa n\xE3o configurada.");
  }
  if (req.headers?.origin && ![origin, "https://arianaborges.com", "https://mesa.arianaborges.com"].includes(req.headers.origin)) throw new MesaError(403, "Origem n\xE3o permitida.");
  const customer = customerInput(body.customer);
  const bucketKey = Symbol.for("ariana.mesa.checkout.rate");
  const shared = globalThis;
  const now = Date.now();
  const recent = (shared[bucketKey] || []).filter((time) => now - time < 6e4);
  if (recent.length >= 20) throw new MesaError(429, "Muitas solicita\xE7\xF5es. Aguarde um minuto e tente novamente.");
  shared[bucketKey] = [...recent, now];
  const id = MESA_PREFIX + randomUUID();
  const dir = directory();
  await mkdir(dir, { recursive: true, mode: 448 });
  const order = { id, product: MESA_PRODUCT, amount: PRICE, customer, createdAt: (/* @__PURE__ */ new Date()).toISOString(), paid: false };
  await writeFile(orderPath(id), JSON.stringify(order), { flag: "wx", mode: 384 });
  const data = await provider("/links", {
    handle: HANDLE,
    order_nsu: id,
    items: [{ description: DESCRIPTION, price: PRICE, quantity: 1 }],
    redirect_url: origin + "/mesa-de-salomao/obrigado",
    webhook_url: origin + "/api/mesa-webhook",
    customer
  });
  let url;
  try {
    url = new URL(data.url || data.checkout_url);
  } catch {
    throw new MesaError(502, "Resposta de checkout inv\xE1lida.");
  }
  if (url.protocol !== "https:" || url.hostname !== "checkout.infinitepay.io" || url.username || url.password || url.port || !url.pathname.startsWith("/" + HANDLE + "/")) {
    throw new MesaError(502, "Destino de checkout inv\xE1lido.");
  }
  const slug = url.pathname.replace(/\/$/, "").split("/").pop();
  if (!slug || !/^[a-zA-Z0-9_-]{1,160}$/.test(slug)) throw new MesaError(502, "Identificador da fatura inv\xE1lido.");
  order.slug = slug;
  order.checkout_url = url.href;
  await save(order);
  return { checkout_url: order.checkout_url, order_nsu: id };
}
var sheetJobsKey = Symbol.for("ariana.mesa.sheet.jobs");
async function mesaResponse(res, task) {
  try {
    return res.status(200).json(await task());
  } catch (error) {
    return res.status(error instanceof MesaError ? error.status : 500).json({ error: error instanceof MesaError ? error.message : "Erro interno ao processar a Mesa." });
  }
}

// api/create-checkout.ts
var INFINITEPAY_API_URL = "https://api.infinitepay.io/invoices/public/checkout/links";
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
    if (body?.product === MESA_PRODUCT) return mesaResponse(res, () => mesaCreate(body, req));
    if (process.env.MESA_PREVIEW_ONLY === "1") return res.status(403).json({ error: "Apenas a integra\xE7\xE3o da Mesa est\xE1 dispon\xEDvel nesta pr\xE9via." });
    const { items, customer, redirectUrl, webhookUrl, order_nsu } = body;
    const payload = {
      handle: HANDLE2,
      order_nsu: order_nsu || Math.floor(Date.now() / 1e3).toString(),
      redirect_url: redirectUrl,
      webhook_url: webhookUrl,
      items: items || [],
      customer: customer || {}
    };
    const response = await fetch(INFINITEPAY_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!response.ok) {
      const errorText = await response.text();
      console.error("InfinitePay API error:", errorText);
      throw new Error(`Failed to create checkout link: ${response.statusText}`);
    }
    const data = await response.json();
    return res.status(200).json({ ...data, checkout_url: data.url || data.checkout_url });
  } catch (error) {
    console.error("Error in create-checkout:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}
export {
  handler as default
};
