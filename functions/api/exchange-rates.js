import { getBnbExchangeRates } from "../../exchange-rates.js";

function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600"
    }
  });
}

export async function onRequestGet() {
  try {
    return jsonResponse(await getBnbExchangeRates(), 200);
  } catch (error) {
    console.error("Unable to fetch or parse BNB exchange rates.", error);
    return jsonResponse({ error: "BNB exchange rates are temporarily unavailable." }, 502);
  }
}
