// Personal-data scrubber for Sentry events and breadcrumbs (go-live O1). Pure functions, no SDK import.
// The app holds the customer's name, phone, email and delivery address: none of that may reach Sentry.
// Same rules as the Admin console's src/services/sentryScrub.ts and the Delivery app's copy.

const FILTERED = "[Filtered]";

// Object keys whose values are personal data or secrets
const SENSITIVE_KEY = new RegExp(
  [
    "pass(word)?|secret|token|auth|cookie|api[-_]?key|signature|^session(_?token)?$|^otp$|^pin$|^code$",
    "e-?mail|phone|mobile|msisdn|contact|address|street|landmark|^city$|postal|^zip(_?code)?$|^nic(_?(no|number))?$",
    "^(full_?|first_?|last_?|user_?|customer_?|driver_?)?name$",
    "^lat(itude)?$|^(lng|lon|long|longitude)$|location|coords?",
    "forwarded|real-?ip|client-?ip|^ip(_?address)?$|note|instructions|^search$|^q$|^query$",
  ].join("|"),
  "i",
);

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
// Phone numbers: +<country>, 94... or 0... then 8 to 12 more digits, spaces or dashes allowed between.
const PHONE = /(?<![\w.-])(?:\+\d|0|94)(?:[ -]?\d){8,12}(?![\w.])/g;
const BEARER = /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi;
const JWT = /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;
const QUERY_PAIR = /([?&;]|^)([^=&#\s?;]+)=([^&#\s;]*)/g;

const decodeSafe = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

export function scrubString<T>(s: T): T {
  if (typeof s !== "string" || !s) return s;
  return s
    .replace(QUERY_PAIR, (m, sep: string, key: string, value: string) =>
      SENSITIVE_KEY.test(decodeSafe(key)) && value ? `${sep}${key}=${FILTERED}` : m,
    )
    .replace(JWT, FILTERED)
    .replace(BEARER, `$1 ${FILTERED}`)
    .replace(EMAIL, "[email]")
    .replace(PHONE, "[phone]") as T;
}

/** Deep copy with sensitive keys filtered and strings scrubbed; depth-limited so cycles can't hang the page. */
export function scrubValue(value: unknown, depth = 0): unknown {
  if (typeof value === "string") return scrubString(value);
  if (value === null || typeof value !== "object") return value;
  if (depth > 8) return FILTERED;
  if (Array.isArray(value)) return value.map((v) => scrubValue(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) out[k] = SENSITIVE_KEY.test(k) ? FILTERED : scrubValue(v, depth + 1);
  return out;
}

type Obj = Record<string, unknown>;
interface Breadcrumb {
  message?: string;
  data?: Obj;
  [k: string]: unknown;
}
interface ScrubbableEvent {
  message?: string;
  user?: { id?: unknown; [k: string]: unknown };
  request?: Obj;
  extra?: Obj;
  tags?: Obj;
  contexts?: Obj;
  breadcrumbs?: Breadcrumb[];
  exception?: { values?: Array<{ value?: string; stacktrace?: { frames?: Obj[] } & Obj } & Obj> };
  [k: string]: unknown;
}

// Generic in T so the SDK's own event and breadcrumb types pass straight through (they have no index signature).
export function scrubBreadcrumb<T>(crumb: T): T {
  if (!crumb) return crumb;
  const out: Breadcrumb = { ...(crumb as Breadcrumb) };
  if (out.message) out.message = scrubString(out.message);
  if (out.data) out.data = scrubValue(out.data) as Obj;
  return out as T;
}

function scrubRequest(request: Obj): Obj {
  const out: Obj = {};
  for (const [k, v] of Object.entries(request)) {
    if (k === "data" || k === "cookies" || k === "env") continue; // bodies, cookies, client IP
    if (k === "query_string" && typeof v === "string") out[k] = scrubString(`?${v.replace(/^\?/, "")}`).slice(1);
    else out[k] = scrubValue(v);
  }
  return out;
}

const withoutVars = (frame: Obj) => {
  const copy = { ...frame };
  delete copy.vars;
  return copy;
};

/** beforeSend: strip personal data. Stack frames are kept (minus local variables); the React component stack is kept. */
export function scrubEvent<T>(event: T): T {
  if (!event) return event;
  const out: ScrubbableEvent = { ...(event as ScrubbableEvent) };
  if (out.request) out.request = scrubRequest(out.request);
  if (out.user) out.user = out.user.id !== undefined ? { id: out.user.id } : undefined;
  if (out.message) out.message = scrubString(out.message);
  if (out.extra) out.extra = scrubValue(out.extra) as Obj;
  if (out.tags) out.tags = scrubValue(out.tags) as Obj;
  if (out.breadcrumbs) out.breadcrumbs = out.breadcrumbs.map(scrubBreadcrumb);
  if (out.exception?.values) {
    out.exception = {
      ...out.exception,
      values: out.exception.values.map((ex) => ({
        ...ex,
        value: scrubString(ex.value),
        stacktrace: ex.stacktrace?.frames ? { ...ex.stacktrace, frames: ex.stacktrace.frames.map(withoutVars) } : ex.stacktrace,
      })),
    };
  }
  return out as T;
}
