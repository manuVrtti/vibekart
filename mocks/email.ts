// Fake email + SMS service. It keeps every message in an inbox you can read,
// and it can be switched off to see what happens when a provider goes down.
import { keys, state, nextId } from "./state";
import { bearer, send, sleep, type Req, type Res } from "./http";

// Returns true if this file handled the request.
export async function handleEmail(req: Req, res: Res, path: string) {
  if (req.method !== "POST") return false;
  if (path !== "/email/send" && path !== "/sms/send") return false;

  if (!keys.isValid("mail", bearer(req))) {
    send(res, 401, { error: "Invalid email API key" });
    return true;
  }

  if (state.email.mode === "off") {
    // A provider that is down usually hangs for a long time before failing.
    await sleep(20000);
    send(res, 503, { error: "Email service unavailable" });
    return true;
  }

  const { to, subject, text } = req.json();
  if (String(to).startsWith("always-fail@")) {
    send(res, 500, { error: "Mailbox rejected the message" });
    return true;
  }

  await sleep(50);
  const at = new Date().toISOString();
  if (path === "/email/send") state.email.inbox.push({ id: nextId(), to, subject, text, at });
  else state.sms.inbox.push({ id: nextId(), to, text, at });
  send(res, 200, { ok: true });
  return true;
}
