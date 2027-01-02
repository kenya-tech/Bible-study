// Website support by M-Pesa STK push. The browser only sends the amount and phone
// number; the Safaricom keys stay in the server (see server/README.md).
import { getAuth } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";

const DONATE_API = "https://stmonica-giving.lovermax876.workers.dev";
// Keep false while the server uses Safaricom's test (sandbox) keys. Until then the
// button only works when the address has ?testgiving, e.g. /Bible-study/support.html?testgiving
const LIVE = false;
const enabled = LIVE || new URLSearchParams(location.search).has("testgiving");

const form = document.getElementById("give-form");
const amount = document.getElementById("give-amount");
const phone = document.getElementById("give-phone");
const button = document.getElementById("give-submit");
const message = document.getElementById("give-message");
const chips = form.querySelectorAll(".give-chip");

function say(text, type = "") {
  message.textContent = text;
  message.dataset.type = type;
}

function toKenyan(value) {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "254" + digits.slice(1);
  else if (/^[17]/.test(digits)) digits = "254" + digits;
  return /^254[17]\d{8}$/.test(digits) ? digits : null;
}

chips.forEach(chip => chip.addEventListener("click", () => {
  amount.value = chip.dataset.amount;
  mark();
}));
function mark() {
  chips.forEach(c => c.setAttribute("aria-pressed", String(c.dataset.amount === amount.value)));
}
amount.addEventListener("input", mark);

if (!enabled) {
  button.disabled = true;
  say("M-Pesa support is not switched on yet. Please check back soon.");
} else if (!LIVE) {
  say("Private test page. Once your server is set to production, payments here are real.");
}

async function call(path, body) {
  const idToken = await getAuth().currentUser.getIdToken();
  const response = await fetch(DONATE_API.replace(/\/$/, "") + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, idToken })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}

// Ask the server what happened after the prompt was sent (about 90 seconds).
async function waitForResult(id) {
  for (let i = 0; i < 18; i++) {
    await new Promise(done => setTimeout(done, 5000));
    const result = await call("/status", { id }).catch(() => ({ state: "pending" }));
    if (result.state !== "pending") return result;
  }
  return { state: "unknown" };
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!enabled) return;
  const value = Number(amount.value);
  const number = toKenyan(phone.value);
  if (!Number.isInteger(value) || value < 1) return say("Enter a whole amount in shillings.", "error");
  if (!number) return say("Enter a Safaricom number, e.g. 0712 345 678.", "error");

  button.disabled = true;
  say("Sending the request to your phone…");
  try {
    const { id } = await call("/donate", { amount: value, phone: number });
    say("Check your phone and enter your M-Pesa PIN. Never type your PIN on this website.");
    const result = await waitForResult(id);
    if (result.state === "paid") {
      say("Thank you for supporting the website. God bless you.", "success");
      form.reset();
      mark();
    } else if (result.state === "failed") {
      say(result.reason || "The payment did not go through.", "error");
    } else {
      say("We have not had a confirmation yet. Check your M-Pesa messages before trying again.");
    }
  } catch (error) {
    say(error instanceof TypeError ? "Network error. Check your connection." : error.message, "error");
  }
  button.disabled = false;
});
