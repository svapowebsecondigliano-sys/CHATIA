# ComparaSvapo AI — build log

Stack: template managed (Bun/Vite/React/Hono/Drizzle). Solo web. Porta 4200.

## Decisioni
- Catalogo (prodotti/articoli): SOLA LETTURA da Turso ComparaSvapo via `src/api/catalog` (SELECT-only + cache 5min).
  Credenziali non fornite → fallback dati demo (`catalog/demo.ts`) con la stessa forma. Env: CATALOG_DATABASE_URL / CATALOG_DATABASE_AUTH_TOKEN.
- Prezzi offuscati: `decodePrice()` accetta numeri plausibili, altrimenti null + hook salt (CATALOG_PRICE_SALT).
- DB proprio: conversations, messages, tickets, kb_articles, faqs, tool_events.
- Admin: password singola in env ADMIN_PASSWORD, header x-admin-password + middleware oRPC.
- AI: gateway template, modello anthropic/claude-sonnet-4.6, 6 tool, tool-calling + conoscenza generale.
- Design: #0A0B0D / #16181D / accent #6D5EF8→#4C7DFF, Poppins, zero verde (design.md).

## Fatto
- [x] app_init + deps (ai, dedent, @ai-sdk/react, motion)
- [x] design.md
- [x] schema.ts (6 tabelle)
- [x] catalog: client, types, demo, queries, index
- [x] agent: gateway, log, tools (catalog-tools, support-tools), index
- [x] routes/chat.ts

## Da fare
- [ ] routes/admin.ts (auth, stats, conversazioni, ticket, kb, faq)
- [ ] api/index.ts: router + POST /api/agent/messages (stream)
- [ ] seed KB/FAQ demo
- [ ] db:push
- [ ] web: theme styles.css + Poppins + index.html
- [ ] pagine: / (chat full), /widget (embed), /admin
- [ ] public/widget.js loader + /embed pagina istruzioni
- [ ] build + dev server + deliver
