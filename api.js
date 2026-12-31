import { config } from "./config.js";
export const genders = Object.freeze(["Female","Male","Non-binary","Other","Prefer not to say"]);
export class PortalError extends Error {
  constructor(message, code = "portal_error", status = 0) { super(message); this.name = "PortalError"; this.code = code; this.status = status; }
}
export function validateDetails(details) {
  const name = String(details?.name ?? "").trim();
  const email = String(details?.email ?? "").trim().toLowerCase();
  if (name.length < 2 || name.length > 80) throw new PortalError("Enter a name between 2 and 80 characters.", "name");
  if (!genders.includes(details.gender)) throw new PortalError("Select a gender preference.", "gender");
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new PortalError("Enter a valid email address.", "email");
  if (details.consent !== true) throw new PortalError("Please agree to the privacy notice.", "consent");
  return { name, gender: details.gender, email, consent: true };
}
export function configured(settings = config) {
  try {
    const u = new URL(settings.supabaseUrl);
    // Only the official hosted project domain. No user-supplied endpoint or private keys.
    return u.protocol === "https:" && /^[a-z0-9-]+\.supabase\.co$/i.test(u.hostname)
      && !u.port && u.pathname === "/" && !u.search && !u.hash && !u.username && !u.password
      && /^sb_publishable_[A-Za-z0-9_-]+$/.test(settings.supabasePublishableKey);
  } catch { return false; }
}
export function validatedReleaseUrl(settings = config) {
  const u = new URL(settings.releaseUrl);
  if (u.protocol !== "https:" || u.hostname !== "github.com" || u.username || u.password || u.port
    || !/^\/DwarapuRaviteja\/MASTER-TYPING\/releases\/download\/[^/]+\/[^/]+\.exe$/i.test(u.pathname)) {
    throw new PortalError("The installer link must be configured correctly by the developer.", "release");
  }
  return u.href;
}
function providerMessage(response, payload, action) {
  const code = payload?.error_code || payload?.code || "";
  if (response.status === 429 || ["over_email_send_rate_limit","over_request_rate_limit"].includes(code)) return "Too many requests. Please wait and try again.";
  if (action === "verify" && (response.status === 400 || response.status === 403 || code === "otp_expired")) return "The code is incorrect or expired. Check it or request another code.";
  if (action === "register" && (response.status === 401 || code === "PGRST301")) return "Your verification session expired. Start again to receive a new code.";
  if (action === "register") return "Your email is verified, but the registration could not be saved. Retry or contact the developer.";
  if (action === "send" && ["email_address_not_authorized","email_provider_disabled","signup_disabled"].includes(code)) return "Email delivery is not available for this address. Please contact the developer.";
  if (response.status === 401 || response.status === 403) return "The verification service is not configured correctly. Contact the developer.";
  return action === "send" ? "Could not send a code. Please try again or contact the developer." : "Verification could not be completed. Please try again.";
}
export function createApi(settings = config, fetcher = globalThis.fetch) {
  if (!configured(settings)) throw new PortalError("Email verification is not configured yet. Please check back after the developer connects the service.", "not_configured");
  const base = new URL(settings.supabaseUrl).origin;
  const key = settings.supabasePublishableKey;
  async function post(path, body, action, accessToken = "") {
    let response;
    try {
      response = await fetcher(base + path, {
        method: "POST", headers: { apikey: key, "Content-Type":"application/json", ...(accessToken ? { Authorization: "Bearer " + accessToken } : {}) },
        body: JSON.stringify(body), cache:"no-store", credentials:"omit", redirect:"error", referrerPolicy:"no-referrer",
        signal: AbortSignal.timeout(20000),
      });
    } catch { throw new PortalError("Could not reach the verification service. Check your connection and try again.", "network"); }
    let payload = null;
    try { payload = await response.json(); } catch {}
    if (!response.ok) throw new PortalError(providerMessage(response,payload,action), payload?.error_code || payload?.code || action + "_failed", response.status);
    return payload;
  }
  return {
    async send(email) {
      await post("/auth/v1/otp", { email, create_user: true }, "send");
    },
    async verify(email, code) {
      if (!/^[0-9]{6,10}$/.test(code)) throw new PortalError("Enter the numeric verification code from your email.", "otp_format");
      const result = await post("/auth/v1/verify", { email, token: code, type: "email" }, "verify");
      // The server-side SQL function independently confirms auth.uid and the verified email.
      if (!result?.access_token || !result?.user?.email_confirmed_at || result?.user?.email?.toLowerCase() !== email.toLowerCase()) {
        throw new PortalError("Email verification did not complete. Request a new code.", "missing_verified_session");
      }
      return { accessToken: result.access_token, email: result.user.email };
    },
    async register(accessToken, record) {
      if (!accessToken || typeof accessToken !== "string") throw new PortalError("Email verification required.", "no_session");
      const data = validateDetails(record);
      const result = await post("/rest/v1/rpc/mt_register_download", { p_name: data.name, p_gender: data.gender, p_consent_version: settings.consentVersion }, "register", accessToken);
      if (result !== true) throw new PortalError("Registration was not confirmed. Please try again.", "save_unconfirmed");
      return true;
    },
    async signOut(accessToken) {
      if (!accessToken) return;
      // This portal holds tokens only in memory and ends its local auth session after registration.
      return post("/auth/v1/logout?scope=local", {}, "logout", accessToken);
    },
  };
}
