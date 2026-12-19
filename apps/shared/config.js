/* =============================================================
   ZENTRALE KONFIGURATION – Projekt Digital Service
   -------------------------------------------------------------
   HIER trägst du deine Firmendaten, die GENEHMIGTEN
   Affiliate-Links und das ANGEBOT DES TAGES ein. Alle Apps
   lesen aus dieser einen Datei. Was in [ECKIGEN KLAMMERN]
   steht, ist Platzhalter.
   ============================================================= */

window.DS_CONFIG = {

  /* ---- 0. VERSION (bei jeder Änderung hochzählen) ---- */
  version: "2.1.2 · 19.12.2026",

  /* ---- 1. FIRMENDATEN (für Impressum) ---- */
  firma: {
    name:     "Luxfox Limited",
    adresse:  "Unit 1603, 16/F, The L. Plaza, 367–375 Queen's Road Central, Sheung Wan, Hong Kong",
    register: "Business Registration No. 80579643 (Hong Kong)",
    email:    "info@luxfox.net"
  },

  /* ---- 2. AFFILIATE-LINKS ----
     status: "live"  = Link ist genehmigt und eingetragen
     status: "offen" = Anfrage läuft, Link folgt
     Bei "offen" wird der Button dezent deaktiviert. */
  affiliate: {
    wise:        { status: "offen", url: "" }, // Partnerize hat Wise am 18.12.2026 abgelehnt, alter Link camref:1011l5INfp zeigt „Invalid Link“
    safetywing:  { status: "live", url: "https://safetywing.com/?referenceID=26557404&utm_source=26557404&utm_medium=Ambassador" },
    airalo:      { status: "offen", url: "[AIRALO-LINK]" },
    nordvpn:     { status: "live", url: "https://go.nordvpn.net/aff_c?offer_id=15&aff_id=152036" },
    pacificprime:{ status: "offen", url: "[PACIFIC-PRIME-LINK]" },
    grab:        { status: "offen", url: "[GRAB-LINK]" },
    visaagentur: { status: "offen", url: "[SIAM-LEGAL-REFERRAL-LINK]" },
    saily:       { status: "live", url: "https://go.saily.site/aff_c?offer_id=101&aff_id=15794" },
    twelvego:    { status: "offen", url: "[12GO-AGENT-LINK]" },
    klook:       { status: "offen", url: "[KLOOK-LINK]" },
    getyourguide:{ status: "offen", url: "[GETYOURGUIDE-LINK]" },
    careconcept: { status: "live", url: "https://www.care-concept.de/krankenversicherung/vergleich/reiseversicherung.php?vmnr=9020370083" }, // Tippgeber-Vertrag aktiv seit 15.12.2026, Link aus Partnerseite „Direkte Kooperation“
    agoda:       { status: "offen", url: "[AGODA-LINK]" },
    lazada:      { status: "offen", url: "[LAZADA-INVOLVE-ASIA-LINK]" },
    shopee:      { status: "offen", url: "[SHOPEE-LINK]" },
    foodpanda:   { status: "offen", url: "[FOODPANDA-LINK]" },
    adsenseId:   "ca-pub-6577595255227351"
  },

  /* ---- WERBUNG (AdSense) in den Apps ----
     Grundeinstellung A = Tools bleiben SAUBER (keine Anzeigen).
     Nur Apps in "showOnApps" zeigen AdSense. showOnAll:true = überall. */
  ads: { showOnAll: false, showOnApps: ["muehle"] },

  /* ---- 3. ANGEBOT DES TAGES (ersetzt "Smoothie des Tages") ----
     Erscheint automatisch dezent in ALLEN Apps.
     WOCHENPLAN: 0=Sonntag, 1=Montag, … 6=Samstag.
       emoji  = Symbol links
       titel  = fette Zeile
       text   = kleine Zeile darunter
       cta    = Button-/Link-Text
       url    = Ziel-Link  ODER  affKey = Schlüssel aus affiliate (nur wenn "live")
     SPEZIAL: Einträge mit festem Datum (JJJJ-MM-TT) übersteuern den Wochenplan.
     Beispiel: heute mal einen Smoothie, morgen eine Software – einfach hier ändern,
     gilt sofort in allen Apps. */
  angebot: {
    aktiv: true,
    wochenplan: {
      1: { emoji:"📱", titel:"Mobiles Internet in Thailand", text:"eSIM statt SIM-Karten-Laden – 10 % Rabatt mit Code special10.", cta:"Saily ansehen →", affKey:"saily" },
      2: { emoji:"🛡️", titel:"Sicher surfen in Thailand", text:"Öffentliches WLAN? Mit VPN bist du geschützt.", cta:"NordVPN ansehen →", affKey:"nordvpn" },
      3: { emoji:"✅", titel:"Auswandern ohne Lücken", text:"Die Checkliste für Thailand – Schritt für Schritt abhaken.", cta:"Checkliste öffnen →", url:"auswanderer-checkliste.html" },
      4: { emoji:"🏥", titel:"Krankenversicherung ab 1 Monat", text:"SafetyWing – monatlich kündbar, für Nomaden & Expats.", cta:"Angebot ansehen →", affKey:"safetywing" },
      5: { emoji:"🛂", titel:"Visum im Blick", text:"90-Tage-Meldung und Ablaufdatum nie mehr verpassen.", cta:"Visum-Tracker öffnen →", url:"visum-tracker.html" },
      6: { emoji:"🇩🇪", titel:"Deutsche Adressen in Thailand", text:"Bäcker, Ärzte, Visa-Hilfe – auf einer Karte.", cta:"Karte öffnen →", url:"deutsche-adressen.html" },
      0: { emoji:"🆘", titel:"Schon vorgesorgt?", text:"Die digitale Notfallkarte kann Leben retten – 2 Minuten ausfüllen.", cta:"Notfallkarte öffnen →", url:"notfallkarte.html" }
    },
    spezial: [
      /* Beispiel:
      { datum:"2026-08-01", emoji:"🎉", titel:"Aktion Udon Thani", text:"Eröffnungswoche: Gratis-Topping", cta:"Hinkommen →", url:"https://100blend.com" }
      */
    ]
  },

  /* ---- 3a. PARTNER-TIPPS (dezent, eine kleine Zeile über dem Footer) ----
     Je App höchstens 1–2 Einträge, nur wo es thematisch passt.
     Erscheint nur, wenn der Partner-Link "live" ist. */
  partnerTexte: {
    safetywing: "🏥 Krankenversicherung für Thailand, monatlich kündbar: SafetyWing",
    saily:      "📱 eSIM für Thailand, 10 % Rabatt mit Code special10: Saily",
    nordvpn:    "🛡️ Online-Banking im Hotel- oder Café-WLAN absichern: NordVPN",
    careconcept:"🏥 Auslandskrankenversicherung für Deutsche in Thailand: Care Concept"
  },
  partnerTipps: {
    "auswanderer-checkliste": ["careconcept","safetywing"],
    "visum-tracker":          ["careconcept","safetywing"],
    "roller-versicherung":    ["safetywing"],
    "notfallkarte":           ["safetywing"],
    "medikamenten-uebersetzer":["safetywing"],
    "mietwagen-checkliste":   ["safetywing"],
    "grab-taxi-schaetzer":    ["saily"],
    "thai-zahlen":            ["saily"],
    "gebuehren-vergleich":    ["nordvpn"],
    "wechselkurs-alarm":      ["nordvpn"]
  },

  /* ---- 3b. 100BLEND (Alt-Format, bleibt für Kompatibilität) ---- */
  hundertblend: {
    franchiseLink: "https://100blend.com",
    smoothieDesTages: { name: "Mango Sunrise", emoji: "🥭", preis: "60 THB" }
  },

  /* ---- 4. ANALYTICS (Google Analytics 4) ----
     Sobald du eine GA4-Property hast, hier die Mess-ID eintragen
     (Format G-XXXXXXXXXX) – dann siehst du, welche Apps am
     meisten genutzt werden. Leer = aus. */
  analytics: { gaId: "" },

  /* ---- 5. Standard-Hinweistext für Affiliate-Links ---- */
  affiliateHinweis: "Der Preis bleibt für dich gleich – der Anbieter zahlt mir eine kleine Provision, die hilft, diese App kostenlos zu halten."
};
