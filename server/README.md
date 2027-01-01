# Switching on M-Pesa giving

GitHub Pages cannot keep secrets, so a small free Cloudflare Worker talks to
Safaricom. **Never put the keys or passkey in this repository or in a chat.**

## What you need
1. A Paybill or Till that belongs to whoever receives the support, with a Business
   Administrator/Manager operator.
2. An account and app (with M-Pesa Express) on https://developer.safaricom.co.ke
3. A free account on https://dash.cloudflare.com

## Deploy
1. Cloudflare > Workers & Pages > create a Worker. Replace its code with
   `mpesa-worker.js` and deploy.
2. Worker > Settings > Variables and Secrets. Add:

| Name | Value |
| --- | --- |
| `ALLOWED_ORIGIN` | `https://kenya-tech.github.io` |
| `FIREBASE_API_KEY` | the `apiKey` in `script.js` |
| `MPESA_ENV` | `sandbox` while testing, then `production` |
| `PAY_TYPE` | `paybill` or `till` |
| `SHORTCODE` | sandbox: `174379`; live: Paybill (for a Till, the store/head office number) |
| `TILL_NUMBER` | Till only |
| `ACCOUNT_REFERENCE` | optional, up to 12 characters, e.g. `Website` |
| `CONSUMER_KEY` (secret) | from your Daraja app |
| `CONSUMER_SECRET` (secret) | from your Daraja app |
| `PASSKEY` (secret) | sandbox: on the Daraja test page; live: emailed after Go Live |

3. Put the Worker address in `DONATE_API` at the top of `donate.js`, and bump the
   site version (see the main README).
4. Use "Go Live" on Daraja, swap in the live values, and send KSh 1 as a test.
   Confirm it arrives in the Paybill/Till statement.

The Safaricom statement is the official record of payments. The Worker only logs
callbacks; it does not store a list of supporters.
