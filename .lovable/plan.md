

## Add Sharvi AI Assistant to the Application

Add a new **Sharvi AI** screen accessible from the sidebar that lets users chat with an AI assistant (powered by Gemini 2.5 Flash via Lovable AI Gateway) to get help, ask questions about plant maintenance, query SAP-related concepts, or get guidance on using the app.

---

### What the user sees

1. **New sidebar entry** — "Sharvi AI" with a Sparkles icon, placed in a new top section called **AI Assistant** (just below Overview) so it's prominent and easy to demo to clients.
2. **Chat screen** at `/sharvi-ai` with:
   - Header banner ("Sharvi AI — Your Plant Maintenance Assistant")
   - Scrollable conversation area with user/assistant message bubbles
   - Markdown rendering for AI responses (bold, lists, code, tables)
   - "Thinking…" typing indicator while waiting
   - Suggested prompt chips on first load (e.g. "How do I create a notification?", "Explain MTBF", "What is a functional location?")
   - Bottom input bar with textarea + Send button (Enter to send, Shift+Enter for newline)
   - "Clear chat" button in the header
3. **Streaming responses** — tokens appear progressively for a fast, conversational feel.
4. **Role access** — visible to all 5 demo roles (Admin, Planner, Production User, Technician, Viewer).

---

### Technical Details

- **Backend**: New Supabase edge function `supabase/functions/sharvi-ai/index.ts` calling Lovable AI Gateway (`https://ai.gateway.lovable.dev/v1/chat/completions`) with model **`google/gemini-2.5-flash`** and `stream: true`. System prompt frames Sharvi as a helpful Plant Maintenance / SAP PM assistant for this app. Handles 429 (rate limit) and 402 (credits) with friendly error messages. CORS enabled.
- **Frontend page**: New `src/pages/SharviAI.tsx` with token-by-token SSE streaming using the recommended `streamChat` pattern (line-by-line SSE parsing, partial-JSON safety, final flush).
- **Markdown**: Add `react-markdown` for rendering assistant replies.
- **Routing**: Register `/sharvi-ai` in `src/App.tsx` and add `/sharvi-ai` to all role allow-lists in `src/lib/roles.ts`.
- **Sidebar**: Add a new "AI Assistant" section in `src/components/layout/AppSidebar.tsx` with the Sharvi AI item using the `Sparkles` lucide icon.
- **Conversation state**: kept in component state only (no persistence) — fits the demo flow. Cleared on page leave or via the Clear button.
- **No new secrets**: `LOVABLE_API_KEY` is auto-provisioned by Lovable Cloud.

```text
Sidebar
 ├── Overview
 ├── AI Assistant   ← NEW
 │    └── Sharvi AI → /sharvi-ai
 ├── Operations
 └── ...

/sharvi-ai page
 ├── Header (title + Clear chat)
 ├── Suggested prompts (first load)
 ├── Chat history (markdown, streaming)
 └── Input bar (textarea + Send)
```

