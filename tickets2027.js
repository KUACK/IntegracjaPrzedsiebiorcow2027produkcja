// Pierwsza sekunda po zakończeniu sprzedaży (czas w Polsce).
const deadline = Date.parse("2027-10-15T00:00:00+02:00");

const tickets = {
  jednodniowy15x: { name: "Jednodniowy", date: "15 października", unit: 59900 },
  jednodniowy16x: { name: "Jednodniowy", date: "16 października", unit: 59900 },
  jednodniowy15xbankiet: { name: "Jednodniowy + Bankiet", date: "15 października", unit: 79600 },
  biznesplus: { name: "Dwudniowy", date: "15–16 października", unit: 69900 },
  vipbankiet: { name: "Premium + Bankiet", date: "15–16 października", unit: 109900 },
  vip: { name: "Premium Plus", date: "15–16 października", extra: "Bankiet i prezentacja firmy", unit: 159900 },
};

function ticketLabel(t) {
  return [t.name, t.extra, t.date].filter(Boolean).join(" – ");
}

// Ten sam cennik dla zwykłego skryptu w przeglądarce i funkcji Cloudflare.
if (typeof module !== "undefined") {
  module.exports = { tickets, ticketLabel, deadline };
}
