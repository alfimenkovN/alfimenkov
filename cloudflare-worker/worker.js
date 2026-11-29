const json = (body, status = 200, origin = "*") => new Response(JSON.stringify(body), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "86400",
    "vary": "Origin"
  }
});

const clean = (value, max = 500) => String(value ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = clean(env.ALLOWED_ORIGIN, 300);

    if (!allowedOrigin || origin !== allowedOrigin) {
      return json({ ok: false, error: "Origin is not allowed." }, 403, allowedOrigin || "null");
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": allowedOrigin,
          "access-control-allow-methods": "POST, OPTIONS",
          "access-control-allow-headers": "content-type",
          "access-control-max-age": "86400",
          "vary": "Origin"
        }
      });
    }

    if (request.method !== "POST" || new URL(request.url).pathname !== "/lead") {
      return json({ ok: false, error: "Not found." }, 404, allowedOrigin);
    }

    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
      return json({ ok: false, error: "Lead delivery is not configured." }, 503, allowedOrigin);
    }

    let data;
    try {
      data = await request.json();
    } catch {
      return json({ ok: false, error: "Invalid request." }, 400, allowedOrigin);
    }

    // Honeypot: silently accept spam without forwarding it.
    if (clean(data.website, 200)) {
      return json({ ok: true, requestId: "filtered" }, 200, allowedOrigin);
    }

    const name = clean(data.name, 80);
    const contact = clean(data.contact, 160);
    const business = clean(data.business, 160);
    if (!name || !contact || !business) {
      return json({ ok: false, error: "Please complete the required fields." }, 400, allowedOrigin);
    }

    const requestId = `NA-${new Date().toISOString().slice(0,10).replaceAll("-","")}-${crypto.randomUUID().slice(0,6).toUpperCase()}`;
    const features = Array.isArray(data.features) ? data.features.map(x => clean(x, 80)).filter(Boolean).slice(0, 12) : [];
    const rows = [
      "НОВАЯ ЗАЯВКА · NIKITA ALFIMENKOV",
      `Номер: ${requestId}`,
      "",
      `Имя: ${name}`,
      `Контакт: ${contact}`,
      `Тип сайта: ${clean(data.type, 100)}`,
      `Бизнес: ${business}`,
      `Цель: ${clean(data.goal, 180)}`,
      `Стиль: ${clean(data.style, 120)}`,
      `Функции: ${features.join(", ") || "Не указаны"}`,
      `Бюджет: ${clean(data.budget, 80)}`,
      `Срок: ${clean(data.deadline, 80)}`,
      `Комментарий: ${clean(data.description, 1200) || "Нет"}`,
      `Калькулятор: ${clean(data.calculator, 300) || "Не использовался"}`,
      `Источник: ${clean(data.source, 300)}`
    ];
    const text = rows.join("\n").slice(0, 3900);

    const telegramResponse = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: env.TELEGRAM_CHAT_ID,
        text,
        disable_web_page_preview: true
      })
    });

    const telegramResult = await telegramResponse.json().catch(() => ({}));
    if (!telegramResponse.ok || !telegramResult.ok) {
      return json({ ok: false, error: "Notification delivery failed. Please try again later." }, 502, allowedOrigin);
    }

    return json({ ok: true, requestId }, 200, allowedOrigin);
  }
};
