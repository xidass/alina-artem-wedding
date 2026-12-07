const previousDrinkLabels = new Map([
  ["sparkling", "Игристое"],
  ["white-wine", "Белое вино"],
  ["red-wine", "Красное вино"],
  ["spirits", "Крепкие напитки"],
  ["non-alcoholic", "Безалкогольное"],
]);
const guestOrigins = new Set(["https://xidass.github.io"]);

function answer(request, status, message) {
  const ok = status === 200;
  const headers = { "Cache-Control": "no-store" };
  if (request.headers.get("Accept")?.includes("application/json")) {
    return Response.json({ ok, message }, { status, headers });
  }
  headers["Content-Type"] = "text/html; charset=utf-8";
  return new Response(
    '<!doctype html><html lang="ru"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>Анкета гостя</title><p>' + message + '</p><a href="/#rsvp">К приглашению</a>',
    { status, headers },
  );
}

async function saveResponse(request, env) {
  const origin = request.headers.get("Origin");
  if (!guestOrigins.has(origin) && (request.headers.get("Sec-Fetch-Site") === "cross-site" ||
      (origin && origin !== new URL(request.url).origin))) {
    return answer(request, 403, "Откройте анкету на странице приглашения.");
  }
  if (!request.headers.get("Content-Type")?.startsWith("application/x-www-form-urlencoded")) {
    return answer(request, 415, "Откройте анкету на странице приглашения.");
  }
  const body = await request.text();
  if (body.length > 8192) return answer(request, 413, "Ответ слишком длинный.");

  const fields = new URLSearchParams(body);
  const firstName = fields.get("firstName")?.trim();
  const lastName = fields.get("lastName")?.trim();
  const previousDrinks = [...new Set(fields.getAll("drinks"))];
  const drinks = fields.has("drinkText")
    ? fields.get("drinkText").trim()
    : previousDrinks.map((drink) => previousDrinkLabels.get(drink)).filter(Boolean).join(", ");
  const allergy = fields.get("allergy");
  const allergyDetails = allergy === "yes" ? fields.get("allergyDetails")?.trim() || null : null;
  if (!firstName || !lastName || firstName.length > 80 || lastName.length > 80 ||
      !drinks || drinks.length > 200 ||
      (allergy !== "yes" && allergy !== "no")) {
    return answer(request, 400, "Укажите имя, фамилию, напитки и ответ об аллергии.");
  }
  if (allergy === "yes" && fields.has("drinkText") && (!allergyDetails || allergyDetails.length > 300)) {
    return answer(request, 400, "Уточните, на что у вас аллергия (до 300 символов).");
  }

  const submittedId = fields.get("submissionId");
  const submissionId = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(submittedId ?? "")
    ? submittedId
    : crypto.randomUUID();
  try {
    await env.DB.prepare(
      "INSERT INTO guest_responses (submission_id, first_name, last_name, drinks, allergy, allergy_details) " +
      "VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(submission_id) DO NOTHING",
    ).bind(submissionId, firstName, lastName, drinks,
      allergy === "yes" ? "Да" : "Нет", allergyDetails).run();
  } catch {
    return answer(request, 503, "Не удалось сохранить ответ. Попробуйте ещё раз.");
  }
  return answer(request, 200, "Спасибо! Ваш ответ сохранён.");
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/rsvp") {
      const origin = request.headers.get("Origin");
      if (request.method === "OPTIONS" && guestOrigins.has(origin)) {
        return new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Methods": "POST",
            "Access-Control-Allow-Headers": "Content-Type",
            "Vary": "Origin",
          },
        });
      }
      if (request.method === "POST") {
        const response = await saveResponse(request, env);
        if (guestOrigins.has(origin)) {
          response.headers.set("Access-Control-Allow-Origin", origin);
          response.headers.set("Vary", "Origin");
        }
        return response;
      }
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(null, { status: 405 });
    }
    const assetPath = pathname === "/index.html" ? "/" : pathname;
    if (!Object.hasOwn(assets, assetPath)) return new Response(null, { status: 404 });
    const asset = assets[assetPath];
    const bytes = Uint8Array.from(atob(asset.body), (char) => char.charCodeAt(0));
    const headers = new Headers({
      "Content-Type": asset.type,
      "Content-Length": String(bytes.length),
      "Cache-Control": "private, no-cache",
    });
    if (asset.type === "audio/mpeg") {
      headers.set("Accept-Ranges", "bytes");
      const range = request.headers.get("Range");
      if (range && request.method === "GET") {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (!match || (!match[1] && !match[2])) {
          return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + bytes.length } });
        }
        const start = match[1] ? Number(match[1]) : Math.max(0, bytes.length - Number(match[2]));
        const end = match[1] && match[2] ? Math.min(Number(match[2]), bytes.length - 1) : bytes.length - 1;
        if (start > end || start >= bytes.length) {
          return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + bytes.length } });
        }
        headers.set("Content-Range", "bytes " + start + "-" + end + "/" + bytes.length);
        headers.set("Content-Length", String(end - start + 1));
        return new Response(bytes.slice(start, end + 1), { status: 206, headers });
      }
    }
    const body = request.method === "HEAD" ? null : bytes;
    return new Response(body, {
      headers,
    });
  },
};
