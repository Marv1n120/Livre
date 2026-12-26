// Kontoauszug als PDF (Aufbau der Volksbanken, frei erfundene Daten). Start: node e2e/pdf.js
const {chromium,dev:dev0}=require('./lib');let bad=0;const dev=(b,o={})=>dev0(b,{...o,bad:()=>bad++}),ok=(n,x)=>{if(!x)bad++;console.log(x?'ok    ':'FEHLER',n)},wait=ms=>new Promise(r=>setTimeout(r,ms));
const eu=c=>(Math.abs(c)/100).toFixed(2).replace('.',',').replace(/\B(?=(\d{3})+,)/g,'.')+(c<0?' S':' H');
/* m Monat, y Jahr, t = [Tag, Vorgang, Cent, Folgezeilen] */
async function pdf(b,m,y,alt,t,o={}){const mm=String(m).padStart(2,'0'),L=[],put=(x,s)=>L.at(-1).push([x,s]),nl=()=>L.push([]);nl();put(560,'IBAN: DE00 1111 2222 3333 4445 67   BIC: TESTDEFF');nl();put(60,'Bu-Tag');put(110,'Wert');put(160,'Vorgang');nl();put(300,`alter Kontostand vom 30.${String(m-1||12).padStart(2,'0')}.${m>1?y:y-1}`);put(640,eu(alt));let s=alt;
  t.forEach(([d,v,c,l,mo],i)=>{if(i===2){nl();put(420,'Übertrag auf Blatt 2');put(640,eu(s));nl();put(40,'6703');nl();put(40,'K0001');put(200,'Bitte beachten Sie die Hinweise');nl();put(300,'Übertrag von Blatt 1');put(640,eu(s))}
    s+=c;nl();const D=String(d).padStart(2,'0')+'.'+(mo||mm)+'.';put(60,D);put(110,D);put(160,v);put(640,eu(c));for(const z of l){nl();put(160,z)}});
  nl();put(300,`neuer Kontostand vom 30.${mm}.${y}`);put(640,eu(s+(o.falsch||0)));nl();put(60,'Sehr geehrte Kundin');
  const p=await b.newPage();await p.setContent(`<body style="margin:0;font:12px monospace">${L.map((l,i)=>l.map(([x,s])=>`<span style="position:absolute;white-space:pre;left:${x}px;top:${30+i*16}px">${s}</span>`).join('')).join('')}`);const buf=await p.pdf({width:'760px',height:'1400px'});await p.close();return{name:`Auszug ${mm}.pdf`,mimeType:'application/pdf',buffer:buf}}
const state=p=>p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('fixum',1);q.onsuccess=()=>{const g=q.result.transaction('kv').objectStore('kv').get('state');g.onsuccess=()=>r(g.result)}}));
const mon=(m,mo)=>[[2,'Dauerauftragsbelast',-70000,['Erika Beispiel','Miete IBAN: DE00']],[3,'Kiosk Nord',-250,['DEU Lingen     EUR     2,50',`Umsatz vom 01.${mo}.2026     MC Hauptkarte`]],[4,'Basislastschrift',-1399,['Streamdienst GmbH','ABCDEFGHIJKLMNOPQRSTUVWXYZABCDEFGHIJKLMNOPQRSTUVWXYZAb','o Monat EREF: 123 MREF: 456']],[26,'Lohn/Gehalt/Rente',250000,['Firma Test','GEHALT']],[28,'Entgelt/Auslagen',-290,['Rückgabe Lastschrift']]];
(async()=>{const b=await chromium.launch(),g=await chromium.launch(),sum=250000-70000-250-1399-290;
  const a1=await pdf(b,9,2026,100000,mon(9,'09')),a2=await pdf(b,10,2026,100000+sum,mon(10,'10')),a3=await pdf(b,11,2026,100000+2*sum,mon(11,'11'));
  const p=await dev(g,{clock:new Date(2026,11,2,12)});await p.click('nav [data-v=konto]');const lade=async f=>{await p.click('nav [data-v=konto]');await p.setInputFiles('#csv',f);await wait(1800)};
  await lade([a1,a2,a3]);let d=await state(p),t=Object.values(d.m).flat();ok('drei Auszüge auf einmal',t.length===15&&/15 neue/.test(await p.innerText('#msg')));
  ok('Kontostand und IBAN',d.set.bals.k4567?.b===(100000+3*sum)/100&&d.set.bals.k4567.d==='2026-11-30');const f=n=>t.find(x=>x.n===n);
  ok('Name aus der zweiten Zeile, Miete',f('Erika Beispiel')?.a===-700&&f('Erika Beispiel').p==='Miete');ok('Kartenzahlung',f('Kiosk Nord')?.p==='Lingen, Kartenzahlung vom 01.09.2026');
  ok('Umbruch mitten im Wort, Kennungen weg',f('Streamdienst GmbH')?.p.endsWith('XYZAbo Monat'));ok('Einnahme',f('Firma Test')?.a===2500);ok('Entgelt',f('Entgelt/Auslagen')?.a===-2.9);
  await p.click('nav [data-v=fix]');ok('Fixkosten erkannt',/Erika Beispiel/.test(await p.innerText('#app')));
  await lade([a2]);ok('gleicher Auszug: nichts doppelt',/Keine neuen/.test(await p.innerText('#msg')));
  const csv=['IBAN Auftragskonto;Buchungstag;Name Zahlungsbeteiligter;Verwendungszweck;Betrag;Saldo nach Buchung','DE00111122223333444567;01.12.2026;Neu;x;-5,00;10,00','DE00111122223333444567;02.11.2026;E. Beispiel;Miete November;-700,00;1,00'].join('\n');
  await lade([{name:'u.csv',mimeType:'text/csv',buffer:Buffer.from(csv)}]);ok('CSV nach PDF: nur Neues',Object.values((await state(p)).m).flat().length===16);
  await lade([await pdf(b,12,2026,1000,mon(12,'12'),{falsch:1})]);ok('Summe passt nicht: nichts übernommen',/nicht vollständig/.test(await p.innerText('#msg'))&&Object.values((await state(p)).m).flat().length===16);
  const q=await b.newPage();await q.setContent('Rechnung');const fr={name:'r.pdf',mimeType:'application/pdf',buffer:await q.pdf()};await lade([fr]);ok('fremdes PDF erklärt',/kenne ich nicht/.test(await p.innerText('#msg')));
  await lade([{name:'k.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7 kaputt')}]);ok('kaputtes PDF erklärt',/nicht öffnen/.test(await p.innerText('#msg')));
  // Jahreswechsel und alter Auszug
  const z=await dev(g,{clock:new Date(2027,1,20,12)});await z.click('nav [data-v=konto]');await z.setInputFiles('#csv',[await pdf(b,1,2027,1000,[[30,'Basislastschrift',-500,['Alt','x'],'12'],[4,'Basislastschrift',-600,['Neu','x']]]),fr]);await wait(1800);
  const zt=Object.values((await state(z)).m).flat();ok('Jahreswechsel',zt.some(x=>x.d==='2026-12-30')&&zt.some(x=>x.d==='2027-01-04'));ok('gemischte Auswahl',/1 Datei nicht übernommen/.test(await z.innerText('#msg')));ok('alter Stand wird genannt',/hattest du[\s\S]*Neuere Umsätze fehlen/.test(await z.innerText('#app')));
  ok('Datei-Knopf auf Blau lesbar',await z.$eval('.hero .file',e=>getComputedStyle(e).color!==getComputedStyle(e).backgroundColor));
  console.log(bad?bad+' Fehler':'Alles in Ordnung');await b.close();await g.close();process.exit(bad?1:0)})().catch(e=>{console.log(e);process.exit(1)});
