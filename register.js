import { config } from "./config.js";
import { createApi, validateDetails, validatedReleaseUrl, PortalError } from "./api.js";
const $ = id => document.getElementById(id);
let api, release, details = null, session = null, inFlight = false, cooldownUntil = 0, cooldownTimer, stage = "details", completed = false;
const labels = ["details","verify","download"];
function status(message = "", type = "") {
  $("status").textContent = message;
  $("status").className = ["status", type].filter(Boolean).join(" ");
}
function changeStage(name, focus = true) {
  stage = name;
  for (const key of ["details","verify","save","success"]) $(key + "-panel").hidden = name !== key;
  const index = name === "details" ? 0 : name === "verify" ? 1 : 2;
  labels.forEach((key,i) => {
    const el = $("step-" + key);
    el.className = i < index || name === "success" ? "done" : i === index ? "current" : "";
    if (i === index && name !== "success") el.setAttribute("aria-current","step");
    else el.removeAttribute("aria-current");
  });
  if (focus) $(name + "-heading")?.focus();
}
function inputs() {
  return validateDetails({ name:$("full-name").value, gender:$("gender").value, email:$("email").value, consent:$("consent").checked });
}
function lock(flag) {
  inFlight = flag;
  for (const id of ["send-button","verify-button","retry-button","edit-button","restart-button"]) $(id).disabled = flag || !api;
  refreshCooldown();
}
function refreshCooldown() {
  const seconds = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
  $("resend-button").disabled = !api || inFlight || seconds > 0;
  $("resend-button").textContent = seconds > 0 ? "Resend code (" + seconds + "s)" : "Resend code";
  // Reuse cooldown when editing details, too, so UI does not spam email sends.
  if (stage === "details") {
    $("send-button").disabled = !api || inFlight || seconds > 0;
    $("send-button").textContent = seconds > 0 ? "Send available in " + seconds + "s" : "Send verification code →";
  }
  if (!seconds && cooldownTimer) { clearInterval(cooldownTimer); cooldownTimer = undefined; }
}
function startCooldown() {
  cooldownUntil = Date.now() + 60000;
  clearInterval(cooldownTimer);
  cooldownTimer = setInterval(refreshCooldown, 1000); refreshCooldown();
}
async function run(fn) {
  if (inFlight || completed || !api) return;
  lock(true); status();
  try { await fn(); }
  catch (error) { status(error instanceof PortalError ? error.message : "Something went wrong. Please retry.", "error"); }
  finally { lock(false); }
}
function triggerDownload(url) {
  // A same-tab request to the public GitHub release asset. GitHub serves the EXE as an attachment.
  // The browser may require another click or show a download prompt. Never execute the file.
  $("manual-download").href = url;
  $("manual-download").click();
}
async function finish() {
  if (!session?.accessToken || !details) throw new PortalError("Email verification required. Start again.", "no_session");
  changeStage("save");
  status("Saving your verified registration…");
  await api.register(session.accessToken, details);
  completed = true;
  // Forget the sensitive registration inputs and access token before the download request.
  const token = session.accessToken;
  session = null; details = null;
  $("details-form").reset(); $("verify-form").reset(); $("sent-to").textContent = "";
  stopCooldown();
  changeStage("success");
  status("Registration saved. Your download is ready.", "ok");
  $("manual-download").href = release;
  // End the server auth session asynchronously; it is not required for downloading a public asset.
  void api.signOut(token).catch(() => {});
  triggerDownload(release);
}
function stopCooldown() { cooldownUntil = 0; clearInterval(cooldownTimer); cooldownTimer = undefined; }
$("details-form").addEventListener("submit", e => {
  e.preventDefault();
  if (stage !== "details" || Date.now() < cooldownUntil) return;
  run(async () => {
    const pending = inputs();
    await api.send(pending.email);
    details = pending;
    $("sent-to").textContent = pending.email;
    $("verify-form").reset();
    changeStage("verify"); startCooldown();
    status("Verification code sent. Enter it below.", "ok");
  });
});
$("verify-form").addEventListener("submit", e => {
  e.preventDefault();
  if (stage !== "verify" || !details) return;
  run(async () => {
    session = await api.verify(details.email, $("otp").value.trim());
    $("otp").value = "";
    await finish();
  });
});
$("resend-button").addEventListener("click", () => {
  if (!details || stage !== "verify" || Date.now() < cooldownUntil) return;
  run(async () => {
    await api.send(details.email); startCooldown(); $("otp").value = "";
    status("A new verification code has been requested.", "ok");
  });
});
$("edit-button").addEventListener("click", () => {
  if (inFlight) return;
  details = null; session = null; $("verify-form").reset(); $("sent-to").textContent = ""; status();
  changeStage("details"); refreshCooldown();
});
$("retry-button").addEventListener("click", () => { if (stage === "save") run(finish); });
$("restart-button").addEventListener("click", () => {
  if (inFlight) return;
  const token = session?.accessToken;
  session = null; details = null; $("verify-form").reset(); $("sent-to").textContent = ""; status();
  if (token) void api.signOut(token).catch(() => {});
  changeStage("details"); refreshCooldown();
});
try {
  release = validatedReleaseUrl(config);
  api = createApi(config);
  $("send-button").disabled = false;
  status();
} catch (error) {
  $("send-button").disabled = true; status(error.message, "error");
}
