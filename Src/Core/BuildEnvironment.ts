// Responsibility: classifies where the app is running (dev server, local build or deployed site).

/** Where the running copy of the app comes from. */
export type EnvironmentKind = "dev" | "local" | "online";

/** Facts used to classify the environment. */
export interface EnvironmentFacts {
  /** True for a Vite dev-server build (build-time flag). */
  isDev: boolean;
  /** `location.hostname`. */
  hostname: string;
  /** `location.protocol`. */
  protocol: string;
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1", "0.0.0.0"]);

/**
 * Classifies the running copy: a dev-server build is "dev"; a production build opened from this machine
 * (localhost, a LAN address or a file) is "local"; anything else is the deployed "online" site.
 */
export function classifyEnvironment(facts: EnvironmentFacts): EnvironmentKind {
  if (facts.isDev) return "dev";
  const host = facts.hostname.toLowerCase();
  const isLan = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) || host.endsWith(".local");
  if (facts.protocol === "file:" || LOCAL_HOSTS.has(host) || isLan) return "local";
  return "online";
}

/** Prefix added to the page title so tabs of different environments can be told apart; empty for the online site. */
export function titlePrefix(kind: EnvironmentKind): string {
  return kind === "dev" ? "[DEV] " : kind === "local" ? "[LOCAL] " : "";
}
