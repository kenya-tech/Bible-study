// M-Pesa STK push server for the website support page (Cloudflare Worker).
// No secrets live in this file: set them in the Worker's settings (see README.md).

const lastRequest = new Map(); // best-effort cooldown per member

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Safaricom posts the final result here. It appears in the Worker logs.
    if (url.pathname === "/callback" && request.method === "POST") {
      console.log("M-Pesa callback", await request.text());
      return Response.json({ ResultCode: 0, ResultDesc: "Accepted" });
    }

    const cors = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };
    const reply = (body, status = 200) => Response.json(body, { status, headers: cors });

    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "POST") return reply({ error: "Not found" }, 404);
    if (request.headers.get("Origin") !== env.ALLOWED_ORIGIN) return reply({ error: "Not allowed" }, 403);

    try {
      const body = await request.json();
      const uid = await member(env, body.idToken);
      if (!uid) return reply({ error: "Please log in again." }, 401);
      if (url.pathname === "/donate") return await donate(env, url, body, uid, reply);
      if (url.pathname === "/status") return await status(env, body, reply);
      return reply({ error: "Not found" }, 404);
    } catch (error) {
      console.log("Error", error.message);
      return reply({ error: "M-Pesa could not be reached. Please try again." }, 502);
    }
  }
};

// Only signed-in members can trigger a phone prompt.
async function member(env, idToken) {
  if (!idToken) return null;
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Referer: env.ALLOWED_ORIGIN + "/" },
      body: JSON.stringify({ idToken })
    }
  );
  if (!response.ok) return null;
  return (await response.json()).users?.[0]?.localId || null;
}

const base = env => env.MPESA_ENV === "production"
  ? "https://api.safaricom.co.ke"
  : "https://sandbox.safaricom.co.ke";

async function daraja(env, path, body) {
  const auth = await fetch(`${base(env)}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: "Basic " + btoa(`${env.CONSUMER_KEY}:${env.CONSUMER_SECRET}`) }
  });
  if (!auth.ok) throw new Error("Daraja sign-in failed: check the consumer key and secret");
  const { access_token } = await auth.json();
  const response = await fetch(base(env) + path, {
    method: "POST",
    headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  return response.json();
}

function signature(env) {
  // Kenyan time as YYYYMMDDHHmmss
  const timestamp = new Date(Date.now() + 3 * 3600 * 1000).toISOString().replace(/\D/g, "").slice(0, 14);
  return {
    BusinessShortCode: env.SHORTCODE,
    Password: btoa(env.SHORTCODE + env.PASSKEY + timestamp),
    Timestamp: timestamp
  };
}

async function donate(env, url, body, uid, reply) {
  const amount = Number(body.amount);
  const max = Number(env.MAX_AMOUNT || 250000);
  if (!Number.isInteger(amount) || amount < 1 || amount > max) {
    return reply({ error: `Enter an amount from 1 to ${max}.` }, 400);
  }
  if (!/^254[17]\d{8}$/.test(body.phone)) return reply({ error: "Enter a valid Safaricom number." }, 400);

  if (Date.now() - (lastRequest.get(uid) || 0) < 60000) {
    return reply({ error: "Please wait a minute before trying again." }, 429);
  }
  lastRequest.set(uid, Date.now());

  const till = env.PAY_TYPE === "till";
  const result = await daraja(env, "/mpesa/stkpush/v1/processrequest", {
    ...signature(env),
    TransactionType: till ? "CustomerBuyGoodsOnline" : "CustomerPayBillOnline",
    Amount: amount,
    PartyA: body.phone,
    PartyB: till ? env.TILL_NUMBER : env.SHORTCODE,
    PhoneNumber: body.phone,
    CallBackURL: `${url.origin}/callback`,
    AccountReference: env.ACCOUNT_REFERENCE || "Website",
    TransactionDesc: "Website"
  });

  if (result.ResponseCode !== "0") {
    console.log("STK push refused", JSON.stringify(result));
    return reply({ error: "M-Pesa did not accept the request. Please try again later." }, 502);
  }
  return reply({ id: result.CheckoutRequestID });
}

async function status(env, body, reply) {
  const result = await daraja(env, "/mpesa/stkpushquery/v1/query", {
    ...signature(env),
    CheckoutRequestID: String(body.id || "")
  });
  const code = String(result.ResultCode ?? "");
  // No result yet (or still processing): keep waiting.
  if (code === "" || code === "4999") return reply({ state: "pending" });
  if (code === "0") return reply({ state: "paid" });
  const reasons = {
    "1": "Your M-Pesa balance is not enough.",
    "1032": "You cancelled the request.",
    "1037": "Your phone could not be reached.",
    "2001": "The PIN was not correct."
  };
  return reply({ state: "failed", reason: reasons[code] || "The payment did not go through." });
}
