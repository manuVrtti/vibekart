// Decides which app the checks and attack scripts are allowed to test.
// Safety rule: only test apps you own. That means localhost or your own DEPLOY_URL.
import "../../scripts/load-env";

export const SAFETY_RULE =
  "Safety rule: only test apps you own. Running attack scripts against someone else's app is illegal.";

export const BASE_URL = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
export const MOCKS_URL = (process.env.MOCKS_URL || "http://localhost:4000").replace(/\/$/, "");

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

export function isAllowedUrl(url: string) {
  const host = new URL(url).hostname;
  if (LOCAL_HOSTS.includes(host) || host.endsWith(".localhost")) return true;
  const deployUrl = process.env.DEPLOY_URL;
  return !!deployUrl && new URL(deployUrl).hostname === host;
}

// Stops the script if BASE_URL points at an app you don't own.
export function assertSafeTarget() {
  if (!isAllowedUrl(BASE_URL)) {
    console.log(`\n${SAFETY_RULE}`);
    console.log(`BASE_URL is ${BASE_URL}. It must be localhost or your own DEPLOY_URL (set in .env.local).`);
    process.exit(1);
  }
}
