const translations = {
  en: {
    language: "Language",
    currency: "Currency",
    campaignStart: "Campaign Start",
    campaignEnd: "Campaign End",
    totalRevenue: "Total Revenue",
    averageOrder: "Avg. Order Value",
    months: "Months",
    prospects: "Prospects",
    leads: "Leads",
    customers: "Customers",
    leadResponseRate: "Lead Response Rate",
    prospectResponseRate: "Prospect Response Rate",
    branchVersions: "Branch versions",
    month: "Month",
    people: "people",
    chartLabel: "Monthly campaign forecast: prospects, leads and customers",
    invalidDates: "Campaign end must be on or after the start date.",
    invalidOrder: "Average order value must be greater than zero."
  },
  bg: {
    language: "Език",
    currency: "Валута",
    campaignStart: "Начало на кампанията",
    campaignEnd: "Край на кампанията",
    totalRevenue: "Общи приходи",
    averageOrder: "Средна стойност на поръчката",
    months: "Месеци",
    prospects: "Потенциални клиенти",
    leads: "Лийдове",
    customers: "Клиенти",
    leadResponseRate: "Процент на отговор от лийдове",
    prospectResponseRate: "Процент на отговор от контакти",
    branchVersions: "Версии на клоновете",
    month: "Месец",
    people: "души",
    chartLabel: "Месечна прогноза за потенциални клиенти, лийдове и клиенти",
    invalidDates: "Краят на кампанията трябва да е след или на началната дата.",
    invalidOrder: "Средната стойност на поръчката трябва да е по-голяма от нула."
  }
};

const byId = (id) => document.getElementById(id);
const languageInput = byId("language");
const currencyInput = byId("currency");
const startDateInput = byId("startDate");
const endDateInput = byId("endDate");
const revenueInput = byId("revenue");
const averageOrderInput = byId("averageOrder");
const leadSlider = byId("leadSlider");
const prospectSlider = byId("prospectSlider");
const plotRows = byId("plotRows");
const gridLines = byId("gridLines");
const xAxis = byId("xAxis");
const yAxis = byId("yAxis");
const formError = byId("formError");

function copy() {
  return translations[languageInput.value] || translations.en;
}

function formatNumber(value) {
  const locale = languageInput.value === "bg" ? "bg-BG" : "en-US";
  return Math.ceil(value).toLocaleString(locale);
}

function monthsInCampaign(start, end) {
  const startDate = new Date(`${start}T00:00:00`);
  const endDate = new Date(`${end}T00:00:00`);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate < startDate) {
    return null;
  }
  return Math.max(1, (endDate.getFullYear() - startDate.getFullYear()) * 12
    + endDate.getMonth() - startDate.getMonth());
}

function setRangeFill(input) {
  const min = Number(input.min);
  const max = Number(input.max);
  const progress = ((Number(input.value) - min) / (max - min)) * 100;
  input.style.setProperty("--fill", `${progress}%`);
}

function renderChart(totals, months) {
  const labels = copy();
  const visibleRows = Math.min(months, 12);
  const maxValue = Math.max(totals.prospects, 1);
  const tickCount = 6;

  yAxis.replaceChildren();
  for (let index = 0; index < visibleRows; index += 1) {
    const label = document.createElement("span");
    label.textContent = String(visibleRows - index);
    yAxis.append(label);
  }

  gridLines.replaceChildren();
  for (let index = 0; index < tickCount; index += 1) {
    const line = document.createElement("span");
    line.className = "grid-line";
    gridLines.append(line);
  }

  plotRows.replaceChildren();
  for (let index = 0; index < visibleRows; index += 1) {
    const row = document.createElement("div");
    const ratio = (index + 1) / visibleRows;
    row.className = "month-row";
    row.setAttribute("aria-label", `${labels.month} ${index + 1}`);

    [
      ["bar-prospect", totals.prospects],
      ["bar-lead", totals.leads],
      ["bar-customer", totals.customers]
    ].forEach(([className, total]) => {
      const bar = document.createElement("span");
      bar.className = `bar ${className}`;
      bar.style.width = `${Math.min(100, (total * ratio / maxValue) * 100)}%`;
      row.append(bar);
    });

    if (index === Math.floor(visibleRows / 2)) {
      const tooltip = document.createElement("span");
      tooltip.className = "month-tooltip";
      tooltip.innerHTML = `<strong>${labels.month} ${index + 1}</strong>`
        + `${labels.prospects}: ${formatNumber(totals.prospects * ratio)}<br>`
        + `${labels.leads}: ${formatNumber(totals.leads * ratio)}<br>`
        + `${labels.customers}: ${formatNumber(totals.customers * ratio)}`;
      row.append(tooltip);
    }
    plotRows.append(row);
  }

  xAxis.replaceChildren();
  for (let index = 0; index < tickCount; index += 1) {
    const label = document.createElement("span");
    const tickValue = (maxValue * index) / (tickCount - 1);
    label.textContent = `${formatNumber(tickValue)} ${labels.people}`;
    xAxis.append(label);
  }
}

function update() {
  const labels = copy();
  const months = monthsInCampaign(startDateInput.value, endDateInput.value);
  const revenue = Number(revenueInput.value);
  const averageOrder = Number(averageOrderInput.value);
  const invalidOrder = !Number.isFinite(averageOrder) || averageOrder <= 0;

  if (months === null || invalidOrder) {
    formError.hidden = false;
    formError.textContent = months === null ? labels.invalidDates : labels.invalidOrder;
    return;
  }
  formError.hidden = true;
  startDateInput.setCustomValidity("");
  endDateInput.setCustomValidity("");
  averageOrderInput.setCustomValidity("");

  const customerRate = Number(leadSlider.value) / 100;
  const leadRate = Number(prospectSlider.value) / 100;
  const customers = Math.ceil(Math.max(0, revenue) / averageOrder);
  const leads = Math.ceil(customers / customerRate);
  const prospects = Math.ceil(leads / leadRate);
  const totals = { customers, leads, prospects };

  byId("customersValue").textContent = formatNumber(customers);
  byId("leadsValue").textContent = formatNumber(leads);
  byId("prospectsValue").textContent = formatNumber(prospects);
  byId("customerRate").textContent = `${Math.round(customerRate * leadRate * 100)}%`;
  byId("leadRate").textContent = `${Math.round(leadRate * 100)}%`;
  byId("prospectRate").textContent = "100%";
  byId("leadSliderValue").textContent = `${Number(leadSlider.value).toFixed(2)}%`;
  byId("prospectSliderValue").textContent = `${Number(prospectSlider.value).toFixed(2)}%`;

  byId("customerTrack").style.width = `${prospects ? (customers / prospects) * 100 : 0}%`;
  byId("leadTrack").style.width = `${prospects ? (leads / prospects) * 100 : 0}%`;
  byId("prospectTrack").style.width = prospects ? "100%" : "0%";
  setRangeFill(leadSlider);
  setRangeFill(prospectSlider);
  byId("chart").setAttribute("aria-label", labels.chartLabel);
  renderChart(totals, months);
}

function applyLanguage() {
  const labels = copy();
  document.documentElement.lang = languageInput.value;
  document.querySelectorAll("[data-copy]").forEach((element) => {
    const key = element.dataset.copy;
    element.textContent = labels[key];
  });
  update();
}

function updateCurrency() {
  const symbols = { USD: "$", EUR: "€", GBP: "£" };
  document.querySelectorAll(".currency-symbol").forEach((element) => {
    element.textContent = symbols[currencyInput.value];
  });
}

[revenueInput, averageOrderInput, startDateInput, endDateInput, leadSlider, prospectSlider]
  .forEach((input) => input.addEventListener("input", update));

languageInput.addEventListener("change", applyLanguage);
currencyInput.addEventListener("change", updateCurrency);

applyLanguage();
updateCurrency();
