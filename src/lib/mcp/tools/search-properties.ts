import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, notAuthenticated } from "../supabase";

export default defineTool({
  name: "search_properties",
  title: "Search properties",
  description:
    "Search verified, available rental listings in Nyeri County by estate, house type, bedrooms and monthly rent range (KES).",
  inputSchema: {
    estate: z.string().optional().describe("Estate name or slug, e.g. 'Kingongo' or 'ruringu'."),
    house_type: z
      .string()
      .optional()
      .describe("House type key, e.g. bedsitter, single_room, studio, one_bedroom, two_bedroom."),
    min_rent_kes: z.number().optional().describe("Minimum monthly rent in KES."),
    max_rent_kes: z.number().optional().describe("Maximum monthly rent in KES."),
    min_bedrooms: z.number().optional().describe("Minimum number of bedrooms."),
    limit: z.number().optional().describe("Maximum results to return (default 20, max 50)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    const supabase = supabaseForUser(ctx);
    const limit = Math.min(Math.max(input.limit ?? 20, 1), 50);

    let estateIds: string[] | undefined;
    if (input.estate) {
      const { data: estates, error } = await supabase
        .from("estates")
        .select("id,name,slug")
        .or(`name.ilike.%${input.estate}%,slug.ilike.%${input.estate}%`);
      if (error) return { content: [{ type: "text", text: error.message }], isError: true };
      estateIds = (estates ?? []).map((e) => e.id);
      if (estateIds.length === 0)
        return { content: [{ type: "text", text: `No estate matched "${input.estate}".` }] };
    }

    let query = supabase
      .from("properties")
      .select(
        "id,house_code,title,house_type,bedrooms,bathrooms,rent_kes,deposit_kes,status,verification_status,estate_id,estates(name,slug)",
      )
      .is("deleted_at", null)
      .eq("verification_status", "verified")
      .order("rent_kes", { ascending: true })
      .limit(limit);

    if (estateIds) query = query.in("estate_id", estateIds);
    if (input.house_type) query = query.eq("house_type", input.house_type as never);
    if (typeof input.min_rent_kes === "number") query = query.gte("rent_kes", input.min_rent_kes);
    if (typeof input.max_rent_kes === "number") query = query.lte("rent_kes", input.max_rent_kes);
    if (typeof input.min_bedrooms === "number") query = query.gte("bedrooms", input.min_bedrooms);

    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    return {
      content: [{ type: "text", text: JSON.stringify(data ?? []) }],
      structuredContent: { count: data?.length ?? 0, properties: data ?? [] },
    };
  },
});
