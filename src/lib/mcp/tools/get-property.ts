import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, notAuthenticated } from "../supabase";

export default defineTool({
  name: "get_property",
  title: "Get property details",
  description: "Fetch full details for one listing by its id (UUID) or its house code, e.g. NYE-RURINGU-4821.",
  inputSchema: {
    id: z.string().optional().describe("Property UUID."),
    house_code: z.string().optional().describe("Public house code, e.g. NYE-RURINGU-4821."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ id, house_code }, ctx) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    if (!id && !house_code)
      return { content: [{ type: "text", text: "Provide either id or house_code." }], isError: true };

    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("properties")
      .select(
        "id,house_code,title,description,house_type,bedrooms,bathrooms,rent_kes,deposit_kes,service_charge_kes,status,verification_status,has_water:water_reliability,has_electricity,has_internet,has_parking,security_features,lat,lng,cover_image_url,estates(name,slug,county)",
      )
      .is("deleted_at", null)
      .limit(1);
    query = id ? query.eq("id", id) : query.eq("house_code", house_code!);

    const { data, error } = await query.maybeSingle();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    if (!data) return { content: [{ type: "text", text: "No listing found (or it is not visible to you)." }] };

    return {
      content: [{ type: "text", text: JSON.stringify(data) }],
      structuredContent: { property: data },
    };
  },
});
