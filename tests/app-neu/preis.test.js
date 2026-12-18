// Prüft die Preis-Erkennung der Preis-Kamera. Aufruf: node tests/app-neu/preis.test.js
const P = require('../../app-neu/kamera/preis.js');
const K = 36.78; let fehler = 0;
function z(...zeilen) { return zeilen.map((t, i) => ({ text: Array.isArray(t) ? t[0] : t, bbox: { x0: 0, y0: i * 100, x1: 500, y1: i * 100 + (Array.isArray(t) ? t[1] : 30) } })); }
function pruef(name, zeilen, erwartet) {
  const a = P.analysiere(zeilen, K), ist = a.erg.map(e => e.thb + (e.menge ? '/' + e.menge.v + e.menge.einheit.e : '') + (e.pro ? '' : ''));
  const ok = JSON.stringify(ist) === JSON.stringify(erwartet);
  if (!ok) fehler++;
  console.log((ok ? 'OK   ' : 'FEHL ') + name + ' → ' + JSON.stringify(ist) + (ok ? '' : '  erwartet ' + JSON.stringify(erwartet)));
}
pruef('Mango 500 g', z('มะม่วง', '500 กรัม', '฿45'), ['45/500g']);
pruef('Schwein pro kg', z('หมูสามชั้น', '159 บาท/กก.'), ['159/1kg']);
pruef('Milch 1 Liter', z('นมสด', '1 ลิตร', '52.-'), ['52/1l']);
pruef('Orange kiloweise', z('ส้ม', 'กิโลละ 60'), ['60/1kg']);
// Tischaufsteller Smoothie Lab (Peters Test am S24, 08.12.2026): nur 59 ฿, keine Telefonnummer/Uhrzeit
pruef('Tischaufsteller 59.-', z(
  'อเมริกาโน่ หรือ ดับเบิ้ลเอสเปรสโซ่', 'ร้อนหรือเย็น ราคาเดียว + วาฟเฟิลหัวใจอบสด 1 ชิ้น', ['59.', 80],
  '062-302-8485', 'LINE: phatchareeporn1982 · เปิด อ.-อา. 10:30-22:00 (จันทร์หยุด)', '82-100 อ อ า .10.30-2200'), ['59/1stk']);
pruef('Preis mit Strich 59.-, alter Preis klein', z(['59.-', 80], '65.-'), ['59']);
pruef('Telefon allein', z('062-302-8485'), []);
pruef('Öffnungszeit', z('เปิด 10:30 - 22:00 น.'), []);
// Mocktail-Schild (08.12.2026 21:03): "69฿" – ฿ als kleine Ziffer gelesen wird in index.html zu " ฿"
pruef('Mocktail 69 ฿', z('สตรอว์เบอร์รี่-ส้ม', ['69 ฿', 77], 'Here or to go', 'แช่แข็งที่ -30°C · ไม่เติมน้ำตาล', 'อ.-อา. 10:30-22:00 · LINE 062 302 8485'), ['69']);
pruef('Ohne ฿ nur große Schrift', z(['69', 77], 'LINE 062 302 8485', '-30°C', ['ร้าน 7', 20]), ['69']);
// Kamera-Test 18.12.2026: "ราคา 35 บาท" wurde als "าคา 35 บา" gelesen, dazu Rauschen "| 9"
pruef('ราคา 35 บา (abgeschnitten)', z(['าคา 35 บา', 110], '500 กรัม', ['| 9', 130]), ['35/500g']);
pruef('Thai Zeichen einzeln (echte Kamera-Ausgabe)', z(['า ค า 35 บ า', 80], ['500 ก ร ั ม', 57], ['|', 302], ['| 9', 302]), ['35/500g']);
// Peters Test 18.12.2026 mit der Speisekarte: ฿ als "๐" bzw. "s" gelesen, "โครงการหลวง 80- ขายดี" ist kein Preis
pruef('Speisekarte 69฿ 89฿ 49฿', z('King 80 Strawberry &', 'หลวง 80- ขายดี', ['69 ๐', 60], ['89s', 60], ['49s', 60]), ['89', '69', '49']);
pruef('ราคา ohne Einheit', z(['ราคา 45', 90]), ['45']);
console.log(fehler ? fehler + ' Fehler' : 'Alle Tests bestanden'); process.exit(fehler ? 1 : 0);
