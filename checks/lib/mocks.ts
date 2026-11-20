// Reads and flips switches in the mock services (npm run mocks).
import { MOCKS_URL } from "./target";

export async function mockGet(path: string) {
  const res = await fetch(`${MOCKS_URL}/__admin${path}`);
  return res.json();
}

export async function mockPost(path: string, body: unknown = {}) {
  const res = await fetch(`${MOCKS_URL}/__admin${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

// Asks the fake providers whether an API key still works.
export async function keyStillWorks(key: string): Promise<boolean> {
  const result = await mockGet(`/keys/check?key=${encodeURIComponent(key)}`);
  return result.valid === true;
}
