import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, notAuthenticated } from "../supabase";

export default defineTool({
  name: "request_viewing",
  title: "Request a viewing",
  description:
    "Create a viewing request for a listing on behalf of the signed-in user. Requires the property id and a contact phone number.",
  inputSchema: {
    property_id: z.string().describe("Property UUID to request a viewing for."),
    contact_phone: z.string().describe("Kenyan phone number the landlord can reach, e.g. 0712345678."),
    message: z.string().optional().describe("Optional note for the landlord."),
    scheduled_at: z.string().optional().describe("Optional preferred date/time as an ISO 8601 timestamp."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    const userId = ctx.getUserId();
    if (!userId) return notAuthenticated();

    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("bookings")
      .insert({
        property_id: input.property_id,
        requester_id: userId,
        contact_phone: input.contact_phone,
        message: input.message ?? null,
        scheduled_at: input.scheduled_at ?? null,
      })
      .select("id,status,created_at")
      .maybeSingle();

    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: `Viewing request created: ${JSON.stringify(data)}` }],
      structuredContent: { booking: data },
    };
  },
});
