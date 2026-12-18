/* Preis-Kamera: erkennt Preise und Mengen auf Thai-Preisschildern.
   Reine Funktionen, laufen im Browser und in Node (Tests). */
(function (global) {
  'use strict';

  const THAI_ZIFFERN = '๐๑๒๓๔๕๖๗๘๙';

  // Einheiten: Thai-Wort → Grundeinheit. Reihenfolge: lange Wörter zuerst.
  const EINHEITEN = [
    { re: 'กิโลกรัม', e: 'kg', th: 'กิโลกรัม' },
    { re: 'ก\\.\\s?ก\\.?', e: 'kg', th: 'กก.' },
    { re: 'กก\\.?', e: 'kg', th: 'กก.' },
    { re: 'กิโล', e: 'kg', th: 'กิโล' },
    { re: 'โล', e: 'kg', th: 'กิโล' },
    { re: 'kgs?\\b', e: 'kg', th: '' },
    { re: 'ขีด', e: 'ขีด', th: 'ขีด' },
    { re: 'กรัม', e: 'g', th: 'กรัม' },
    { re: 'กร[ัั]?[มบ]', e: 'g', th: 'กรัม' },
    { re: 'กร\\.?', e: 'g', th: 'กรัม' },
    { re: 'ก\\.(?!\\s?ก)', e: 'g', th: 'ก.' },
    { re: '(?:gm|gr|g)\\b', e: 'g', th: '' },
    { re: 'มิลลิลิตร', e: 'ml', th: 'มิลลิลิตร' },
    { re: 'มล\\.?', e: 'ml', th: 'มล.' },
    { re: '(?:ml|cc)\\b', e: 'ml', th: '' },
    { re: 'ซีซี', e: 'ml', th: 'ซีซี' },
    { re: 'ลิตร', e: 'l', th: 'ลิตร' },
    { re: 'ล\\.', e: 'l', th: 'ล.' },
    { re: '(?:l|L|ltr)\\b', e: 'l', th: '' },
    { re: 'ชิ้น', e: 'stk', th: 'ชิ้น' },
    { re: 'ฟอง', e: 'stk', th: 'ฟอง' },
    { re: 'ลูก', e: 'stk', th: 'ลูก' },
    { re: 'ผล', e: 'stk', th: 'ผล' },
    { re: '(?:pcs|pc)\\b', e: 'stk', th: '' },
    { re: 'ขวด', e: 'flasche', th: 'ขวด' },
    { re: 'กล่อง', e: 'packung', th: 'กล่อง' },
    { re: 'ห่อ', e: 'packung', th: 'ห่อ' },
    { re: 'แพ็[คค]', e: 'packung', th: 'แพ็ค' },
    { re: 'ถุง', e: 'beutel', th: 'ถุง' },
    { re: 'กำ', e: 'bund', th: 'กำ' },
    { re: 'มัด', e: 'bund', th: 'มัด' }
  ];
  const EINHEIT_RE = '(' + EINHEITEN.map(x => x.re).join('|') + ')';

  const BEDEUTUNG = {
    kg: { de: 'Kilogramm', en: 'kilogram' }, g: { de: 'Gramm', en: 'gram' },
    'ขีด': { de: '100 Gramm', en: '100 grams' }, ml: { de: 'Milliliter', en: 'millilitre' },
    l: { de: 'Liter', en: 'litre' }, stk: { de: 'Stück', en: 'piece' },
    flasche: { de: 'Flasche', en: 'bottle' }, packung: { de: 'Packung', en: 'pack' },
    beutel: { de: 'Beutel', en: 'bag' }, bund: { de: 'Bund', en: 'bunch' }
  };

  function einheitVon(wort) {
    for (const x of EINHEITEN) if (new RegExp('^' + x.re + '$', 'i').test(wort.trim())) return x;
    for (const x of EINHEITEN) if (new RegExp('^' + x.re, 'i').test(wort.trim())) return x;
    return null;
  }

  // OCR-Text säubern: Thai-Ziffern, typische Verwechsler zwischen Ziffern
  function normal(s) {
    // Kleines ฿ hinter der Zahl liest die Texterkennung oft als Thai-Null "๐" oder als "s" ("69 ๐", "89s") – Peters Test 18.12.2026
    s = String(s).replace(/(\d)\s?๐(?![๐-๙])/g, '$1 ฿');
    s = s.replace(/[๐-๙]/g, c => String(THAI_ZIFFERN.indexOf(c)));
    s = s.replace(/(?<=\d)[oO](?=\d)/g, '0').replace(/(?<=\d)[lI|](?=\d)/g, '1');
    s = s.replace(/[“”"']/g, '').replace(/\s+/g, ' ');
    // Texterkennung trennt Thai oft Zeichen für Zeichen ("ก ร ั ม", "บ า ท") → Leerzeichen zwischen Thai-Zeichen weg (18.12.2026)
    s = s.replace(/([\u0E00-\u0E7F])\s+(?=[\u0E00-\u0E7F])/g, '$1');
    return s;
  }

  // 1,290 → 1290 · 12.50 → 12.5 · 12,50 → 12.5 · 1.290 → 1290
  function wert(ganz, dez) {
    let v = parseFloat(ganz.replace(/[.,]/g, ''));
    if (dez) v += parseFloat('0.' + dez);
    return v;
  }

  const ZAHL = /(\d{1,3}(?:[.,]\d{3})+|\d+)(?:[.,](\d{1,2})(?!\d))?/g;
  const PREIS_VOR = /(?:฿|THB|B|ß|บาท|ร?าคา|ราคาพิเศษ|เพียง|Price|price)\s*:?\s*$/;
  // ".-" / ",-" / "=" nur, wenn keine Ziffer folgt (sonst Telefon 062-302-8485 oder Zeitspanne 10.30-22.00)
  const PREIS_NACH = /^\s*(?:฿|บาท|บา(?!\S)|บ\.|THB|[sSB](?![a-zA-Z])|ß|\.-(?!\s?\d)|-\s*$|,-(?!\s?\d)|\.?=(?!\s?\d))/;

  /* Eine Zeile → Tokens {v, art:'preis'|'menge'|'zahl', stark, einheit, pro, i}
     pro=true: "159 บาท/กก." oder "กิโลละ 50" = Preis für 1 Einheit */
  // Telefonnummern ganz ausblenden (auch mit Leerzeichen: "062 302 8485", "+66 96 296 1811")
  const TELEFON = /(?:\+\s?66|\b0)\d{1,2}[\s.\-\/]{0,2}\d{3}[\s.\-\/]{0,2}\d{3,4}\b/g;

  function zeile(text) {
    const s = normal(text).replace(TELEFON, m => ' '.repeat(m.length)), out = [];
    let m; ZAHL.lastIndex = 0;
    while ((m = ZAHL.exec(s))) {
      const ganz = m[1], dez = m[2];
      if (ganz.replace(/\D/g, '').length > 6) continue;            // Barcode, Telefon
      const v = wert(ganz, dez);
      if (!(v > 0)) continue;
      const vor = s.slice(Math.max(0, m.index - 8), m.index);
      const nach = s.slice(m.index + m[0].length);
      // Teil einer Telefonnummer, Uhrzeit oder Zeitspanne: 062-302-8485 · 10:30 · 10.30-22.00 · 0 2-8485
      if (/\d\s?[-–:]\s?$/.test(vor) || /^\s?[-–:]\s?\d/.test(nach)) continue;
      if (/^\s?(?:น\.|นาฬิกา|โมง|h\b|Uhr|am\b|pm\b)/i.test(nach)) continue;
      const einh = nach.match(new RegExp('^\\s?' + EINHEIT_RE, 'i'));
      const t = { v, i: m.index, len: m[0].length, roh: m[0] };
      if (einh && !PREIS_NACH.test(nach)) {
        t.art = 'menge'; t.einheit = einheitVon(einh[1]);
      } else {
        t.art = 'preis';
        // "59." am Zeilenende = Thai-Preisschreibweise "59.-", Strich von der Texterkennung verschluckt
        const punktEnde = !dez && /^\.\s*$/.test(nach);
        t.stark = PREIS_VOR.test(vor) || PREIS_NACH.test(nach) || punktEnde || !!dez;
        // Preis pro Einheit: "159 บาท/กก." · "159/kg" · "159 บาท ต่อ กก."
        const rest = nach.replace(PREIS_NACH, '');
        const pro = rest.match(new RegExp('^\\s?(?:/|ต่อ)\\s?' + EINHEIT_RE, 'i'));
        if (pro) { t.pro = einheitVon(pro[1]); t.stark = true; }
        // "กิโลละ 50" · "ขีดละ 25"
        const la = vor.match(new RegExp(EINHEIT_RE + '\\s?ละ\\s*$', 'i'));
        if (la) { t.pro = einheitVon(la[1]); t.stark = true; }
        if (/^\s?(?:%|°|€|EUR|ปี|year|ml|cm|mm)/i.test(nach)) continue;   // Prozent, Grad, Euro, Jahr usw.
        if (/[-–]\s?$/.test(vor) && /°/.test(nach)) continue;            // "-30°C"
        if (!t.stark && /^0\d/.test(ganz)) continue;                   // "062" = Vorwahl, kein Preis
        // Großer Preis allein in der Zeile, beginnt mit 8: oft ist das 8 ein falsch gelesenes ฿
        if (!t.stark && /^8\d{2,3}$/.test(ganz) && s.trim() === m[0]) t.alt = parseFloat(ganz.slice(1));
      }
      out.push(t);
    }
    return out;
  }

  function inGrund(menge) {  // → {n, basis:'g'|'ml'|'stk'|...}
    const e = menge.einheit.e, n = menge.v;
    if (e === 'kg') return { n: n * 1000, basis: 'g' };
    if (e === 'g') return { n, basis: 'g' };
    if (e === 'ขีด') return { n: n * 100, basis: 'g' };
    if (e === 'l') return { n: n * 1000, basis: 'ml' };
    if (e === 'ml') return { n, basis: 'ml' };
    return { n, basis: e };
  }

  function rechnePro(thb, grund, kurs) {
    const r = {};
    if (grund.basis === 'g') { r.pro100g = thb / grund.n * 100 / kurs; r.proKg = thb / grund.n * 1000 / kurs; }
    else if (grund.basis === 'ml') { r.pro100ml = thb / grund.n * 100 / kurs; r.proL = thb / grund.n * 1000 / kurs; }
    else if (grund.n > 1) { r.proStk = thb / grund.n / kurs; }
    return r;
  }

  /* zeilen: [{text, bbox}] → Ergebnisse sortiert (stärkste zuerst) + erkannte Thai-Einheitswörter */
  function analysiere(zeilen, kurs) {
    const alle = [], woerter = new Map();
    zeilen.forEach((z, zi) => {
      const toks = zeile(z.text);
      toks.forEach(t => { t.zi = zi; t.bbox = z.bbox; });
      for (const t of toks) {
        const e = t.einheit || t.pro;
        if (e && e.th) woerter.set(e.th, e.e);
      }
      alle.push(...toks);
    });
    const mengen = alle.filter(t => t.art === 'menge');
    const mengenWerte = new Set(mengen.map(t => t.v));
    // ฿-als-8: wenn kein sicherer Preis da ist und die Zeile die größte Schrift hat
    const hoch = z => z && z.bbox ? z.bbox.y1 - z.bbox.y0 : 0;
    const maxH = Math.max(0, ...zeilen.map(hoch));
    for (const t of alle) if (t.alt && !alle.some(u => u.stark) && hoch(zeilen[t.zi]) >= maxH * 0.9) { t.v = t.alt; t.stark = true; t.vermutet = true; }
    // Zahlen, die anderswo als Menge erkannt wurden (z. B. "500" und "500 กรัม"), sind kein Preis
    const preise = alle.filter(t => t.art === 'preis' && t.v >= 1 && t.v <= 100000 && !(!t.stark && mengenWerte.has(t.v)));
    const starke = preise.filter(t => t.stark);
    // Ohne sicheren Preis nur Zahlen in großer Schrift (Kleingedrucktes sind Mengen, Zeiten, Hausnummern)
    const hZ = t => hoch(zeilen[t.zi]);
    // Sichere Preise: nur die in großer Schrift (halb so hoch wie der größte sichere Preis oder mehr)
    const maxS = Math.max(0, ...starke.map(hZ));
    let nutz = starke.length ? starke.filter(t => !maxS || hZ(t) >= maxS * 0.5)
      : preise.filter(t => Number.isInteger(t.v) && t.v >= 10 && t.v <= 9999 && (!maxH || hZ(t) >= maxH * 0.6))
          .sort((a, b) => hZ(b) - hZ(a)).slice(0, 1);
    // doppelte Werte zusammenfassen
    const gesehen = new Set();
    nutz = nutz.filter(t => !gesehen.has(t.v) && gesehen.add(t.v));

    const erg = nutz.map(p => {
      const e = { thb: p.v, eur: p.v / kurs, stark: !!p.stark, vermutet: !!p.vermutet, bbox: p.bbox, roh: p.roh, h: p.bbox ? p.bbox.y1 - p.bbox.y0 : 0 };
      if (p.pro) {
        e.menge = { v: 1, einheit: p.pro };
        Object.assign(e, rechnePro(p.v, inGrund({ v: 1, einheit: p.pro }), kurs));
      } else {
        // Menge aus derselben Zeile, sonst die einzige Menge im Bild, sonst nächste Zeile
        let m = mengen.find(q => q.zi === p.zi)
          || (mengen.length === 1 ? mengen[0] : null)
          || mengen.slice().sort((a, b) => Math.abs(a.zi - p.zi) - Math.abs(b.zi - p.zi))[0];
        if (m && m.einheit) { e.menge = { v: m.v, einheit: m.einheit }; Object.assign(e, rechnePro(p.v, inGrund(m), kurs)); }
      }
      return e;
    });
    // Größte Schrift zuerst: der Hauptpreis steht auf Schildern fast immer am größten
    erg.sort((a, b) => (b.stark - a.stark) || (b.h - a.h) || (b.thb - a.thb));
    return { erg, woerter: [...woerter.entries()].map(([th, e]) => ({ th, e, de: BEDEUTUNG[e].de, en: BEDEUTUNG[e].en })) };
  }

  const api = { analysiere, zeile, normal, BEDEUTUNG };
  if (typeof module !== 'undefined') module.exports = api; else global.Preis = api;
})(this);
