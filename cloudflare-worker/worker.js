const clean = (value, max = 500) => String(value ?? "")
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
  .trim()
  .slice(0, max);

function corsHeaders(origin, env) {
  const allowed = String(env.ALLOWED_ORIGIN || "")
    .split(",")
    .map(value => value.trim())
    .filter(Boolean);

  const originAllowed = !origin || allowed.includes("*") || allowed.includes(origin);
  const headers = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };

  if (origin && allowed.includes("*")) {
    headers["Access-Control-Allow-Origin"] = "*";
  } else if (origin && allowed.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return { allowed: originAllowed, headers };
}

function json(data, status, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...headers
    }
  });
}

function field(data, keys, max = 500) {
  for (const key of keys) {
    const value = data?.[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return clean(value, max);
    }
  }
  return "";
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = corsHeaders(origin, env);

    if (!cors.allowed) {
      return json({ ok: false, error: "Origin is not allowed." }, 403);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors.headers });
    }

    const url = new URL(request.url);

    // Public health check. No secrets or personal data are returned.
    if (request.method === "GET" && url.pathname === "/") {
      return json({ ok: true, service: "Nikita Leads", status: "online" }, 200, cors.headers);
    }

    if (request.method !== "POST" || url.pathname !== "/lead") {
      return json({ ok: false, error: "Not found." }, 404, cors.headers);
    }

    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
      return json({ ok: false, error: "Lead delivery is not configured." }, 503, cors.headers);
    }

    const contentType = request.headers.get("Content-Type") || "";
    if (!contentType.toLowerCase().includes("application/json")) {
      return json({ ok: false, error: "JSON required." }, 415, cors.headers);
    }

    let raw;
    try {
      raw = await request.text();
    } catch {
      return json({ ok: false, error: "Could not read request." }, 400, cors.headers);
    }

    if (raw.length > 20000) {
      return json({ ok: false, error: "Request is too large." }, 413, cors.headers);
    }

    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return json({ ok: false, error: "Invalid JSON." }, 400, cors.headers);
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json({ ok: false, error: "Invalid request." }, 400, cors.headers);
    }

    const data = body.data || body.payload || body.lead || body.formData || body;

    // Honeypot: silently discard automated spam.
    if (field(data, ["website"], 200)) {
      return json({ ok: true, requestId: "filtered" }, 200, cors.headers);
    }

    const name = field(data, ["name", "clientName", "fullName"], 80);
    const contact = field(data, ["contact", "telegram", "email", "contactValue"], 160);
    const phone = field(data, ["phone", "telephone", "tel"], 40);
    const business = field(data, ["business", "industry", "niche", "sphere"], 160);

    if (!name || !contact || !business) {
      return json({
        ok: false,
        error: "Please complete the required fields: name, contact and business."
      }, 400, cors.headers);
    }

    const type = field(data, ["type", "siteType", "projectType", "websiteType"], 100);
    const goal = field(data, ["goal", "purpose"], 180);
    const style = field(data, ["style", "designStyle"], 120);
    const budget = field(data, ["budget", "budgetRange"], 80);
    const deadline = field(data, ["deadline", "timeframe", "term"], 80);
    const description = field(data, ["description", "comment", "message", "details", "wishes"], 1200);
    const calculator = field(data, ["calculator", "estimate", "calculation"], 300);
    const source = field(data, ["source", "page", "url"], 300);
    const features = Array.isArray(data.features)
      ? data.features.map(value => clean(value, 80)).filter(Boolean).slice(0, 12)
      : [field(data, ["features"], 500)].filter(Boolean);

    const requestId = `NA-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    const rows = [
      "🚀 НОВАЯ ЗАЯВКА · NIKITA ALFIMENKOV",
      `Номер: ${requestId}`,
      "",
      `Имя: ${name}`,
      `Контакт: ${contact}`,
      `Телефон: ${phone || "Не указан"}`,
      "",
      `Тип сайта: ${type || "Не указан"}`,
      `Бизнес: ${business}`,
      `Цель: ${goal || "Не указана"}`,
      `Стиль: ${style || "Не указан"}`,
      `Функции: ${features.join(", ") || "Не указаны"}`,
      `Бюджет: ${budget || "Не указан"}`,
      `Срок: ${deadline || "Не указан"}`,
      `Комментарий: ${description || "Нет"}`,
      `Калькулятор: ${calculator || "Не использовался"}`,
      `Источник: ${source || "Не указан"}`
    ];

    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text: rows.join("\n").slice(0, 3900),
          disable_web_page_preview: true
        })
      }
    );

    const telegramResult = await telegramResponse.json().catch(() => ({}));
    if (!telegramResponse.ok || !telegramResult.ok) {
      return json({ ok: false, error: "Notification delivery failed. Please try again later." }, 502, cors.headers);
    }

    return json({ ok: true, requestId }, 200, cors.headers);
  }
};
