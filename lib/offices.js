// Turns the admin's "Offices" box into a list: one office per line, written as
// "Office name: full address". A line without a name becomes an address-only entry. Pure.
export function parseOffices(text) {
  return (text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^([^:]{1,80}):\s*(.+)$/);
      return match ? { name: match[1].trim(), address: match[2].trim() } : { name: "", address: line };
    });
}
