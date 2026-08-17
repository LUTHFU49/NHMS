export function formatKES(amount: number | string | null | undefined): string {
  const n = typeof amount === "string" ? parseFloat(amount) : (amount ?? 0);
  if (!isFinite(n)) return "KES 0";
  return "KES " + Math.round(n).toLocaleString("en-KE");
}

export const HOUSE_TYPE_LABELS: Record<string, string> = {
  bedsitter: "Bedsitter",
  single_room: "Single Room",
  studio: "Studio",
  one_bedroom: "1 Bedroom",
  two_bedroom: "2 Bedroom",
  three_bedroom: "3 Bedroom",
  four_bedroom_plus: "4+ Bedroom",
  maisonette: "Maisonette",
  bungalow: "Bungalow",
  other: "Other",
};

export const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  regional_admin: "Regional Admin",
  landlord: "Landlord",
  house_hunter: "House Hunter",
  tenant: "Tenant",
  auditor: "Auditor",
};
