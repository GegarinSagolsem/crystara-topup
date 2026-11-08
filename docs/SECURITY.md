# Security model

## Admin console
| Control | Implementation |
|---|---|
| Hidden location | Served only at `/<ADMIN_PATH>` (env). `src/proxy.ts` rewrites it to the internal route. Direct hits on the internal route, and **any admin sub-page without a session cookie**, return the normal site 404. |
| Not indexed | `X-Robots-Tag: noindex`, `Cache-Control: no-store`, `Referrer-Policy: no-referrer`. Not listed in robots.txt or the sitemap. |
| Passwords | Argon2id (19 MiB, t=2), ≥12 chars with mixed classes. A dummy hash check for unknown emails blocks timing-based user enumeration. |
| 2-step verification | Mandatory TOTP (RFC 6238) with ±1 step drift. Replay is blocked by storing the last used step, consumed atomically. Secrets are encrypted at rest with AES-256-GCM (HKDF-derived key). |
| Brute force | 5 failures lock the account for 15 min. IP and per-account rate limits. Generic error messages. |
| Sessions | 256-bit random token in an `HttpOnly; Secure; SameSite=Strict; __Host-` cookie. Only its SHA-256 is stored. 30 min idle / 8 h absolute expiry. Bound to the user agent. Revoked on password, role or 2FA changes. |
| Authorization | Every page **and every server action** checks the session and role (`requireAdmin`/`adminAction`). Outsiders get a 404. |
| No self sign-up | Admins are created only by CLI (`admin:create`) or by an owner. There is always at least one active owner. |
| Audit | Logins, failures, lockouts and every mutation are written to the audit log. IPs are stored as keyed hashes. |

## Payments
- Prices always come from the database. Amounts sent by the browser are ignored.
- The browser callback is verified with HMAC-SHA256 (`order_id|payment_id`). The **webhook** is verified with HMAC-SHA256 over the raw body and is the source of truth.
- Status changes are idempotent and atomic (`UPDATE … WHERE status IN (…)`), so a receipt is never sent twice and a payment can't be applied twice. The paid amount must match the order.
- Admins cannot mark an unpaid order as paid or delivered (state machine in `src/lib/order-status.ts`).

## Customers (no accounts)
- Email ownership is proven with a 6-digit OTP: HMAC-hashed at rest, 10-minute TTL, 5 attempts, single use, with a 45 s resend cooldown plus hourly limits per email and per IP.
- The verified email is held in a signed, 30-minute, httpOnly cookie.
- Order tracking only returns orders whose email matches the verified email. "Not found" and "not yours" give the same response.

## Web platform
- Per-request **nonce CSP** with `strict-dynamic`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'` and `form-action 'self'`.
- HSTS (preload), `X-Frame-Options: DENY`, `nosniff`, a strict Referrer-Policy and Permissions-Policy. `X-Powered-By` is removed.
- JSON APIs accept only same-origin POSTs (Origin check) and bodies ≤16 KB. Server Actions have built-in Origin checks.
- All input is validated with Zod. Admin-entered URLs must be `https://` or site-relative (no `javascript:`/`data:`). Colours are strict hex before they are injected into CSS.
- Uploads: admin-only, ≤5 MB, decoded and **re-encoded to WebP by sharp** (strips metadata and polyglots). SVG is rejected.
- SQL goes through Drizzle's parameterized queries. React escapes all output, and the codebase has no `dangerouslySetInnerHTML`.

## Operational checklist
- [ ] Unique, random `ADMIN_PATH`, `SESSION_SECRET` and `ENCRYPTION_KEY` per store
- [ ] `DEMO_MODE=false` in production
- [ ] Razorpay webhook configured with a secret
- [ ] Turnstile enabled if you see OTP abuse
- [ ] Review the audit log weekly; remove staff who leave
