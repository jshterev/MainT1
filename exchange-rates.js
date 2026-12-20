export const BNB_XML_URL = "https://www.bnb.bg/Statistics/StExternalSector/StExchangeRates/StERForeignCurrencies/index.htm?download=xml&search=&lang=BG";
const REQUIRED_CURRENCIES = ["USD", "GBP"];

function getXmlField(row, field) {
  const match = row.match(new RegExp(`<${field}>([^<]*)</${field}>`));
  return match ? match[1].trim() : null;
}

export function parseBnbExchangeRates(xml) {
  const rows = Array.from(xml.matchAll(/<ROW>([\s\S]*?)<\/ROW>/g), (match) => match[1]);
  const rates = { EUR: 1 };
  let date = null;

  rows.forEach((row) => {
    const code = getXmlField(row, "CODE");
    if (code === "USD") {
      date = getXmlField(row, "CURR_DATE");
    }
    if (REQUIRED_CURRENCIES.includes(code)) {
      rates[code] = getXmlField(row, "RATE");
    }
  });

  const validDate = typeof date === "string" && /^\d{2}\.\d{2}\.\d{4}$/.test(date);
  const validRates = REQUIRED_CURRENCIES.every((code) => {
    const rate = Number(rates[code]);
    return Number.isFinite(rate) && rate > 0;
  });
  if (!validDate || !validRates) {
    throw new Error("BNB exchange-rate XML did not contain a valid date and all required currencies.");
  }

  return { date, rates };
}

export async function getBnbExchangeRates(fetcher = fetch) {
  const response = await fetcher(BNB_XML_URL, {
    headers: { Accept: "application/xml" }
  });
  if (!response.ok) {
    throw new Error(`BNB returned HTTP ${response.status} for exchange rates.`);
  }
  return parseBnbExchangeRates(await response.text());
}
