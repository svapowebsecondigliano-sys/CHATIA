/**
 * Seed della knowledge base e delle FAQ (contenuti di servizio ComparaSvapo).
 * Esegui: bun --env-file=../../.env src/api/database/seed.ts  (da packages/web)
 * Idempotente: salta i record già presenti.
 */
import { db } from "./index";
import { faqs, kbArticles } from "./schema";

const kb = [
  {
    slug: "come-funziona-comparasvapo",
    title: "Come funziona il comparatore ComparaSvapo",
    category: "servizio",
    keywords: "comparatore, come funziona, prezzi, store, confronto, aggiornamento",
    content: `ComparaSvapo confronta i prezzi delle sigarette elettroniche e dei kit vape negli store italiani.
Per ogni dispositivo mostriamo la scheda tecnica completa e l'elenco dei negozi con il prezzo aggiornato.
I prezzi vengono aggiornati periodicamente dai listini degli store partner: possono variare rispetto al momento dell'acquisto, quindi il prezzo definitivo è sempre quello sul sito del negozio.
ComparaSvapo non vende direttamente: l'acquisto avviene sullo store scelto. Il servizio è gratuito per l'utente.`,
  },
  {
    slug: "svapoweb-negozio-partner",
    title: "SvapoWeb Shop — negozio partner",
    category: "servizio",
    keywords: "svapoweb, partner, whatsapp, prezzo, negozio, secondigliano",
    content: `SvapoWeb Shop è il negozio partner di ComparaSvapo e compare come primo store nella sezione "Confronto Prezzi Store" di ogni scheda prodotto.
Il prezzo di SvapoWeb si richiede direttamente su WhatsApp: https://wa.me/message/A7FAFGP4XFHHI1
Su WhatsApp si possono chiedere disponibilità, prezzo riservato, bundle liquidi + device e assistenza post-vendita.`,
  },
  {
    slug: "spedizioni-e-tempi",
    title: "Spedizioni e tempi di consegna",
    category: "acquisto",
    keywords: "spedizione, consegna, corriere, tempi, costi, tracking",
    content: `Le spedizioni sono gestite dallo store presso cui si acquista, non da ComparaSvapo.
Tempi indicativi degli store italiani presenti nel comparatore: 24-72 ore lavorative dalla conferma dell'ordine.
Molti store offrono spedizione gratuita sopra una soglia di spesa (in genere 39-59 euro).
Per problemi su un ordine (ritardi, pacco danneggiato, tracking fermo) va contattata l'assistenza dello store che ha emesso l'ordine. Se non si ottiene risposta, apriamo un ticket per segnalare il partner.`,
  },
  {
    slug: "resi-e-garanzia",
    title: "Resi, diritto di recesso e garanzia",
    category: "acquisto",
    keywords: "reso, recesso, garanzia, difetto, rimborso, 14 giorni, 24 mesi",
    content: `Diritto di recesso: 14 giorni dalla consegna per gli acquisti online, sul device integro e non usato. La procedura si apre presso lo store venditore.
Garanzia legale: 24 mesi sui difetti di conformità per i consumatori. Le resistenze e le parti di consumo sono escluse perché soggette a usura.
Batterie: i difetti di fabbrica sono coperti, i danni da uso improprio (caduta, contatto con acqua su device non water resistant, caricatori non originali) non lo sono.
ComparaSvapo non gestisce i resi: possiamo però aiutare a individuare il canale corretto dello store e aprire un ticket di segnalazione.`,
  },
  {
    slug: "programma-partner-store",
    title: "Programma partner per gli store",
    category: "partner",
    keywords: "partner, store, negozio, piani, premium, top partner, listino, xml, csv",
    content: `Gli store possono entrare nel comparatore con tre piani:
- Free (0 euro): presenza base nel confronto prezzi.
- Premium (49 euro/mese): posizionamento prioritario, badge partner, statistiche sui click.
- Top Partner (99 euro/mese): massima visibilità, primo posto nel confronto, banner e reportistica completa.
L'onboarding richiede partita IVA, listino aggiornabile (XML o CSV) e i dati di contatto commerciale. Le richieste si inviano dalla pagina /partner del sito.`,
  },
  {
    slug: "normativa-nicotina-italia",
    title: "Normativa italiana su nicotina e liquidi",
    category: "normativa",
    keywords: "normativa, legge, nicotina, 20mg, 10ml, minori, tpd, accise",
    content: `In Italia, secondo la TPD, i liquidi con nicotina si vendono in flaconi fino a 10ml con concentrazione massima 20mg/ml. I serbatoi dei device pre-riempibili non superano i 2ml.
La vendita è vietata ai minori di 18 anni.
Le basi neutre e gli aromi concentrati seguono regole diverse dai liquidi pronti.
ComparaSvapo non vende liquidi né nicotina: confronta hardware e segnala gli store che rispettano la normativa.`,
  },
  {
    slug: "assistenza-e-ticket",
    title: "Come funziona l'assistenza ComparaSvapo",
    category: "servizio",
    keywords: "assistenza, ticket, supporto, contatti, email, umano",
    content: `L'assistente AI risponde su prodotti, prezzi, guide e funzionamento del servizio.
Quando serve un intervento umano (segnalazione prezzo errato, problema con uno store, richieste commerciali, dati sbagliati su una scheda) apriamo un ticket: servono nome, email e descrizione del problema.
I ticket vengono lavorati dal team ComparaSvapo, di norma entro 24 ore lavorative, con risposta all'email indicata.`,
  },
  {
    slug: "prezzo-errato-o-non-disponibile",
    title: "Prezzo errato o non disponibile su una scheda",
    category: "servizio",
    keywords: "prezzo errato, non disponibile, aggiornamento, segnalazione, sbagliato",
    content: `I prezzi arrivano dai listini degli store e vengono aggiornati periodicamente: può capitare uno scostamento tra il prezzo mostrato e quello sullo store.
Se un prezzo risulta errato o il prodotto non è più disponibile, la segnalazione va inoltrata al team con un ticket indicando device, store e prezzo visto.
Per SvapoWeb Shop il prezzo non è pubblicato per scelta: si richiede su WhatsApp.`,
  },
];

const faqRows = [
  {
    question: "Qual è la migliore sigaretta elettronica per iniziare?",
    answer:
      "Per il passaggio dalla sigaretta tradizionale servono un tiro di guancia (MTL) e resistenze da 0.8-1.2 ohm. Le pod compatte con batteria intorno ai 1000mAh sono la scelta più semplice: nessuna impostazione, autonomia per la giornata, costi contenuti. Chiedi all'assistente un consiglio con il tuo budget e trovi i modelli con i prezzi aggiornati.",
    category: "prodotti",
    position: 1,
  },
  {
    question: "ComparaSvapo vende direttamente i prodotti?",
    answer:
      "No. ComparaSvapo confronta prezzi e specifiche: l'acquisto si conclude sullo store scelto. Il servizio è gratuito e non applica sovrapprezzi.",
    category: "servizio",
    position: 2,
  },
  {
    question: "Ogni quanto vanno cambiate le resistenze?",
    answer:
      "In media ogni 7-15 giorni, molto dipende dal liquido: i liquidi dolci e molto aromatizzati incrostano il cotone più rapidamente. I segnali per cambiarla sono gusto di bruciato, resa aromatica calante e gorgoglio persistente.",
    category: "manutenzione",
    position: 3,
  },
  {
    question: "I prezzi mostrati sono sempre aggiornati?",
    answer:
      "I prezzi vengono aggiornati periodicamente dai listini degli store. Possono variare: il prezzo valido per l'acquisto è quello sul sito del negozio. Se trovi uno scostamento importante, segnalalo e apriamo un ticket.",
    category: "servizio",
    position: 4,
  },
  {
    question: "Come richiedo il prezzo di SvapoWeb Shop?",
    answer:
      "SvapoWeb Shop è il negozio partner e il prezzo si richiede su WhatsApp: https://wa.me/message/A7FAFGP4XFHHI1. Puoi chiedere disponibilità, prezzo riservato e bundle device + liquidi.",
    category: "servizio",
    position: 5,
  },
  {
    question: "Posso parlare con una persona invece dell'AI?",
    answer:
      "Sì. Chiedi assistenza umana: raccolgo nome, email e descrizione del problema e apro un ticket per il team ComparaSvapo, che risponde di norma entro 24 ore lavorative.",
    category: "assistenza",
    position: 6,
  },
];

async function main() {
  const existingKb = await db.select({ slug: kbArticles.slug }).from(kbArticles);
  const kbSlugs = new Set(existingKb.map((r) => r.slug));
  const kbToInsert = kb.filter((k) => !kbSlugs.has(k.slug));
  if (kbToInsert.length) await db.insert(kbArticles).values(kbToInsert);

  const existingFaq = await db.select({ question: faqs.question }).from(faqs);
  const faqSet = new Set(existingFaq.map((r) => r.question));
  const faqToInsert = faqRows.filter((f) => !faqSet.has(f.question));
  if (faqToInsert.length) await db.insert(faqs).values(faqToInsert);

  console.log(`seed: +${kbToInsert.length} articoli KB, +${faqToInsert.length} FAQ`);
}

await main();
