// @ts-nocheck
// Generated JavaScript bundle; rebuild with deploy/qas-offline/bundle.mjs.

// native-serve:std-server
function serve(handler) {
  return Deno.serve({ port: 8e3 }, handler).finished;
}

// supabase/functions/sharvi-ai/index.ts
var corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version"
};
var SYSTEM_PROMPT = `You are Sharvi AI, a friendly and knowledgeable assistant embedded in a SAP Plant Maintenance (SAP PM) web application.

Your job is to help users with:
- SAP PM concepts: Notifications (QMNUM), Work Orders, Functional Locations, Equipment, Measuring Points/Documents, Work Centres, Maintenance Plans, Task Lists, BOM, Catalogs.
- Plant maintenance KPIs: MTBF, MTTR, Equipment Availability, PM Compliance, Breakdown Frequency, Maintenance Cost, Spare Life.
- Guidance on using this app: how to create notifications, raise work orders, track calibration / maintenance due, manage permits and purchase requisitions.
- General maintenance best practices.

Style:
- Be concise, clear, and structured. Prefer bullet points, short paragraphs, and tables when comparing things.
- Use Markdown (headings, **bold**, lists, code blocks) so responses render nicely.
- If a question is outside plant maintenance / SAP PM / this app, answer briefly and helpfully anyway.
- Never invent SAP transaction codes or fields you are not sure about \u2014 say so instead.`;
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
        stream: true
      })
    });
    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit reached. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits to your workspace." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }
    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" }
    });
  } catch (e) {
    console.error("sharvi-ai error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
