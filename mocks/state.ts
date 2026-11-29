// Shared state for the mock services. API keys are saved to disk so a rotated key stays rotated.
import crypto from "crypto";
import fs from "fs";
import path from "path";

const STATE_FILE = path.join(process.cwd(), ".vibekart", "mock-state.json");

// The keys VibeKart shipped with. They are FAKE and only work against these mocks.
const STARTING_KEYS: Record<string, string> = {
  llm: "sk-vibekart-ai-3EW0-dwPd5cjYMLqynPz8NDC",
  mail: "sk-vibekart-mail-iDDjawiXPjw27r1fDkZQLHIE",
  logs: "sk-vibekart-logs-r_FcTs1wyCBBh8p0y6fG5XIU",
};

type Saved = { keys: Record<string, string>; revoked: string[] };

function load(): Saved {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, "utf8"));
  } catch {
    return { keys: { ...STARTING_KEYS }, revoked: [] };
  }
}

const saved = load();

function persist() {
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(saved, null, 2));
}

export const keys = {
  current: (service: string) => saved.keys[service],
  isValid: (service: string, key: string | undefined) => !!key && saved.keys[service] === key,
  // Makes a new key for a service; the old one stops working at once.
  rotate(service: string) {
    saved.revoked.push(saved.keys[service]);
    saved.keys[service] = `sk-vibekart-${service === "llm" ? "ai" : service}-${crypto.randomBytes(18).toString("base64url")}`;
    persist();
    return saved.keys[service];
  },
  // Tells you whether a key works, and for which service.
  check(key: string) {
    const service = Object.keys(saved.keys).find((s) => saved.keys[s] === key);
    return { valid: !!service, service: service ?? null, revoked: saved.revoked.includes(key) };
  },
};

// Everything else lives in memory and resets when the mocks restart.
export const state = {
  email: { mode: "on" as "on" | "off", inbox: [] as { id: number; to: string; subject: string; text: string; at: string }[] },
  sms: { inbox: [] as { id: number; to: string; text: string; at: string }[] },
  llm: {
    mode: "normal" as "normal" | "ratelimit" | "outage",
    requests: [] as { at: string; model: string; key: string; body: unknown; inputTokens: number; outputTokens: number; costRupees: number }[],
    costRupees: 0,
    calls: 0,
  },
  razorpay: {
    failOrders: false,
    failRefunds: false,
    dropWebhooks: false,
    slowOrdersMs: 0,
    orders: new Map<string, { id: string; amount: number; receipt: string; secret: string; status: string }>(),
    payments: new Map<string, { id: string; order_id: string; amount: number; status: string; email: string }>(),
    refunds: [] as { id: string; payment_id: string; amount: number; at: string }[],
  },
  logs: [] as { at: string; line: string }[],
  analytics: [] as { at: string; page: string; origin: string }[],
};

let counter = 1;
export const nextId = () => counter++;
