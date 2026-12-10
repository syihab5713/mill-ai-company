export default {
  async fetch(request, env) {
    const allowed = "https://syihab5713.github.io";
    const okModels = ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-2.5-flash"];
    const cors = {
      "Access-Control-Allow-Origin": allowed,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }
    if (request.method !== "POST" || request.headers.get("Origin") !== allowed) {
      return new Response("Forbidden", { status: 403, headers: cors });
    }

    const model = new URL(request.url).searchParams.get("model") || okModels[0];
    if (!okModels.includes(model)) {
      return new Response("Model tidak diizinkan", { status: 400, headers: cors });
    }

    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": env.GEMINI_KEY,
        },
        body: await request.text(),
      }
    );

    return new Response(await r.text(), {
      status: r.status,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  },
};
