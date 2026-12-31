"use strict";
(() => {
  const currency = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" });
  const form = document.getElementById("buy");
  if (!form) {
    const cards = document.querySelectorAll(".cards2027 form");
    for (const card of cards) {
      const choice = card.elements.ticket;
      function updatePrice() {
        card.querySelector("output").value = (tickets[choice.value].unit / 100).toLocaleString("pl-PL");
      }
      choice.addEventListener("change", updatePrice);
      updatePrice();
    }
    function checkSale() {
      if (Date.now() < deadline) return;
      document.getElementById("sale-status").textContent = "Sprzedaż zakończona.";
      for (const card of cards) card.querySelector("button").disabled = true;
    }
    checkSale();
    setInterval(checkSale, 1000);
    return;
  }

  const fields = document.getElementById("fields2027");
  const ticket = document.getElementById("ticketType");
  const message = document.getElementById("msg");
  function populateTickets() {
    const selected = ticket.value || new URLSearchParams(location.search).get("ticket");
    ticket.replaceChildren();
    for (const [code, tkt] of Object.entries(tickets)) {
      const name = document.documentElement.lang === "en"
        ? t("opt-" + code) : ticketLabel(tkt);
      ticket.add(new Option(name + " · " + currency.format(tkt.unit / 100), code));
    }
    if (selected && Object.hasOwn(tickets, selected)) ticket.value = selected;
    total();
  }
  document.addEventListener("ticket-language", populateTickets);
  populateTickets();
  let busy = false,
    closed = false;
  function tick() {
    const ended = closed || Date.now() >= deadline;
    fields.disabled = busy || ended;
    if (ended) message.textContent = "Sprzedaż zakończona.";
  }
  function total() {
    document.getElementById("orderTotal").textContent = currency.format(tickets[ticket.value].unit / 100);
  }
  ticket.addEventListener("change", total);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy || closed || Date.now() >= deadline) {
      tick();
      return;
    }
    if (!form.reportValidity()) return;
    if (location.protocol === "file:") {
      message.textContent = "Płatność wymaga otwarcia strony na serwerze.";
      return;
    }
    const payload = Object.fromEntries(new FormData(form).entries());
    payload.quantity = Number(payload.quantity);
    payload.consent = true;
    busy = true;
    tick();
    message.textContent = "Tworzę zamówienie…";
    try {
      const res = await fetch("/api/create-order-2027", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const raw = await res.text();
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        data = null;
      }
      if (!res.ok) {
        if (res.status === 410) closed = true;
        throw new Error(data?.error || "Nie udało się utworzyć zamówienia.");
      }
      if (
        !data?.redirectUrl ||
        !data.redirectFields ||
        data.redirectMethod !== "POST"
      )
        throw new Error(
          "Brak danych płatności. Skontaktuj się z organizatorem przed ponownym zakupem.",
        );
      const url = new URL(data.redirectUrl);
      if (url.protocol !== "https:")
        throw new Error("Nieprawidłowy adres płatności.");
      const pf = document.createElement("form");
      pf.method = "POST";
      pf.action = url.href;
      pf.hidden = true;
      for (const [k, v] of Object.entries(data.redirectFields)) {
        const i = document.createElement("input");
        i.type = "hidden";
        i.name = k;
        i.value = String(v);
        pf.appendChild(i);
      }
      document.body.appendChild(pf);
      message.textContent = "Przekierowuję do Autopay…";
      pf.submit();
    } catch (err) {
      message.textContent = err.message || "Błąd połączenia.";
      busy = false;
      tick();
    }
  });
  total();
  tick();
  setInterval(tick, 1000);
})();
