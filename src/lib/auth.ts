import { proxyIpHeaders } from "./proxy";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { emailOTP } from "better-auth/plugins/email-otp";
import { APIError, createAuthMiddleware } from "better-auth/api";
import type { Datenbank } from "./db";
import { user, session, account, verification, einwilligung } from "./db/schema";
import { einwilligungsFassung } from "./inhalte";
import { anmeldecodeMail, type MailVersand } from "./mail";
import { erstelleLimiter } from "./limiter";

export const SITZUNG_TAGE = 30;
export const CODE_MINUTEN = 10;

// Colleagues in one town hall often share an IP address, so per-IP limits stay generous.
// Each email address additionally receives at most CODES_PRO_ADRESSE codes per window
// and CODES_PRO_TAG per day. Each code allows 5 attempts, so the daily cap bounds
// guessing at 100 attempts per address and day against a million possible codes.
const CODES_PRO_ADRESSE = { max: 5, fensterMs: 10 * 60_000 };
const CODES_PRO_TAG = { max: 20, fensterMs: 24 * 60 * 60_000 };

/** The legal texts the sign-in page showed must still be the current ones. Throws otherwise. */
function pruefeEinwilligung(body: Record<string, unknown> | undefined) {
  const fassung = einwilligungsFassung();
  // Nobody can consent to texts that do not exist, so nobody can sign in.
  if (!fassung) throw new APIError("SERVICE_UNAVAILABLE", { message: "Die Anmeldung ist derzeit nicht möglich.", code: "EINWILLIGUNG_OHNE_TEXTE" });
  const erhalten = body?.einwilligung;
  if (erhalten === fassung) return fassung;
  if (typeof erhalten === "string" && erhalten) {
    throw new APIError("CONFLICT", { message: "Die Datenschutzhinweise oder Nutzungsbedingungen wurden geändert. Bitte laden Sie die Seite neu und stimmen Sie erneut zu.", code: "EINWILLIGUNG_VERALTET" });
  }
  throw new APIError("BAD_REQUEST", { message: "Bitte stimmen Sie den Datenschutzhinweisen und Nutzungsbedingungen zu.", code: "EINWILLIGUNG_FEHLT" });
}

/**
 * `einwilligung`: every sign-in needs consent to the current privacy policy and terms; it is
 * stored per member and text version. `sitzungIpUa`: sessions keep IP address and user agent,
 * which they otherwise do not store.
 */
export function erstelleAuth(options: {
  db: Datenbank; secret: string; baseURL: string; mail: MailVersand; rateLimit?: boolean; jetzt?: () => Date;
  einwilligung?: boolean; sitzungIpUa?: boolean;
}) {
  const uhr = () => (options.jetzt ? options.jetzt().getTime() : Date.now());
  const proAdresse = erstelleLimiter(uhr);
  // A full limiter refuses new addresses, so the day-long counter gets more room.
  const proTag = erstelleLimiter(uhr, 100_000);
  return betterAuth({
    appName: "VerwaltungsKompass",
    baseURL: options.baseURL,
    basePath: "/api/auth",
    secret: options.secret,
    trustedOrigins: [options.baseURL],
    database: drizzleAdapter(options.db, { provider: "pg", schema: { user, session, account, verification } }),
    emailAndPassword: { enabled: false },
    // Rolling 30-day sessions: each visit after a day extends the expiry.
    session: { expiresIn: 60 * 60 * 24 * SITZUNG_TAGE, updateAge: 60 * 60 * 24 },
    rateLimit: {
      enabled: options.rateLimit ?? true,
      window: 60,
      max: 100,
      customRules: {
        "/email-otp/send-verification-otp": { window: 10 * 60, max: 30 },
        "/sign-in/email-otp": { window: 10 * 60, max: 60 },
      },
    },
    // The client IP is still read for rate limits; only storing it with sessions is optional.
    advanced: { ipAddress: { ipAddressHeaders: proxyIpHeaders() } },
    databaseHooks: {
      session: {
        create: {
          async before(sitzung, ctx) {
            if (options.einwilligung) {
              // Also checked here, so no session can start without stored consent.
              const fassung = pruefeEinwilligung(ctx?.body);
              await options.db.insert(einwilligung).values({ userId: sitzung.userId, fassung, erteiltAm: new Date(uhr()) }).onConflictDoNothing();
            }
            if (!options.sitzungIpUa) return { data: { ipAddress: null, userAgent: null } };
          },
        },
      },
    },
    hooks: {
      // Runs before Better Auth stores a new code or checks one, so a refused request
      // never replaces or uses up the code a person already received.
      before: createAuthMiddleware(async (ctx) => {
        const codeAnfrage = ctx.path === "/email-otp/send-verification-otp" && ctx.body?.type === "sign-in";
        if (options.einwilligung && ctx.path === "/sign-in/email-otp") pruefeEinwilligung(ctx.body);
        // Without legal texts no code could be used, so none is sent.
        if (options.einwilligung && codeAnfrage && !einwilligungsFassung()) pruefeEinwilligung(undefined);
        // Only sign-in codes are emailed and can sign anyone in. Other code types must not
        // use up an address's quota, or anyone could silently lock that address out.
        if (!codeAnfrage) return;
        const email = typeof ctx.body?.email === "string" ? ctx.body.email.trim().toLowerCase() : "";
        if (!email) return;
        if (proAdresse.zaehle(email, CODES_PRO_ADRESSE) !== null) {
          throw new APIError("TOO_MANY_REQUESTS", { message: "Zu viele Codes für diese Adresse. Bitte warten Sie einige Minuten.", code: "CODES_PRO_ADRESSE" });
        }
        if (proTag.zaehle(email, CODES_PRO_TAG) !== null) {
          throw new APIError("TOO_MANY_REQUESTS", { message: "Für diese Adresse wurden heute zu viele Codes angefordert. Bitte versuchen Sie es morgen erneut.", code: "CODES_PRO_TAG" });
        }
      }),
    },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: CODE_MINUTEN * 60,
        allowedAttempts: 5,
        storeOTP: "hashed",
        // Better Auth logs errors thrown here and still answers with success, so the form
        // cannot report delivery failures; users can request a new code.
        async sendVerificationOTP({ email, otp, type }) {
          if (type !== "sign-in") return;
          await options.mail.sende({ an: email, ...anmeldecodeMail(otp, options.baseURL) });
        },
      }),
    ],
  });
}

export type Auth = ReturnType<typeof erstelleAuth>;
