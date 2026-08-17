import { auth, defineMcp } from "@lovable.dev/mcp-js";
import searchProperties from "./tools/search-properties";
import getProperty from "./tools/get-property";
import listEstates from "./tools/list-estates";
import listMyBookings from "./tools/list-my-bookings";
import requestViewing from "./tools/request-viewing";

// The OAuth issuer must be the direct Supabase host; the project ref is the only
// value that survives publish unchanged.
const projectRef = import.meta.env['VITE_SUPABASE_PROJECT_ID'] ?? "project-ref-unset";

export default defineMcp({
  name: "nyeri-home-finder",
  title: "Nyeri Home Finder",
  version: "0.1.0",
  instructions:
    "Tools for Nyeri Home Finder, a rental listing platform for Nyeri County, Kenya. Use `list_estates` to discover estates, `search_properties` to find verified listings by estate, house type, bedrooms and rent, `get_property` for full details, `request_viewing` to book a viewing for the signed-in user, and `list_my_bookings` to review their requests. All amounts are in Kenyan Shillings (KES).",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listEstates, searchProperties, getProperty, requestViewing, listMyBookings],
});
