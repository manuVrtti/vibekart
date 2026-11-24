// Small text helpers.

// Tidies a product name before saving: removes characters that can break
// invoices, search and receipt printers, and squeezes extra spaces.
export function cleanName(name: string) {
  return name
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
