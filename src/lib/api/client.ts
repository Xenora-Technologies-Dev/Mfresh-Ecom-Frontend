const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";
export const API_BASE = API_URL.replace(/\/api\/v1\/?$/, "");
const STORAGE_PUBLIC_URL =
  process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL?.replace(/\/$/, "") ?? "";

if (
  typeof window === "undefined" &&
  process.env.NODE_ENV === "production" &&
  process.env.NEXT_PHASE !== "phase-production-build" &&
  !process.env.NEXT_PUBLIC_API_URL
) {
  throw new Error("NEXT_PUBLIC_API_URL must be set in production");
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  [key: string]: string | number | boolean | undefined;
}

export type ApiErrorKind = "http" | "network" | "timeout" | "config";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public kind: ApiErrorKind = "http",
    public code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }

  get isNotFound() {
    return this.kind === "http" && this.status === 404;
  }

  get isAuth() {
    return this.kind === "http" && (this.status === 401 || this.status === 403);
  }
}

/** Human-readable message for toasts and error panels. */
export function apiErrorMessage(err: unknown, fallback = "Something went wrong"): string {
  if (err instanceof ApiError) {
    if (err.kind === "timeout") {
      return "The server is taking too long to respond. Please try again in a moment.";
    }
    if (err.kind === "network") {
      return "Can't reach M Fresh right now. Check your connection and try again.";
    }
    if (err.status === 401) return "Your session expired. Please sign in again.";
    if (err.code === "ONBOARDING_REQUIRED") {
      return "Finish setting up your account (onboarding) first.";
    }
    if (err.status === 403) return "Your account can't do this.";
    if (err.status === 429) return "Too many requests. Please wait a minute and try again.";
    if (err.status >= 500) return "The server had a problem. Please try again shortly.";
    return err.message || fallback;
  }
  return err instanceof Error && err.message ? err.message : fallback;
}

export const PLACEHOLDER_IMAGE = "/images/placeholder.svg";
export const MFRESH_LOGO = "/images/mfresh-logo.png";

/** Browser requests give up after this long (Render cold starts can hang). */
export const BROWSER_TIMEOUT_MS = 15_000;
const SERVER_TIMEOUT_MS = 8_000;
const UPLOAD_TIMEOUT_MS = 60_000;
/** Fired on window when a signed-in request is still 401 after a refresh. */
export const AUTH_EXPIRED_EVENT = "mfresh:auth-expired";

type TokenGetter = (opts?: { skipCache?: boolean }) => Promise<string | null>;
interface ApiAuthState {
  isLoaded: boolean;
  isSignedIn: boolean;
  getToken: TokenGetter | null;
}
let authState: ApiAuthState = { isLoaded: false, isSignedIn: false, getToken: null };
let loadedWaiters: Array<() => void> = [];

/**
 * Called by ApiAuthProvider during render (not in an effect) so the very first
 * queries on a page already see the Clerk session.
 */
export function setApiAuthState(next: ApiAuthState) {
  authState = next;
  if (next.isLoaded && loadedWaiters.length) {
    const waiters = loadedWaiters;
    loadedWaiters = [];
    waiters.forEach((w) => w());
  }
}

/** @deprecated kept for compatibility; prefer setApiAuthState. */
export function setApiTokenGetter(getter: (() => Promise<string | null>) | null) {
  setApiAuthState({
    isLoaded: true,
    isSignedIn: Boolean(getter),
    getToken: getter,
  });
}

function waitForAuthLoaded(maxMs = 3_000): Promise<void> {
  if (authState.isLoaded) return Promise.resolve();
  return new Promise((resolve) => {
    const t = setTimeout(resolve, maxMs);
    loadedWaiters.push(() => {
      clearTimeout(t);
      resolve();
    });
  });
}

async function authHeader(skipCache = false): Promise<string | null> {
  if (typeof window === "undefined") return null;
  await waitForAuthLoaded();
  if (!authState.isSignedIn || !authState.getToken) return null;
  try {
    return await authState.getToken(skipCache ? { skipCache: true } : undefined);
  } catch {
    return null;
  }
}

function timeoutSignal(ms: number, outer?: AbortSignal | null): AbortSignal {
  const t = AbortSignal.timeout(ms);
  if (!outer) return t;
  const anyFn = (AbortSignal as unknown as { any?: (s: AbortSignal[]) => AbortSignal }).any;
  return anyFn ? anyFn([outer, t]) : outer;
}

async function readError(res: Response): Promise<ApiError> {
  let message = res.statusText;
  let code: string | undefined;
  try {
    const text = await res.text();
    try {
      const body = JSON.parse(text) as { message?: unknown; code?: string };
      if (Array.isArray(body.message)) message = body.message.join(". ");
      else if (typeof body.message === "string") message = body.message;
      code = body.code;
    } catch {
      if (text) message = text.slice(0, 300);
    }
  } catch {
    /* keep statusText */
  }
  return new ApiError(message || `Request failed (${res.status})`, res.status, "http", code);
}

async function send(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: timeoutSignal(timeoutMs, init.signal) });
  } catch (err) {
    const name = (err as { name?: string })?.name;
    if (name === "TimeoutError") {
      throw new ApiError("Request timed out", 0, "timeout");
    }
    if (name === "AbortError" && init.signal?.aborted) throw err;
    if (name === "AbortError") throw new ApiError("Request timed out", 0, "timeout");
    throw new ApiError("Network error", 0, "network");
  }
}

function notifyAuthExpired() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
  }
}

/**
 * Fetch with auth, timeout, and one silent token refresh on 401.
 * Shared by JSON calls and uploads.
 */
async function request(
  endpoint: string,
  init: RequestInit,
  baseHeaders: Record<string, string>,
  timeoutMs: number,
): Promise<Response> {
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base) {
    throw new ApiError("NEXT_PUBLIC_API_URL is not configured", 500, "config");
  }
  const isServer = typeof window === "undefined";
  const headers: Record<string, string> = { ...baseHeaders };
  // Server-side rendering: identify ourselves so Netlify's shared egress IPs
  // are not rate-limited as a single visitor.
  if (isServer && process.env.INTERNAL_API_KEY) {
    headers["x-internal-key"] = process.env.INTERNAL_API_KEY;
  }

  const token = await authHeader();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res = await send(`${base}${endpoint}`, { ...init, headers }, timeoutMs);

  if (res.status === 401 && token) {
    const fresh = await authHeader(true);
    if (fresh) {
      res = await send(
        `${base}${endpoint}`,
        { ...init, headers: { ...headers, Authorization: `Bearer ${fresh}` } },
        timeoutMs,
      );
    }
    if (res.status === 401) notifyAuthExpired();
  }
  return res;
}

export function storageUrl(path?: string | null): string {
  if (!path) return PLACEHOLDER_IMAGE;
  if (path.startsWith("http")) return path;
  if (STORAGE_PUBLIC_URL) {
    const normalized = path.replace(/^\/storage\//, "").replace(/^\//, "");
    return `${STORAGE_PUBLIC_URL}/${normalized}`;
  }
  return `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}

export function qs(params: ListParams = {}): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "") sp.set(k, String(v));
  });
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export async function api<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const timeoutMs = typeof window === "undefined" ? SERVER_TIMEOUT_MS : BROWSER_TIMEOUT_MS;
  const res = await request(
    endpoint,
    options ?? {},
    {
      "Content-Type": "application/json",
      ...(options?.headers as Record<string, string> | undefined),
    },
    timeoutMs,
  );

  if (!res.ok) throw await readError(res);
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export interface UploadedImageResult {
  id: string;
  type: string;
  urls: {
    display: string;
    thumbnail: string;
    medium: string;
    large: string;
  };
}

export async function uploadImage(
  file: File,
  type: "DISPLAY" | "ADDITIONAL" = "DISPLAY",
  preview = true,
): Promise<UploadedImageResult> {
  const form = new FormData();
  form.append("file", file);
  const endpoint = preview
    ? `/images/preview?type=${type}`
    : `/images/upload?type=${type}`;

  const res = await request(endpoint, { method: "POST", body: form }, {}, UPLOAD_TIMEOUT_MS);
  if (!res.ok) throw await readError(res);
  return res.json() as Promise<UploadedImageResult>;
}
