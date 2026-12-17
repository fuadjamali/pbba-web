// The letter shown when a person has no photo, skipping a title such as "Mr" or "Dr".
export function nameInitial(name) {
  return (name || "").replace(/^(mr|mrs|ms|miss|dr|prof)\.?\s+/i, "").charAt(0).toUpperCase();
}
