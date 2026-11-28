// Feature flags: switch features on and off without changing code everywhere.
const FLAGS: Record<string, { enabled: boolean; description: string }> = {
  "new-checkout": { enabled: true, description: "One-page checkout with saved addresses first" },
};

export function isFeatureEnabled(flag: string, userId: number) {
  return FLAGS[flag]?.enabled === true && userId > 0;
}
