// Gemeinsame Testumgebung: liefert Livre von der Platte aus, Supabase als Attrappe
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const R=path.join(__dirname,'..');
const TY={html:'text/html',js:'text/javascript',mjs:'text/javascript',json:'application/json',png:'image/png',woff2:'font/woff2'};
const db={users:{'m@x.de':{pw:'passwort1',id:'u1'},'l@x.de':{pw:'passwort2',id:'u2'}},rows:[],off:0,none:0};let tk=0;const tick=()=>new Date(tk=Math.max(tk+1,db.now||Date.now())).toISOString();
async function dev(b,o={}){const {bad:_b,clock,...co}=o;const c=await b.newContext({viewport:{width:390,height:844},...co});
  await c.route('http://mock.test/**',async r=>{if(db.off)return r.abort();if(r.request().method()==='OPTIONS')return r.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},body:''});if(/v1\/bank/.test(r.request().url()))return db.bank?db.bank(r):r.fulfill({status:404,headers:{'access-control-allow-origin':'*'},body:''});if(/functions/.test(r.request().url()))return db.fn(r);const p=new URL(r.request().url()).pathname.slice(1),q=JSON.parse(r.request().postData()),j=x=>r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(x)});
    if(p==='login'){const u=db.users[q.email];return j(u&&u.pw===q.password?{session:{user:{id:u.id,email:q.email}}}:{error:{message:'Invalid login credentials'}})}
    if(p==='signup')return j(db.users[q.email]?{error:{message:'User already registered'}}:{});
    if(db.none)return j({data:null,error:{message:"Could not find the table 'public.fixum_records' in the schema cache"}});
    if(p==='select'&&/^kal_/.test(q.t)){if(!db.kal)return j({data:null,error:{message:"Could not find the table 'public."+q.t+"' in the schema cache"}});return j({data:(db.kal[q.uid]?.[q.t]||[]).filter(x=>!x.deleted).slice(q.a,q.b+1),error:null})}
    if(p==='select')return j({data:db.rows.filter(x=>x.u===q.uid&&x.updated_at>q.gt).sort((a,b)=>a.updated_at<b.updated_at?-1:1).slice(q.a,q.b+1),error:null});
    if(p==='upsert')return j({data:q.rows.map(w=>{let x=db.rows.find(y=>y.u===q.uid&&y.k===w.k);if(!x)db.rows.push(x={u:q.uid});Object.assign(x,w,{updated_at:tick()});return{k:x.k,updated_at:x.updated_at}}),error:null});j({})});
  await c.route('http://fixum.test/**',r=>{let p=new URL(r.request().url()).pathname.slice(1)||'index.html';
    if(p==='config.js')return r.fulfill({contentType:TY.js,body:'window.FIXUM_CONFIG={supabaseUrl:"http://mock.test",supabaseKey:"x"}'});
    let f=path.join(R,p==='vendor/supabase.js'?'e2e/mock-supabase.js':p);if(!fs.existsSync(f))return r.fulfill({status:404,body:''});let t=fs.readFileSync(f);if(p==='index.html')t=String(t).replace('https://oguqbnggfoddmdeeyiym.supabase.co','http://mock.test');r.fulfill({contentType:TY[p.split('.').pop()],body:t})});
  if(clock)await c.clock.setFixedTime(clock);const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>{o.bad?.();console.log('JS-FEHLER',e.message)});p.on('console',m=>{if(/Content Security/i.test(m.text())){o.bad?.();console.log(m.text())}});p.on('dialog',d=>d.accept());await p.goto('http://fixum.test/');await p.waitForSelector('nav button');return p}
module.exports={chromium,dev,db};
