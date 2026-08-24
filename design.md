# ComparaSvapo AI — Design System

Dark, tecnico, premium. L'opposto visivo del sito principale (light/orange): questo è il "prodotto AI".

## Colori

| Token | Hex | Uso |
|---|---|---|
| `--bg` | `#0A0B0D` | fondo app, chat full |
| `--surface` | `#16181D` | card, bolle assistente, sidebar admin, header |
| `--surface-2` | `#1E2128` | hover, input, tab attive |
| `--border` | `rgba(255,255,255,0.08)` | bordi hairline |
| `--border-strong` | `rgba(255,255,255,0.14)` | bordi focus/attivi |
| `--text` | `#F5F6F8` | testo primario |
| `--muted` | `#8A8F9C` | testo secondario, label |
| `--accent-from` | `#6D5EF8` | inizio gradiente viola |
| `--accent-to` | `#4C7DFF` | fine gradiente blu |
| `--accent` | `#5C6DFA` | accent piatto (bordi, icone, focus ring) |
| `--danger` | `#FF4D5E` | errori, priorità alta |
| `--warn` | `#FFB020` | attesa, priorità media |

**Zero verde.** Stati positivi/conferme usano l'accent viola-blu, non il verde. Nessun `emerald`, `green`, `teal`, `lime` in tutto il codice.

Gradiente firma: `linear-gradient(135deg, #6D5EF8 0%, #4C7DFF 100%)` — usato per: bottone invio, avatar assistente, badge attivi, barra superiore widget, KPI admin. Mai come fondo di pagina intera.

Glow: `box-shadow: 0 0 0 1px rgba(108,94,248,.35), 0 8px 40px -12px rgba(76,125,255,.45)` sugli elementi interattivi primari.

## Tipografia

Poppins (400/500/600/700), caricato da Google Fonts.
- Display / titoli sezione: 600–700, tracking `-0.02em`
- Body / messaggi chat: 400, `line-height: 1.65`
- Label, meta, timestamp: 500, `11–12px`, `uppercase`, `tracking: 0.08em`, colore `--muted`
- Numeri KPI: 700, `tabular-nums`

## Layout

- Chat full: colonna centrata max `820px`, header sticky trasparente con blur, composer sticky in basso con bordo luminoso al focus.
- Widget: `380×620` di default, launcher FAB 56px in basso a destra, header con gradiente, radius 20px, ombra profonda.
- Admin: sidebar fissa 240px su `--surface`, contenuto su `--bg`, tabelle a righe hairline, drawer laterale per il dettaglio.
- Radius: 12px (input/bottoni), 16px (card), 20px (bolle chat e widget), 999px (pill).
- Spaziatura su scala 4px, densità controllata: chat generosa, admin compatta.

## Componenti chat

- Bolla utente: `--surface-2`, allineata a destra, radius 20px con angolo basso-destro 6px.
- Bolla assistente: fondo trasparente su `--bg` con bordo hairline, avatar gradiente 28px.
- Tool card: card `--surface` con bordo hairline, label uppercase del tool + icona, contenuto compatto (prodotti, prezzi, articoli, ticket).
- Product card: immagine 56px, brand uppercase muted, modello 600, prezzo migliore in accent, chip specs.
- Typing indicator: tre dot in gradiente con pulse sfasato.

## Motion

Un solo ingresso orchestrato per schermata (stagger 40ms, `translateY(8px)` → 0, 240ms `ease-out`) con Motion. I messaggi entrano con fade+rise. Nessuna micro-animazione decorativa sparsa.

## Anti-pattern vietati

Gradienti viola su bianco, griglie di card tutte uguali, verde in qualsiasi forma, Inter/Roboto/Space Grotesk, emoji nelle UI di sistema.
