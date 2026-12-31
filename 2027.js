import { tickets, ticketLabel, deadline } from "./tickets2027.js";
(() => {
  const form = document.getElementById("order2027"),
    fields = document.getElementById("fields2027"),
    ticket = document.getElementById("ticket2027"),
    message = document.getElementById("message2027");
  const currency = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" });
  const cards = document.querySelector(".cards2027");
  for (const [code, t] of Object.entries(tickets)) {
    const price = (t.unit / 100).toLocaleString("pl-PL");
    ticket.add(new Option(ticketLabel(t) + " · " + price + " zł", code));
    const card = document.createElement("article");
    card.className = "card2027" + (code === "biznesplus" ? " featured2027" : "");
    card.innerHTML = `<span class="tag2027">${t.date}</span>
      <h3>${t.name}</h3>
      ${t.extra ? "<p>" + t.extra + "</p>" : ""}
      <p class="price2027">${price} <span>zł / osoba</span></p>
      <button type="button" class="action2027 choose2027" data-ticket="${code}"
        aria-label="Wybierz bilet: ${ticketLabel(t)}">Wybierz bilet →</button>`;
    cards.append(card);
  }
  let busy = false,
    closed = false;
  function tick() {
    const ended = closed || Date.now() >= deadline;
    fields.disabled = busy || ended;
    document
      .querySelectorAll(".choose2027")
      .forEach((b) => (b.disabled = busy || ended));
    if (ended) document.getElementById("sale-status").textContent = "Sprzedaż zakończona.";
  }
  function total() {
    document.getElementById("total2027").textContent = currency.format(tickets[ticket.value].unit / 100);
  }
  document.querySelectorAll(".choose2027").forEach((b) =>
    b.addEventListener("click", () => {
      ticket.value = b.dataset.ticket;
      total();
      document.getElementById("zakup").scrollIntoView({ behavior: "smooth" });
    }),
  );
  ticket.addEventListener("change", total);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy || closed || Date.now() >= deadline) {
      tick();
      return;
    }
    if (!form.reportValidity()) return;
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
