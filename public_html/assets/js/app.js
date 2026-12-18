/* سنبلة ERP – نسخة محلية تعمل في المتصفح (localStorage). كل البيانات تبقى على هذا الجهاز. */
{
'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY = 'sunbula_erp_v1';
const pad = n => String(n).padStart(2, '0');
const dstr = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today = () => dstr(new Date());
const nowStr = () => { const d = new Date(); return `${dstr(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return dstr(d); };
const fmt = (n, dp = 2) => Number(n || 0).toLocaleString('ar-JO-u-nu-latn', {maximumFractionDigits: dp});
const jod = n => fmt(n, 3) + ' د.أ';
const uid = () => Math.random().toString(36).slice(2, 10);

/* ---------- الوحدات ---------- */
const UNITS = {'غرام':['كغ',.001],'كيلوغرام':['كغ',1],'طن':['كغ',1000],'ملليلتر':['لتر',.001],'لتر':['لتر',1],'حبة':['حبة',1]};
const BASES = {'كغ':'كيلوغرام','لتر':'لتر','حبة':'حبة'};
const PACKS = ['شوال','باكيت','كرتونة','قالب','صندوق'];

/* ---------- الأدوار ---------- */
const ROLES = {
  admin:'المدير العام', viewer:'مراقب النظام', accountant:'المحاسب', manager:'مدير الفرع', stock:'موظف المخزون',
  production:'مسؤول الإنتاج', mill:'مسؤول المطحنة', bakery:'مسؤول المخبز', farm:'مسؤول المزرعة',
  warehouse:'مسؤول المستودع', purchasing:'مسؤول المشتريات', dispatch:'مسؤول التوزيع', driver:'السائق'
};
const ALL = ['dash','branches','warehouses','products','inventory','counts','bakery','mill','production','farm','requests','deliveries','drivers','suppliers','quotas','reports','users','audit','settings'];
const ACCESS = {
  admin:ALL, viewer:ALL.filter(p=>p!=='settings'), accountant:['dash','inventory','products','suppliers','reports','audit'],
  manager:['dash','inventory','counts','bakery','production','requests','quotas','reports'],
  stock:['dash','inventory','counts','products'], warehouse:['dash','inventory','counts','requests','deliveries'],
  production:['dash','production','bakery','inventory'], bakery:['dash','bakery','production','inventory'],
  mill:['dash','mill','inventory'], farm:['dash','farm','inventory'], purchasing:['dash','suppliers','products','inventory'],
  dispatch:['dash','requests','deliveries','drivers'], driver:['deliveries']
};
const READONLY = ['viewer'];

const PAGES = {
  dash:['الرئيسية','▦'], branches:['الفروع','⌂'], warehouses:['المستودعات','▤'], products:['الأصناف','◫'],
  inventory:['حركة المخزون','⇅'], counts:['الجرد','✓'], bakery:['المخبز والطحين','◐'], mill:['المطحنة','⚙'],
  production:['الوصفات والإنتاج','◈'], farm:['المزرعة','❀'], requests:['الطلبات','✉'], deliveries:['التوزيع','➤'],
  drivers:['السائقون','◉'], suppliers:['الموردون','☷'], quotas:['الحصص','◔'], reports:['التقارير','▥'],
  users:['المستخدمون والصلاحيات','☺'], audit:['السجل الرقابي','☰'], settings:['الإعدادات','✲']
};
const GROUPS = [['',['dash']],['الهيكل',['branches','warehouses','products']],['التشغيل',['inventory','counts','bakery','mill','production','farm']],['التوريد والتوزيع',['requests','deliveries','drivers','suppliers','quotas']],['الإدارة',['reports','users','audit','settings']]];

/* ---------- الحالة ---------- */
let S;
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
function load(){ try{ const t = localStorage.getItem(KEY); if(t) return JSON.parse(t); }catch(e){} return null; }

function seed(){
  const s = {seq:{}, branches:[], warehouses:[], cats:['مواد خام','طحين','مخبوزات','حلويات','مدخلات زراعية','تغليف'], products:[], tx:[], recipes:[], batches:[], millRuns:[], requests:[], deliveries:[], drivers:[], suppliers:[], farms:[], crops:[], quotas:[], users:[], audit:[], notes:[], counts:[], sales:[], settings:{currency:'JOD', allowNegative:false, warnPct:80}};
  const B = (code,name,type,country,city,address,lat,lng,manager,phone) => { const b = {id:uid(),code,name,type,country,city,address,lat,lng,manager,phone,email:code.toLowerCase()+'@example.com',status:'نشط',created:daysAgo(120)}; s.branches.push(b); return b; };
  const hq = B('HQ','الإدارة الرئيسية','إدارة','الأردن','عمّان','شارع مكة، بناية 14',31.9772,35.8436,'مدير النظام','0790000001');
  const amm = B('AMM1','فرع عمّان – الصويفية','محل ومخبز','الأردن','عمّان','الصويفية، شارع الوكالات',31.9591,35.8642,'سامر','0790000002');
  const irb = B('IRB1','فرع إربد','محل ومخبز','الأردن','إربد','شارع الجامعة',32.5364,35.8570,'ليلى','0790000003');
  const zrq = B('ZRQ1','فرع الزرقاء','محل','الأردن','الزرقاء','شارع السعادة',32.0728,36.0880,'خالد','0790000004');
  const dam = B('DAM1','فرع دمشق','محل','سوريا','دمشق','المزة',33.5000,36.2500,'رامي','0990000001');
  const W = (name,type,branchId) => { const w = {id:uid(),name,type,branchId}; s.warehouses.push(w); return w; };
  const wMain = W('المستودع الرئيسي','رئيسي',hq.id), wMill = W('مستودع المطحنة','مطحنة',hq.id), wBak = W('مستودع المخبز الرئيسي','مخبز',hq.id);
  const wA = W('مستودع فرع الصويفية','فرع',amm.id), wI = W('مستودع فرع إربد','فرع',irb.id), wZ = W('مستودع فرع الزرقاء','فرع',zrq.id), wD = W('مستودع فرع دمشق','فرع',dam.id);
  const wFarm = W('مستودع مزرعة المفرق','مزرعة',hq.id); W('بضاعة قيد النقل','نقل',hq.id);
  const P = (sku,name,cat,base,packs,cost,price,min,max,shelf) => { const p = {id:uid(),sku,name,cat,base,packs,cost,price,min,max,shelf,status:'نشط',branches:'all'}; s.products.push(p); return p; };
  const wheat = P('RAW-001','قمح طري','مواد خام','كغ',{'شوال':50},0.32,0,5000,40000,365);
  const flour = P('FLR-001','طحين أبيض','طحين','كغ',{'شوال':50},0.45,0.6,1500,20000,180);
  const whole = P('FLR-002','طحين قمح كامل','طحين','كغ',{'شوال':50},0.55,0.75,500,8000,120);
  const bran = P('FLR-009','نخالة','طحين','كغ',{'شوال':40},0.12,0.2,0,10000,90);
  const yeast = P('ING-001','خميرة فورية','مواد خام','كغ',{'باكيت':0.5,'كرتونة':10},4.2,0,20,300,365);
  const salt = P('ING-002','ملح طعام','مواد خام','كغ',{'شوال':25},0.18,0,50,800,730);
  const sugar = P('ING-003','سكر','مواد خام','كغ',{'شوال':50},0.6,0,100,1500,730);
  const water = P('ING-004','ماء','مواد خام','لتر',{},0.001,0,0,0,0);
  const oil = P('ING-005','زيت نباتي','مواد خام','لتر',{'كرتونة':12},1.3,0,30,600,365);
  const arabic = P('BRD-001','خبز عربي','مخبوزات','حبة',{'كرتونة':60},0.035,0.07,500,20000,3);
  const toast = P('BRD-002','خبز توست','مخبوزات','حبة',{'صندوق':20},0.25,0.6,50,2000,5);
  const cake = P('SWT-001','كيك فانيلا','حلويات','حبة',{'قالب':12},0.18,0.5,24,1000,5);
  P('AGR-001','سماد يوريا','مدخلات زراعية','كغ',{'شوال':50},0.4,0,200,5000,0);
  s.suppliers = [{id:uid(),name:'شركة الحبوب الأردنية',country:'الأردن',phone:'065000000',items:'قمح، شعير',terms:'30 يوم'},{id:uid(),name:'مؤسسة الخميرة الذهبية',country:'الأردن',phone:'065111111',items:'خميرة، محسنات',terms:'نقداً'}];
  // أرصدة افتتاحية + حركة 30 يوماً
  let r = 7; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  const T = (date,wh,prod,dir,type,qty,unit,note) => { const f = factor(prod,unit,s); s.tx.push({id:uid(),ref:nextRef('TX',s),date,wh:wh.id,prod:prod.id,dir,type,qty,unit,f,base:qty*f,cost:prod.cost,note,by:'النظام'}); };
  T(daysAgo(30),wMill,wheat,1,'رصيد افتتاحي',600,'شوال','');
  [[wMain,flour,400],[wMain,whole,120],[wMain,yeast,200],[wMain,salt,40],[wMain,sugar,30],[wMain,oil,20],[wMain,bran,0]].forEach(([w,p,q])=>q&&T(daysAgo(30),w,p,1,'رصيد افتتاحي',q,p.packs['شوال']?'شوال':Object.keys(p.packs)[0],''));
  [[wA,320],[wI,220],[wZ,110],[wD,80],[wBak,340]].forEach(([w,q])=>{ T(daysAgo(30),w,flour,1,'رصيد افتتاحي',q,'شوال',''); T(daysAgo(30),w,yeast,1,'رصيد افتتاحي',Math.round(q*1.5),'باكيت',''); T(daysAgo(30),w,salt,1,'رصيد افتتاحي',6,'شوال',''); });
  T(daysAgo(30),wFarm,s.products.find(p=>p.sku==='AGR-001'),1,'رصيد افتتاحي',40,'شوال','');
  for(let d=29; d>=0; d--){
    [[wA,amm,6],[wI,irb,4],[wZ,zrq,2.5],[wD,dam,1.5],[wBak,hq,7]].forEach(([w,b,base])=>{
      const bags = Math.round((base + rnd()*base*0.5) * 2) / 2;
      T(daysAgo(d),w,flour,-1,'استهلاك',bags,'شوال','استهلاك يومي');
      T(daysAgo(d),w,yeast,-1,'استهلاك',Math.round(bags*1.2),'باكيت','');
      T(daysAgo(d),w,arabic,1,'إنتاج',Math.round(bags*50*12),'حبة','');
      T(daysAgo(d),w,arabic,-1,'مبيعات',Math.round(bags*50*11.4),'حبة','');
      if(rnd()>.6) T(daysAgo(d),w,arabic,-1,'هدر',Math.round(rnd()*120),'حبة','تالف/مرتجع');
    });
    if(d % 5 === 0){ T(daysAgo(d),wMill,wheat,-1,'تشغيلة طحن',80,'شوال',''); T(daysAgo(d),wMain,flour,1,'ناتج طحن',62,'شوال',''); T(daysAgo(d),wMain,bran,1,'ناتج طحن',18,'شوال',''); }
    if(d % 7 === 3){ [wA,wI,wZ].forEach(w=>{ T(daysAgo(d),wMain,flour,-1,'تحويل صادر',30,'شوال',''); T(daysAgo(d),w,flour,1,'تحويل وارد',30,'شوال',''); }); }
  }
  s.recipes.push({id:uid(),prod:arabic.id,name:'خبز عربي – قياسي',versions:[{v:1,date:daysAgo(90),out:1000,by:'مدير النظام',ings:[{prod:flour.id,qty:2,unit:'شوال'},{prod:water.id,qty:62,unit:'لتر'},{prod:salt.id,qty:1.5,unit:'كيلوغرام'},{prod:yeast.id,qty:2,unit:'باكيت'},{prod:sugar.id,qty:0.8,unit:'كيلوغرام'}]}]});
  s.recipes.push({id:uid(),prod:cake.id,name:'كيك فانيلا',versions:[{v:1,date:daysAgo(40),out:48,by:'مدير النظام',ings:[{prod:flour.id,qty:4,unit:'كيلوغرام'},{prod:sugar.id,qty:3,unit:'كيلوغرام'},{prod:oil.id,qty:1.5,unit:'لتر'}]}]});
  s.drivers = [{id:uid(),name:'محمود السائق',phone:'0791111111',plate:'12-34567',vtype:'شاحنة 3.5 طن',status:'نشط'},{id:uid(),name:'يوسف',phone:'0792222222',plate:'15-77881',vtype:'بيك أب',status:'نشط'}];
  s.farms = [{id:uid(),name:'مزرعة المفرق',country:'الأردن',city:'المفرق',lat:32.34,lng:36.2,area:250,land:'سهلية',manager:'عمر',plots:6,status:'نشطة'}];
  s.crops = [{id:uid(),farm:s.farms[0].id,name:'قمح طري',area:120,planted:daysAgo(80),harvest:daysAgo(-60),seed:6,expected:300000,actual:0,damaged:0,stored:0,status:'في مرحلة النمو',res:[{type:'مياه',qty:1800,unit:'م³',cost:540,date:daysAgo(20)},{type:'أسمدة',qty:40,unit:'شوال',cost:800,date:daysAgo(50)},{type:'أجور عمال',qty:30,unit:'يوم',cost:450,date:daysAgo(10)}]},{id:uid(),farm:s.farms[0].id,name:'شعير',area:60,planted:daysAgo(70),harvest:daysAgo(-10),seed:2,expected:90000,actual:0,damaged:0,stored:0,status:'جاهز للحصاد',res:[]}];
  s.quotas = [{id:uid(),branch:amm.id,prod:flour.id,period:'يومية',qty:8,unit:'شوال'},{id:uid(),branch:amm.id,prod:yeast.id,period:'يومية',qty:10,unit:'باكيت'},{id:uid(),branch:irb.id,prod:flour.id,period:'يومية',qty:5,unit:'شوال'},{id:uid(),branch:zrq.id,prod:flour.id,period:'أسبوعية',qty:18,unit:'شوال'},{id:uid(),branch:amm.id,prod:salt.id,period:'أسبوعية',qty:10,unit:'كيلوغرام'}];
  s.users = [
    {id:uid(),name:'المدير العام',email:'admin@example.com',role:'admin',branch:'',status:'نشط'},
    {id:uid(),name:'سامر (مدير فرع الصويفية)',email:'amm1@example.com',role:'manager',branch:amm.id,status:'نشط'},
    {id:uid(),name:'ليلى (مديرة فرع إربد)',email:'irb1@example.com',role:'manager',branch:irb.id,status:'نشط'},
    {id:uid(),name:'محمود (سائق)',email:'driver1@example.com',role:'driver',branch:'',driver:s.drivers[0].id,status:'نشط'},
    {id:uid(),name:'نور (مسؤولة التوزيع)',email:'dispatch@example.com',role:'dispatch',branch:'',status:'نشط'},
    {id:uid(),name:'هاني (مسؤول المطحنة)',email:'mill@example.com',role:'mill',branch:hq.id,status:'نشط'},
    {id:uid(),name:'رنا (مراقبة النظام)',email:'audit@example.com',role:'viewer',branch:'',status:'نشط'}
  ];
  s.me = s.users[0].id;
  const rq = {id:uid(),ref:nextRef('REQ',s),branch:amm.id,date:today(),status:'مرسل للإدارة',wh:'',driver:'',needBy:daysAgo(-1),note:'احتياج نهاية الأسبوع',items:[{prod:flour.id,unit:'شوال',req:20,app:0,shp:0,rcv:0},{prod:yeast.id,unit:'باكيت',req:10,app:0,shp:0,rcv:0},{prod:salt.id,unit:'كيلوغرام',req:5,app:0,shp:0,rcv:0}],hist:[{s:'مسودة',by:'سامر',at:nowStr()},{s:'مرسل للإدارة',by:'سامر',at:nowStr()}]};
  s.requests.push(rq);
  s.notes.push({id:uid(),at:nowStr(),text:`طلب جديد ${rq.ref} من فرع عمّان – الصويفية`,to:'admin',read:false});
  return s;
}

function nextRef(p, s = S){ const y = new Date().getFullYear(); const k = p + y; s.seq[k] = (s.seq[k] || 0) + 1; return `${p}-${y}-${String(s.seq[k]).padStart(5,'0')}`; }
const prod = id => S.products.find(p => p.id === id) || {name:'—',packs:{},base:'كغ'};
const wh = id => S.warehouses.find(w => w.id === id) || {name:'—'};
const br = id => S.branches.find(b => b.id === id) || {name:'—'};
const drv = id => S.drivers.find(d => d.id === id) || {name:'—'};
function factor(p, unit, s = S){ if(typeof p === 'string') p = s.products.find(x=>x.id===p); if(p.packs && p.packs[unit] != null) return +p.packs[unit]; const u = UNITS[unit]; if(u && u[0] === p.base) return u[1]; return 1; }
function unitsFor(p){ if(!p) return []; return Object.keys(UNITS).filter(u => UNITS[u][0] === p.base).concat(Object.keys(p.packs || {})); }
const baseName = p => BASES[p.base] || p.base;
const qtyTxt = (p, base) => { const bag = p.packs && p.packs['شوال']; return fmt(base) + ' ' + p.base + (bag ? ` <span class="hint">(${fmt(base/bag,1)} شوال)</span>` : ''); };

/* ---------- المستخدم والنطاق ---------- */
const me = () => S.users.find(u => u.id === S.me) || S.users[0];
const can = page => (ACCESS[me().role] || []).includes(page);
const ro = () => READONLY.includes(me().role);
function myWhs(){ const u = me(); if(['manager','stock'].includes(u.role) && u.branch) return S.warehouses.filter(w => w.branchId === u.branch).map(w=>w.id); return S.warehouses.map(w=>w.id); }
function myBranches(){ const u = me(); if(u.role === 'manager' && u.branch) return [u.branch]; return S.branches.map(b=>b.id); }

function audit(action, entity, oldV, newV){ S.audit.unshift({id:uid(),at:nowStr(),user:me().name,action,entity,old:oldV?JSON.stringify(oldV).slice(0,300):'',new:newV?JSON.stringify(newV).slice(0,300):''}); }
function notify(text, to = 'admin'){ S.notes.unshift({id:uid(),at:nowStr(),text,to,read:false}); }

/* ---------- دفتر المخزون ---------- */
function balance(whId, prodId){ let b = 0; for(const t of S.tx) if(t.wh === whId && t.prod === prodId) b += t.dir * t.base; return Math.round(b * 10000) / 10000; }
function balances(){ const m = {}; for(const t of S.tx){ const k = t.wh + '|' + t.prod; m[k] = (m[k] || 0) + t.dir * t.base; } return m; }
function totalStock(prodId, whs = myWhs()){ let b = 0; for(const t of S.tx) if(t.prod === prodId && whs.includes(t.wh)) b += t.dir * t.base; return b; }
/** يسجل مجموعة حركات ذرّياً: إما تنجح كلها أو لا يُسجّل شيء */
function post(lines, src){
  const neg = !S.settings.allowNegative;
  const need = {};
  for(const l of lines){ const p = prod(l.prod); l.f = factor(p, l.unit); l.base = +l.qty * l.f; if(!(l.base > 0)) throw new Error('الكمية يجب أن تكون أكبر من صفر'); if(l.dir < 0){ const k = l.wh+'|'+l.prod; need[k] = (need[k] || 0) + l.base; } }
  if(neg) for(const k in need){ const [w,p] = k.split('|'); const have = balance(w,p); if(need[k] > have + 1e-9) throw new Error(`الرصيد غير كافٍ: ${prod(p).name} في ${wh(w).name} — المتوفر ${fmt(have)} ${prod(p).base} والمطلوب ${fmt(need[k])}`); }
  const ref = nextRef('TX');
  for(const l of lines) S.tx.push({id:uid(),ref,date:l.date||today(),wh:l.wh,prod:l.prod,dir:l.dir,type:l.type,qty:+l.qty,unit:l.unit,f:l.f,base:l.base,cost:prod(l.prod).cost,note:l.note||'',src:src||'',by:me().name});
  audit('ترحيل حركة مخزنية', ref, null, lines.map(l=>({صنف:prod(l.prod).name,مستودع:wh(l.wh).name,كمية:l.dir*l.qty+' '+l.unit,نوع:l.type})));
  lowStockCheck(lines);
  return ref;
}
function lowStockCheck(lines){ for(const l of lines){ if(l.dir > 0) continue; const p = prod(l.prod); if(p.min && totalStock(p.id, S.warehouses.map(w=>w.id)) < p.min) notify(`مخزون منخفض: ${p.name} أقل من الحد الأدنى`); } }

/* ---------- الحصص ---------- */
function periodStart(period){ const d = new Date(); if(period === 'أسبوعية'){ d.setDate(d.getDate() - ((d.getDay() + 1) % 7)); } else if(period === 'شهرية'){ d.setDate(1); } return dstr(d); }
function quotaUse(q){ const whs = S.warehouses.filter(w=>w.branchId===q.branch && w.type==='فرع').map(w=>w.id); const from = q.from || periodStart(q.period); const to = q.to || today(); let b = 0; for(const t of S.tx) if(t.prod===q.prod && whs.includes(t.wh) && t.dir<0 && t.type.startsWith('استهلاك') && t.date>=from && t.date<=to) b += t.base; const lim = q.qty * factor(q.prod, q.unit) + (q.extra || 0); return {used:b, lim, pct: lim ? b/lim*100 : 0}; }

/* ---------- واجهة: مكونات ---------- */
const pill = (s) => { const m = {'نشط':'ok','نشطة':'ok','موافق عليه':'ok','تم الاستلام':'ok','مغلق':'mutep','تم التسليم':'ok','معطل':'bad','مرفوض':'bad','مرسل للإدارة':'warn','قيد المراجعة':'warn','مسودة':'mutep','قيد التجهيز':'info','جاهز للتوزيع':'info','قيد التوصيل':'info','بانتظار الاستلام من المصدر':'warn','معلّق':'warn','جاهز للحصاد':'warn','يحتاج إلى عناية':'bad','تم الحصاد':'ok'}; return `<span class="pill ${m[s]||'info'}">${esc(s)}</span>`; };
const page = (title, desc, actions = '') => `<div class="ph"><div><h1>${esc(title)}</h1><p>${esc(desc)}</p></div><div class="acts">${actions}</div></div>`;
const btn = (label, act, data = {}, cls = '') => `<button class="btn ${cls}" data-act="${act}" ${Object.entries(data).map(([k,v])=>`data-${k}="${esc(v)}"`).join(' ')}>${label}</button>`;
const addBtn = (label, act, data) => ro() ? '' : btn('＋ ' + label, act, data, 'p');
const exportBtns = name => `${btn('⇩ Excel','xls',{t:name})}${btn('⇩ CSV','csv',{t:name})}${btn('⎙ طباعة / PDF','print')}`;
function table(id, cols, rows, empty = 'لا توجد بيانات بعد'){
  if(!rows.length) return `<div class="empty">${empty}</div>`;
  return `<div class="scroll"><table class="stack" id="${id}"><thead><tr>${cols.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function kpi(label, val, icon, color, go){ return `<div class="kpi" data-act="go" data-p="${go}" tabindex="0"><div class="ic" style="background:${color}1f;color:${color}">${icon}</div><div><small>${label}</small><b class="num">${val}</b></div></div>`; }
function bars(rows, unit = ''){ const max = Math.max(1, ...rows.map(r=>r[1])); return `<div class="bars">${rows.map(([l,v,over])=>`<div class="r"><span>${esc(l)}</span><div class="t"><i class="${over?'over':''}" style="width:${Math.max(2,v/max*100)}%"></i></div><span class="num">${fmt(v,1)} ${unit}</span></div>`).join('')}</div>`; }
function lineChart(series, labels){
  const W = 700, H = 220, pX = 36, pY = 16; const max = Math.max(1, ...series.flatMap(s=>s.data)) * 1.1; const n = labels.length;
  const x = i => pX + i * (W - pX - 8) / (n - 1), y = v => H - pY - v / max * (H - 2*pY);
  const grid = [0,.25,.5,.75,1].map(f=>`<line x1="${pX}" x2="${W}" y1="${y(max*f)}" y2="${y(max*f)}" stroke="currentColor" opacity=".08"/><text x="${pX-6}" y="${y(max*f)+4}" font-size="10" text-anchor="end" fill="currentColor" opacity=".5">${Math.round(max*f)}</text>`).join('');
  const paths = series.map(s=>{ const pts = s.data.map((v,i)=>`${x(i)},${y(v)}`).join(' '); return `<polygon points="${x(0)},${H-pY} ${pts} ${x(n-1)},${H-pY}" fill="${s.c}" opacity=".10"/><polyline points="${pts}" fill="none" stroke="${s.c}" stroke-width="2.5" stroke-linejoin="round"/>`; }).join('');
  const xl = labels.map((l,i)=> i % Math.ceil(n/7) === 0 ? `<text x="${x(i)}" y="${H}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".5">${l}</text>` : '').join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H+4}" preserveAspectRatio="none" style="direction:ltr">${grid}${paths}${xl}</svg><div class="legend">${series.map(s=>`<span style="--c:${s.c}">${s.name}</span>`).join('')}</div>`;
}
function donut(parts){
  const tot = parts.reduce((a,p)=>a+p[1],0) || 1; let a0 = 0; const C = ['#1d4ed8','#0d9488','#f97316','#8b5cf6','#e11d48','#64748b'];
  const segs = parts.map((p,i)=>{ const a = p[1]/tot*Math.PI*2; const x1 = 50+40*Math.cos(a0), y1 = 50+40*Math.sin(a0); a0 += a; const x2 = 50+40*Math.cos(a0), y2 = 50+40*Math.sin(a0); return `<path d="M${x1} ${y1} A40 40 0 ${a>Math.PI?1:0} 1 ${x2} ${y2}" stroke="${C[i%6]}" stroke-width="16" fill="none"/>`; }).join('');
  return `<div class="donut"><svg viewBox="0 0 100 100">${segs}<text x="50" y="54" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor">${fmt(tot,0)}</text></svg><div class="legend" style="flex-direction:column">${parts.map((p,i)=>`<span style="--c:${C[i%6]}">${esc(p[0])} — <b>${p[2]||fmt(p[1],0)}</b> (${fmt(p[1]/tot*100,0)}٪)</span>`).join('')}</div></div>`;
}

/* ---------- النوافذ والنماذج ---------- */
let dlgSave = null;
function form(title, fields, init = {}, onSave, saveLabel = 'حفظ'){
  const f = $('#dlgf');
  f.innerHTML = `<div class="dh">${esc(title)}</div><div class="db">${fields.map(fd=>field(fd, init[fd.k])).join('')}</div><div class="df"><button class="btn p" value="ok" id="dlgok">${saveLabel}</button><button class="btn" value="cancel" formnovalidate>إلغاء</button></div>`;
  dlgSave = onSave; $('#dlg').showModal();
  f.querySelectorAll('[data-dep]').forEach(sel => sel.dispatchEvent(new Event('change', {bubbles:true})));
}
function field(fd, v){
  const w = fd.w ? ' class="w"' : '';
  if(fd.t === 'items') return `<div class="w items" data-items="${fd.k}"><label>${fd.l}</label><div class="rows">${(v && v.length ? v : [{}]).map(itemRow).join('')}</div>${btn('＋ إضافة صنف','addrow')}<div class="hint">الوحدة تتحول تلقائياً إلى الوحدة الأساسية للصنف عند الترحيل.</div></div>`;
  if(fd.t === 'html') return `<div class="w">${fd.html}</div>`;
  const req = fd.req ? 'required' : '';
  if(fd.t === 'select') return `<label${w}>${fd.l}<select name="${fd.k}" ${req} ${fd.dep?`data-dep="${fd.dep}"`:''}>${fd.o.map(o=>{ const [val,lab] = Array.isArray(o)?o:[o,o]; return `<option value="${esc(val)}" ${String(val)===String(v??'')?'selected':''}>${esc(lab)}</option>`; }).join('')}</select></label>`;
  if(fd.t === 'textarea') return `<label class="w">${fd.l}<textarea name="${fd.k}" rows="2">${esc(v)}</textarea></label>`;
  return `<label${w}>${fd.l}<input name="${fd.k}" type="${fd.t||'text'}" ${fd.t==='number'?'step="any" min="0"':''} value="${esc(v ?? (fd.t==='date'?today():''))}" ${req}></label>`;
}
const prodOpts = (filter) => S.products.filter(p=>p.status==='نشط' && (!filter || filter(p))).map(p=>[p.id, p.name + ' · ' + p.sku]);
function itemRow(it = {}){ const p = S.products.find(x=>x.id===it.prod) || S.products[0]; return `<div class="ir"><select data-ip>${prodOpts().map(([v,l])=>`<option value="${v}" ${v===p.id?'selected':''}>${esc(l)}</option>`).join('')}</select><input data-iq type="number" step="any" min="0" placeholder="الكمية" value="${esc(it.qty ?? it.req ?? '')}"><select data-iu>${unitsFor(p).map(u=>`<option ${u===it.unit?'selected':''}>${u}</option>`).join('')}</select><button type="button" class="btn d" data-act="delrow" aria-label="حذف">✕</button></div>`; }
function readForm(){ const f = $('#dlgf'); const o = Object.fromEntries(new FormData(f)); f.querySelectorAll('[data-items]').forEach(box=>{ o[box.dataset.items] = [...box.querySelectorAll('.ir')].map(r=>({prod:r.querySelector('[data-ip]').value, qty:+r.querySelector('[data-iq]').value, unit:r.querySelector('[data-iu]').value})).filter(i=>i.qty>0); }); return o; }
$('#dlgf').addEventListener('submit', e => {
  if(e.submitter && e.submitter.value === 'ok'){
    e.preventDefault();
    try{ const r = dlgSave(readForm()); if(r === false) return; $('#dlg').close(); save(); render(); }
    catch(err){ toast('⚠ ' + err.message, 4000); }
  }
});
$('#dlgf').addEventListener('change', e => {
  if(e.target.matches('[data-ip]')){ const p = prod(e.target.value); e.target.parentNode.querySelector('[data-iu]').innerHTML = unitsFor(p).map(u=>`<option>${u}</option>`).join(''); }
  if(e.target.matches('[data-dep]')){ const dep = $('#dlgf').querySelector(`[name="${e.target.dataset.dep}"]`); if(dep){ const p = prod(e.target.value); const cur = dep.value; dep.innerHTML = unitsFor(p).map(u=>`<option ${u===cur?'selected':''}>${u}</option>`).join(''); } }
});
function toast(m, ms = 2200){ const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(()=>t.classList.remove('on'), ms); }
function confirmBox(text, onYes){ form('تأكيد', [{t:'html', html:`<p>${esc(text)}</p>`}], {}, () => { onYes(); }, 'تأكيد'); }

/* ---------- الصفحات ---------- */
const V = {};
let tab = {};

V.dash = () => {
  const whs = myWhs(), bal = balances();
  const scoped = S.tx.filter(t => whs.includes(t.wh));
  let value = 0; for(const k in bal){ const [w,p] = k.split('|'); if(whs.includes(w)) value += bal[k] * prod(p).cost; }
  const flour = S.products.find(p=>p.sku==='FLR-001');
  const cons = (from) => scoped.filter(t=>t.type==='استهلاك' && t.prod===flour.id && t.date>=from).reduce((a,t)=>a+t.base,0)/50;
  const low = S.products.filter(p => p.min && totalStock(p.id, whs) < p.min);
  const pend = S.requests.filter(r => myBranches().includes(r.branch) && !['مغلق','مرفوض','تم الاستلام','مسودة'].includes(r.status));
  const dlv = S.deliveries.filter(d => d.status !== 'تم التسليم');
  const days = [...Array(14)].map((_,i)=>daysAgo(13-i));
  const sumBy = (type, prodF) => days.map(d => scoped.filter(t=>t.date===d && t.type===type && (!prodF || t.prod===prodF)).reduce((a,t)=>a+t.base,0));
  const consSeries = days.map(d => scoped.filter(t=>t.date===d && t.type==='استهلاك' && t.prod===flour.id).reduce((a,t)=>a+t.base,0)/50);
  const prodSeries = sumBy('إنتاج').map(v=>v/600);
  const byBranch = S.branches.filter(b=>myBranches().includes(b.id)).map(b=>{ const w = S.warehouses.filter(x=>x.branchId===b.id && ['فرع','مخبز'].includes(x.type)).map(x=>x.id); return [b.name, S.tx.filter(t=>w.includes(t.wh) && t.type==='استهلاك' && t.prod===flour.id && t.date>=daysAgo(6)).reduce((a,t)=>a+t.base,0)/50]; }).filter(r=>r[1]>0);
  const cats = {}; for(const k in bal){ const [w,p] = k.split('|'); if(!whs.includes(w) || bal[k] <= 0) continue; const pr = prod(p); cats[pr.cat] = (cats[pr.cat]||0) + bal[k]*pr.cost; }
  const waste = scoped.filter(t=>t.type==='هدر' && t.date>=daysAgo(29)).reduce((a,t)=>a+t.base*t.cost,0);
  const sales = scoped.filter(t=>t.type==='مبيعات' && t.date>=daysAgo(29)).reduce((a,t)=>a+t.base*(prod(t.prod).price||0),0);
  const u = me();
  return page(u.role==='manager' ? 'لوحة ' + br(u.branch).name : 'لوحة المعلومات', `مرحباً ${u.name} — ملخص مباشر محسوب من حركات المخزون حتى ${today()}`, addBtn('طلب مواد','newReq') + btn('⇅ حركة مخزنية','newTx',{},'') ) +
  `<div class="kpis">
    ${kpi('قيمة المخزون', jod(value), '◆', '#1d4ed8', 'inventory')}
    ${kpi('استهلاك الطحين اليوم', fmt(cons(today()),1) + ' شوال', '◐', '#0d9488', 'bakery')}
    ${kpi('استهلاك الأسبوع', fmt(cons(daysAgo(6)),1) + ' شوال', '◑', '#0d9488', 'bakery')}
    ${kpi('استهلاك الشهر', fmt(cons(daysAgo(29)),0) + ' شوال', '◕', '#0d9488', 'reports')}
    ${kpi('مبيعات 30 يوماً', jod(sales), '＄', '#16a34a', 'reports')}
    ${kpi('هدر 30 يوماً', jod(waste), '⚠', '#dc2626', 'reports')}
    ${kpi('طلبات معلقة', pend.length, '✉', '#f97316', 'requests')}
    ${kpi('شحنات قيد التوزيع', dlv.length, '➤', '#8b5cf6', 'deliveries')}
  </div>
  <div class="grid">
    <div class="card c8"><h3>استهلاك الطحين مقابل الإنتاج <small>آخر 14 يوماً · شوال / ألف رغيف÷12</small></h3>${lineChart([{name:'استهلاك الطحين (شوال)',c:'#1d4ed8',data:consSeries},{name:'الإنتاج (وحدات معيارية)',c:'#0d9488',data:prodSeries}], days.map(d=>d.slice(5)))}</div>
    <div class="card c4"><h3>قيمة المخزون حسب التصنيف</h3>${donut(Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,v,jod(v)]))}</div>
    <div class="card c6"><h3>استهلاك الطحين لكل فرع <small>آخر 7 أيام</small></h3>${byBranch.length ? bars(byBranch.sort((a,b)=>b[1]-a[1]),'شوال') : '<div class="empty">لا يوجد</div>'}</div>
    <div class="card c6"><h3>أصناف أوشكت على النفاد <small>${low.length}</small></h3>${table('low',['الصنف','المتوفر','الحد الأدنى',''], low.map(p=>[esc(p.name), qtyTxt(p,totalStock(p.id,whs)), fmt(p.min)+' '+p.base, pill('منخفض')]),'كل الأصناف فوق الحد الأدنى ✓')}</div>
    <div class="card c12"><h3>آخر العمليات</h3><ul class="feed">${S.audit.slice(0,8).map(a=>`<li><b>${esc(a.action)}</b> <span>${esc(a.entity)}</span> — ${esc(a.user)}<small>${esc(a.at)}</small></li>`).join('') || '<li>لا توجد عمليات بعد — جرّب إنشاء حركة أو طلب.</li>'}</ul></div>
  </div>`;
};

V.branches = () => page('الفروع', 'إدارة جميع الفروع والمحلات في الأردن وسوريا ولبنان وغيرها', addBtn('فرع جديد','editBranch') + exportBtns('branches')) +
  `<div class="card">${table('branches',['الرمز','الاسم','النوع','الدولة / المدينة','المدير','الهاتف','الموقع','الحالة',''], S.branches.map(b=>[esc(b.code),`<b>${esc(b.name)}</b><div class="hint">${esc(b.address)}</div>`,esc(b.type),esc(b.country+' / '+b.city),esc(b.manager),`<span class="num">${esc(b.phone)}</span>`,b.lat?`<a href="https://www.openstreetmap.org/?mlat=${b.lat}&mlon=${b.lng}#map=16/${b.lat}/${b.lng}" target="_blank" rel="noopener">الخريطة ↗</a>`:'—',pill(b.status), ro()?'':btn('تعديل','editBranch',{id:b.id},'s')+btn(b.status==='نشط'?'تعطيل':'تفعيل','toggleBranch',{id:b.id},'s')]))}</div>`;

V.warehouses = () => { const bal = balances(); return page('المستودعات', 'مستودعات رئيسية وفرعية ومطحنة ومخبز ومزارع، مع الأرصدة المحسوبة من الحركات', addBtn('مستودع جديد','editWh')) +
  `<div class="grid">${S.warehouses.filter(w=>myWhs().includes(w.id)).map(w=>{ const items = S.products.map(p=>[p, bal[w.id+'|'+p.id]||0]).filter(x=>Math.abs(x[1])>1e-6); const val = items.reduce((a,[p,q])=>a+q*p.cost,0); return `<div class="card c6"><h3>${esc(w.name)} <small>${esc(w.type)} · ${esc(br(w.branchId).name)} · ${jod(val)}</small></h3>${table('w'+w.id,['الصنف','الرصيد','الحالة'], items.map(([p,q])=>[esc(p.name), qtyTxt(p,q), q<0?pill('سالب'):p.min && q<p.min/4?`<span class="pill warn">منخفض</span>`:pill('نشط')]),'المستودع فارغ')}</div>`; }).join('')}</div>`; };

V.products = () => { const q = ($('#q').value||'').trim(); const list = S.products.filter(p=>!q || (p.name+p.sku+p.cat).includes(q)); return page('الأصناف والمنتجات','كتالوج مركزي مع وحدات القياس وأوزان التعبئة للتحويل التلقائي', addBtn('صنف جديد','editProd') + (ro()?'':btn('تصنيف جديد','newCat')) + exportBtns('products')) +
  `<div class="card">${table('products',['SKU','الصنف','التصنيف','الوحدة الأساسية','وحدات التعبئة','التكلفة','سعر البيع','الحد الأدنى / الأعلى','الصلاحية','المخزون',''], list.map(p=>[`<span class="num">${esc(p.sku)}</span>`,`<b>${esc(p.name)}</b>`,esc(p.cat),baseName(p),Object.entries(p.packs).map(([k,v])=>`${k} = ${v} ${p.base}`).join('<br>')||'—',jod(p.cost),p.price?jod(p.price):'—',`${fmt(p.min)} / ${fmt(p.max)}`,p.shelf?p.shelf+' يوم':'—',qtyTxt(p,totalStock(p.id)), ro()?'':btn('تعديل','editProd',{id:p.id},'s')+btn('سجل الحركة','prodLedger',{id:p.id},'s')]))}</div>`; };

V.inventory = () => {
  const whs = myWhs(); const q = ($('#q').value||'').trim(); const t = tab.inv || 'all';
  let list = S.tx.filter(x=>whs.includes(x.wh)); if(t !== 'all') list = list.filter(x=> t==='in' ? x.dir>0 : x.dir<0);
  if(q) list = list.filter(x=>(x.ref+prod(x.prod).name+wh(x.wh).name+x.type+x.note).includes(q));
  list = list.slice().reverse().slice(0, 300);
  return page('حركة المخزون','دفتر الحركات هو مصدر الحقيقة: كل وارد وصادر وتحويل وهدر وتسوية موثّق برقم مرجعي', ro()?'':btn('⇅ حركة جديدة','newTx',{},'p') + btn('⇄ تحويل بين مستودعات','newTransfer') + exportBtns('inventory')) +
  `<div class="tabs">${[['all','الكل'],['in','الوارد'],['out','الصادر']].map(([k,l])=>`<button data-act="tab" data-g="inv" data-v="${k}" class="${t===k?'on':''}">${l}</button>`).join('')}</div>
  <div class="card">${table('inventory',['المرجع','التاريخ','النوع','المستودع','الصنف','الكمية الأصلية','بالوحدة الأساسية','القيمة','المنفّذ',''], list.map(x=>{ const p = prod(x.prod); return [`<span class="num">${esc(x.ref)}</span>`,`<span class="num">${x.date}</span>`,`<span class="pill ${x.dir>0?'ok':'bad'}">${esc(x.type)}</span>`,esc(wh(x.wh).name),esc(p.name),`<span class="num">${x.dir>0?'+':'−'}${fmt(x.qty)} ${esc(x.unit)}</span>`,`<span class="num">${fmt(x.base)} ${p.base}</span>`,jod(x.base*x.cost),esc(x.by), x.rev||x.type==='حركة عكسية'||ro()?(x.rev?'<span class="hint">معكوسة</span>':''):btn('عكس','reverse',{id:x.id},'s d')]; }))}<p class="hint">يُعرض آخر 300 حركة. للمزيد استخدم التقارير.</p></div>`;
};

V.counts = () => page('جرد المخزون','جرد دوري أو مفاجئ مع تسوية الفروقات وتسجيل الأسباب', addBtn('جرد جديد','newCount')) +
  `<div class="card">${table('counts',['المرجع','التاريخ','المستودع','الصنف','المتوقع','الفعلي','الفرق','السبب','المنفّذ'], S.counts.filter(c=>myWhs().includes(c.wh)).map(c=>{ const p = prod(c.prod); return [c.ref,c.date,esc(wh(c.wh).name),esc(p.name),fmt(c.exp)+' '+p.base,fmt(c.act)+' '+p.base,`<span class="pill ${c.act-c.exp<0?'bad':'ok'}">${fmt(c.act-c.exp)}</span>`,esc(c.reason),esc(c.by)]; }),'لم يُسجَّل أي جرد بعد')}</div>`;

V.bakery = () => {
  const flours = S.products.filter(p=>p.cat==='طحين'); const whs = S.warehouses.filter(w=>myWhs().includes(w.id) && ['فرع','مخبز'].includes(w.type));
  const rows = []; for(const w of whs) for(const p of flours){ const T = S.tx.filter(t=>t.wh===w.id && t.prod===p.id); if(!T.length) continue;
    const s = (f) => T.filter(f).reduce((a,t)=>a+t.base,0); const bag = p.packs['شوال']||50;
    const open = s(t=>t.type==='رصيد افتتاحي'), inn = s(t=>t.dir>0 && t.type!=='رصيد افتتاحي'), used = s(t=>t.type==='استهلاك'), dmg = s(t=>t.type==='هدر'), ret = s(t=>t.type==='مرتجع'); const bal = balance(w.id,p.id);
    rows.push([esc(w.name),esc(p.name),fmt(open/bag,1),fmt(inn/bag,1),fmt(used/bag,1),`<b>${fmt(bal/bag,1)}</b> <span class="hint">${fmt(bal)} كغ · ${fmt(bal/1000,2)} طن</span>`,fmt(dmg),fmt(ret),fmt(s(t=>t.type==='استهلاك'&&t.date===today())/bag,1),fmt(s(t=>t.type==='استهلاك'&&t.date>=daysAgo(6))/bag,1),fmt(s(t=>t.type==='استهلاك'&&t.date>=daysAgo(29))/bag,1)]); }
  return page('المخبز وإدارة الطحين','أرصدة الطحين لكل فرع بالشوال والكيلوغرام والطن، مع الاستهلاك اليومي والأسبوعي والشهري', ro()?'':btn('تسجيل استهلاك طحين','useFlour',{},'p')+btn('تسجيل مبيعات','newSale')+btn('تسجيل هدر','newWaste')+exportBtns('bakery')) +
  `<div class="card">${table('bakery',['المستودع','الصنف','افتتاحي (شوال)','وارد','مستهلك','المتبقي','تالف كغ','مرتجع كغ','اليوم','الأسبوع','الشهر'], rows)}</div>`;
};

V.production = () => {
  const t = tab.prod || 'recipes';
  const recipes = S.recipes.map(r=>{ const v = r.versions[r.versions.length-1]; const cost = v.ings.reduce((a,i)=>a+i.qty*factor(i.prod,i.unit)*prod(i.prod).cost,0); return `<div class="card c6"><h3>${esc(r.name)} <small>الإصدار ${v.v} · ${v.date}</small></h3><p class="hint">الناتج: ${fmt(v.out)} ${prod(r.prod).base} من ${esc(prod(r.prod).name)} · تكلفة الدفعة ${jod(cost)} · تكلفة الوحدة ${jod(cost/v.out)}</p>${table('r'+r.id,['المادة','الكمية','بالأساسية','التكلفة'], v.ings.map(i=>{ const p = prod(i.prod); const b = i.qty*factor(p,i.unit); return [esc(p.name),fmt(i.qty)+' '+esc(i.unit),fmt(b)+' '+p.base,jod(b*p.cost)]; }))}<div class="acts" style="margin-top:12px">${ro()?'':btn('إنتاج دفعة','produce',{id:r.id},'p')+btn('تعديل (إصدار جديد)','editRecipe',{id:r.id})}${btn('الإصدارات ('+r.versions.length+')','versions',{id:r.id})}</div></div>`; }).join('');
  const batches = table('batches',['رقم التشغيلة','التاريخ','الوصفة / الإصدار','المستودع','الكمية','الانتهاء','التكلفة','الفرق (فعلي − نظري)'], S.batches.filter(b=>myWhs().includes(b.wh)).slice().reverse().map(b=>[`<b>${b.no}</b>`,b.date,esc(b.recipe)+' / '+b.v,esc(wh(b.wh).name),fmt(b.qty),b.exp,jod(b.cost),b.var.map(v=>`${esc(v.name)}: <span class="${v.d>0?'bad':'ok'} pill">${v.d>0?'+':''}${fmt(v.d)}</span>`).join(' ')]),'لا توجد دفعات إنتاج بعد');
  return page('الوصفات والإنتاج','وصفات بإصدارات محفوظة، إنتاج بالدفعات مع خصم المواد تلقائياً ومقارنة النظري بالفعلي', addBtn('وصفة جديدة','editRecipe')) +
  `<div class="tabs">${[['recipes','الوصفات'],['batches','دفعات الإنتاج']].map(([k,l])=>`<button data-act="tab" data-g="prod" data-v="${k}" class="${t===k?'on':''}">${l}</button>`).join('')}</div>` +
  (t==='recipes' ? `<div class="grid">${recipes}</div>` : `<div class="card">${batches}</div>`);
};

V.mill = () => {
  const runs = S.millRuns.slice().reverse();
  const tin = runs.reduce((a,r)=>a+r.inKg,0), tout = runs.reduce((a,r)=>a+r.flourKg,0);
  const wheat = S.products.filter(p=>p.cat==='مواد خام' && p.name.includes('قمح')); const millWh = S.warehouses.find(w=>w.type==='مطحنة');
  return page('المطحنة','الوارد من القمح، تشغيلات الطحن ونواتجها، نسبة الاستخلاص والفاقد، والصادر', ro()?'':btn('استلام شحنة قمح','millIn',{},'p')+btn('تشغيلة طحن','millRun')+btn('صرف طحين','newTransfer')) +
  `<div class="kpis">${kpi('رصيد القمح', wheat.map(p=>fmt(balance(millWh.id,p.id)/1000,2)+' طن').join(' / ') || '0', '◍', '#f97316', 'mill')}${kpi('قمح مطحون (مسجّل)', fmt(tin/1000,2)+' طن','⚙','#1d4ed8','mill')}${kpi('نسبة الاستخلاص', tin?fmt(tout/tin*100,1)+'٪':'—','％','#0d9488','mill')}${kpi('عدد التشغيلات', runs.length,'#','#8b5cf6','mill')}</div>
  <div class="card">${table('mill',['المرجع','التاريخ','القمح الداخل','طحين','نخالة','فاقد','الاستخلاص','تكلفة التشغيل','المنفّذ'], runs.map(r=>[r.ref,r.date,fmt(r.inKg)+' كغ',fmt(r.flourKg)+' كغ',fmt(r.branKg)+' كغ',`<span class="pill bad">${fmt(r.lossKg)} كغ (${fmt(r.lossKg/r.inKg*100,1)}٪)</span>`,fmt(r.flourKg/r.inKg*100,1)+'٪',jod(r.cost),esc(r.by)]),'سجّل أول تشغيلة طحن من الزر أعلاه')}</div>`;
};

V.farm = () => {
  const STAT = ['تم التخطيط للزراعة','تمت الزراعة','في مرحلة النمو','يحتاج إلى عناية','جاهز للحصاد','تم الحصاد','انتهى الموسم'];
  return page('المزرعة والمحاصيل','المزارع والقطع والمحاصيل والموارد المستهلكة وتكلفة كل محصول', addBtn('مزرعة جديدة','editFarm') + addBtn('محصول جديد','editCrop')) +
  `<div class="grid">${S.farms.map(f=>`<div class="card c4"><h3>${esc(f.name)} ${pill(f.status)}</h3><p class="hint">${esc(f.country)} · ${esc(f.city)} · ${fmt(f.area)} دونم · ${esc(f.land)} · ${f.plots} قطع · المسؤول: ${esc(f.manager)}</p>${f.lat?`<a href="https://www.openstreetmap.org/?mlat=${f.lat}&mlon=${f.lng}#map=13/${f.lat}/${f.lng}" target="_blank" rel="noopener">الموقع على الخريطة ↗</a>`:''} ${ro()?'':btn('تعديل','editFarm',{id:f.id},'s')}</div>`).join('')}</div>
  <div class="card" style="margin-top:16px"><h3>المحاصيل</h3>${table('crops',['المحصول','المزرعة','المساحة','الزراعة','الحصاد المتوقع','المتوقع','الفعلي','التالف','التكلفة','الحالة',''], S.crops.map(c=>{ const cost = c.res.reduce((a,r)=>a+ +r.cost,0); return [`<b>${esc(c.name)}</b>`,esc((S.farms.find(f=>f.id===c.farm)||{}).name),fmt(c.area)+' دونم',c.planted,c.harvest,fmt(c.expected)+' كغ',fmt(c.actual)+' كغ'+(c.actual?` <span class="hint">(${fmt(c.actual/c.expected*100,0)}٪)</span>`:''),fmt(c.damaged)+' كغ',jod(cost)+(c.actual?`<div class="hint">${jod(cost/c.actual)}/كغ</div>`:''),pill(c.status), ro()?'':btn('مورد/نشاط','cropRes',{id:c.id},'s')+(c.status!=='تم الحصاد'?btn('حصاد','harvest',{id:c.id},'s g'):'')+btn('تعديل','editCrop',{id:c.id},'s')]; }))}</div>`;
};

const RQ = ['مسودة','مرسل للإدارة','قيد المراجعة','موافق عليه','مرفوض','قيد التجهيز','جاهز للتوزيع','تم التسليم','تم الاستلام','مغلق'];
V.requests = () => {
  const list = S.requests.filter(r=>myBranches().includes(r.branch)).slice().reverse(); const admin = ['admin','dispatch','warehouse'].includes(me().role);
  return page('الطلبات الداخلية','طلبات الفروع من الإدارة: موافقة كاملة أو جزئية، تحديد المستودع، تعيين السائق، وتتبع كامل', addBtn('طلب جديد','newReq') + exportBtns('requests')) +
  (list.length ? list.map(r=>{
    const acts = [];
    if(!ro()){
      if(r.status==='مسودة') acts.push(btn('إرسال للإدارة','reqSet',{id:r.id,s:'مرسل للإدارة'},'p'));
      if(admin && r.status==='مرسل للإدارة') acts.push(btn('بدء المراجعة','reqSet',{id:r.id,s:'قيد المراجعة'}));
      if(admin && ['مرسل للإدارة','قيد المراجعة'].includes(r.status)) acts.push(btn('موافقة / اعتماد جزئي','reqApprove',{id:r.id},'g'), btn('رفض','reqReject',{id:r.id},'d'));
      if(admin && r.status==='موافق عليه') acts.push(btn('بدء التجهيز','reqSet',{id:r.id,s:'قيد التجهيز'}));
      if(admin && r.status==='قيد التجهيز') acts.push(btn('تعيين سائق وجاهز للتوزيع','reqAssign',{id:r.id},'p'));
      if(r.status==='تم التسليم' && myBranches().includes(r.branch)) acts.push(btn('تأكيد الاستلام في الفرع','reqSet',{id:r.id,s:'تم الاستلام'},'g'));
      if(admin && r.status==='تم الاستلام') acts.push(btn('إغلاق الطلب','reqSet',{id:r.id,s:'مغلق'}));
      if(!['مغلق','مرفوض','تم التسليم','تم الاستلام'].includes(r.status)) acts.push(btn(r.hold?'استئناف':'تعليق','reqHold',{id:r.id},'s'));
    }
    acts.push(btn('السجل','reqHist',{id:r.id},'s'), btn('⎙ إذن صرف','printReq',{id:r.id},'s'));
    return `<div class="task"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${r.ref} — ${esc(br(r.branch).name)}</b><span>${pill(r.status)} ${r.hold?pill('معلّق'):''}</span></div>
    <div class="row"><span>التاريخ <b>${r.date}</b></span><span>مطلوب قبل <b>${r.needBy||'—'}</b></span><span>مستودع الصرف <b>${esc(r.wh?wh(r.wh).name:'—')}</b></span><span>السائق <b>${esc(r.driver?drv(r.driver).name:'—')}</b></span>${r.reason?`<span>سبب الرفض <b>${esc(r.reason)}</b></span>`:''}</div>
    ${table('ri'+r.id,['الصنف','المطلوب','المعتمد','المشحون','المستلم'], r.items.map(i=>[esc(prod(i.prod).name),fmt(i.req)+' '+esc(i.unit),fmt(i.app),fmt(i.shp),fmt(i.rcv)]))}
    <div class="acts" style="margin-top:10px">${acts.join('')}</div></div>`; }).join('') : '<div class="card empty">لا توجد طلبات</div>');
};

V.deliveries = () => {
  const u = me(); let list = S.deliveries.slice().reverse(); if(u.role==='driver') list = list.filter(d=>d.driver===u.driver);
  return page(u.role==='driver'?'مهامي':'التوزيع والرحلات', u.role==='driver'?'المهام المخصصة لك فقط. أكّد الاستلام من المصدر ثم التسليم للفرع.':'متابعة الشحنات من المصدر حتى تسليمها للفروع', u.role==='driver'?'':exportBtns('deliveries')) +
  (list.length ? list.map(d=>{ const b = br(d.to); const r = S.requests.find(x=>x.id===d.req) || {items:[]};
    return `<div class="task"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${d.ref} → ${esc(b.name)}</b>${pill(d.status)}</div>
    <div class="row"><span>الطلب <b>${esc(r.ref||'')}</b></span><span>من <b>${esc(wh(d.from).name)}</b></span><span>العنوان <b>${esc(b.city+' – '+b.address)}</b></span><span>السائق <b>${esc(drv(d.driver).name)} · ${esc(drv(d.driver).plate)}</b></span><span>الموعد <b>${d.date}</b></span></div>
    ${table('di'+d.id,['الصنف','المعتمد','المستلم من المصدر','المسلَّم','المرتجع'], r.items.filter(i=>i.app>0).map(i=>[esc(prod(i.prod).name),fmt(i.app)+' '+esc(i.unit),fmt(i.shp),fmt(i.rcv),fmt(i.ret||0)]))}
    ${d.pickup?`<p class="hint">✓ استُلمت من المصدر ${d.pickup.at} — المسؤول: ${esc(d.pickup.person)}</p>`:''}${d.drop?`<p class="hint">✓ سُلّمت ${d.drop.at} — المستلم: ${esc(d.drop.person)}${d.drop.note?' — '+esc(d.drop.note):''}</p>`:''}
    <div class="acts" style="margin-top:10px">${b.lat?`<a class="btn" href="https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}" target="_blank" rel="noopener">الاتجاهات ↗</a>`:''}${!ro() && d.status==='بانتظار الاستلام من المصدر'?btn('تأكيد استلام الشحنة','pickup',{id:d.id},'p'):''}${!ro() && d.status==='قيد التوصيل'?btn('تأكيد التسليم','dropoff',{id:d.id},'g'):''}</div></div>`; }).join('') : '<div class="card empty">لا توجد مهام توزيع حالياً</div>');
};

V.drivers = () => page('السائقون والمركبات','حسابات السائقين ومركباتهم وحالة كل منهم', addBtn('سائق جديد','editDriver')) +
  `<div class="card">${table('drivers',['الاسم','الهاتف','رقم المركبة','نوع المركبة','مهام مفتوحة','الحالة',''], S.drivers.map(d=>[`<b>${esc(d.name)}</b>`,esc(d.phone),esc(d.plate),esc(d.vtype),S.deliveries.filter(x=>x.driver===d.id && x.status!=='تم التسليم').length,pill(d.status), ro()?'':btn('تعديل','editDriver',{id:d.id},'s')]))}</div>`;

V.suppliers = () => page('الموردون','الموردون وشروط الدفع والأصناف التي يوردونها', addBtn('مورد جديد','editSup') + (ro()?'':btn('استلام بضاعة من مورد','newTx',{type:'شراء'}))) +
  `<div class="card">${table('suppliers',['المورد','الدولة','الهاتف','الأصناف','شروط الدفع',''], S.suppliers.map(s=>[`<b>${esc(s.name)}</b>`,esc(s.country),esc(s.phone),esc(s.items),esc(s.terms), ro()?'':btn('تعديل','editSup',{id:s.id},'s')]))}</div>`;

V.quotas = () => { const qs = S.quotas.filter(q=>myBranches().includes(q.branch)); return page('الحصص','الحصة المحددة مقابل الاستهلاك الفعلي لكل فرع وصنف، مع التنبيه عند الاقتراب والتجاوز', addBtn('حصة جديدة','editQuota')) +
  `<div class="card"><h3>الاستهلاك مقابل الحصة <small>الفترة الحالية</small></h3>${bars(qs.map(q=>{ const u = quotaUse(q); return [br(q.branch).name.replace('فرع ','')+' · '+prod(q.prod).name, Math.round(u.pct), u.pct>100]; }),'٪')}</div>
  <div class="card" style="margin-top:16px">${table('quotas',['الفرع','الصنف','النوع','الحصة','المستهلك','المتبقي','النسبة','الحالة',''], qs.map(q=>{ const u = quotaUse(q), p = prod(q.prod), f = factor(p,q.unit); const st = u.pct>100?'<span class="pill bad">تجاوز</span>':u.pct>=S.settings.warnPct?'<span class="pill warn">اقتراب</span>':pill('ضمن الحصة'); return [esc(br(q.branch).name),esc(p.name),esc(q.period)+(q.from?`<div class="hint">${q.from} → ${q.to}</div>`:''),fmt(q.qty)+' '+esc(q.unit)+(q.extra?` <span class="hint">+ استثناء ${fmt(q.extra/f)}</span>`:''),fmt(u.used/f,1)+' '+esc(q.unit),fmt((u.lim-u.used)/f,1)+' '+esc(q.unit),fmt(u.pct,0)+'٪',st, ro()?'':btn('تعديل','editQuota',{id:q.id},'s')+btn('استثناء','quotaEx',{id:q.id},'s')]; }))}</div>`; };

V.reports = () => {
  const t = tab.rep || {type:'consumption', from:daysAgo(6), to:today(), branch:''};
  const rows = reportRows(t);
  return page('التقارير','تقارير يومية وأسبوعية وشهرية وسنوية أو لفترة مخصصة، لفرع واحد أو لجميع الفروع، قابلة للتصدير', exportBtns('report')) +
  `<div class="card no-print" style="margin-bottom:16px"><div class="db" style="padding:0;grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">
    <label>نوع التقرير<select id="rt">${Object.entries(REPORTS).map(([k,v])=>`<option value="${k}" ${k===t.type?'selected':''}>${v[0]}</option>`).join('')}</select></label>
    <label>الفترة<select id="rp"><option value="">مخصصة</option><option value="0">يومي</option><option value="6">أسبوعي</option><option value="29">شهري</option><option value="364">سنوي</option></select></label>
    <label>من<input id="rf" type="date" value="${t.from}"></label><label>إلى<input id="rto" type="date" value="${t.to}"></label>
    <label>الفرع<select id="rb"><option value="">${me().role==='manager'?'فرعي':'جميع الفروع'}</option>${S.branches.filter(b=>myBranches().includes(b.id)).map(b=>`<option value="${b.id}" ${b.id===t.branch?'selected':''}>${esc(b.name)}</option>`).join('')}</select></label>
  </div><div class="acts" style="margin-top:12px">${btn('عرض التقرير','runRep',{},'p')}</div></div>
  <div class="card"><h3>${REPORTS[t.type][0]} <small>${t.from} → ${t.to} · ${esc(t.branch?br(t.branch).name:'جميع الفروع المسموحة')}</small></h3>${table('report', rows.cols, rows.rows, 'لا توجد بيانات في هذه الفترة')}</div>`;
};
const REPORTS = {consumption:['تقرير الاستهلاك',['استهلاك']], production:['تقرير الإنتاج',['إنتاج','دفعة إنتاج']], sales:['تقرير المبيعات',['مبيعات']], waste:['تقرير الهدر والإتلاف',['هدر']], inout:['تقرير الوارد والصادر',null], stock:['تقرير المخزون الحالي',null], requests:['تقرير الطلبات',null], quotas:['تقرير الحصص',null], cost:['تقرير تكاليف الإنتاج',null], crops:['تقرير المزرعة والمحاصيل',null]};
function reportRows(t){
  let whs = myWhs(); if(t.branch) whs = whs.filter(w=>wh(w).branchId===t.branch);
  const tx = S.tx.filter(x=>whs.includes(x.wh) && x.date>=t.from && x.date<=t.to);
  const types = REPORTS[t.type][1];
  if(types){ const g = {}; for(const x of tx.filter(x=>types.includes(x.type))){ const k = x.wh+'|'+x.prod; g[k] = g[k] || {wh:x.wh,prod:x.prod,base:0,val:0,n:0}; g[k].base += x.base; g[k].val += x.base*(t.type==='sales'?prod(x.prod).price:x.cost); g[k].n++; }
    const list = Object.values(g); const tot = list.reduce((a,r)=>a+r.val,0);
    return {cols:['المستودع','الصنف','الكمية','بالشوال','عدد الحركات','القيمة'], rows:list.map(r=>{ const p = prod(r.prod); return [esc(wh(r.wh).name),esc(p.name),fmt(r.base)+' '+p.base,p.packs['شوال']?fmt(r.base/p.packs['شوال'],1):'—',r.n,jod(r.val)]; }).concat(list.length?[['<b>الإجمالي</b>','','','','',`<b>${jod(tot)}</b>`]]:[])}; }
  if(t.type==='inout'){ const g = {}; for(const x of tx){ const k = x.prod; g[k] = g[k] || {i:0,o:0}; x.dir>0 ? g[k].i += x.base : g[k].o += x.base; } return {cols:['الصنف','الوارد','الصادر','الصافي'], rows:Object.entries(g).map(([k,v])=>{ const p = prod(k); return [esc(p.name),fmt(v.i)+' '+p.base,fmt(v.o)+' '+p.base,fmt(v.i-v.o)]; })}; }
  if(t.type==='stock'){ const bal = balances(); const rows = []; let tot = 0; for(const k in bal){ const [w,p] = k.split('|'); if(!whs.includes(w) || Math.abs(bal[k])<1e-6) continue; const pr = prod(p); tot += bal[k]*pr.cost; rows.push([esc(wh(w).name),esc(pr.name),esc(pr.sku),qtyTxt(pr,bal[k]),jod(pr.cost),jod(bal[k]*pr.cost)]); } if(rows.length) rows.push(['<b>الإجمالي</b>','','','','',`<b>${jod(tot)}</b>`]); return {cols:['المستودع','الصنف','SKU','الرصيد','تكلفة الوحدة','القيمة'], rows}; }
  if(t.type==='requests') return {cols:['المرجع','الفرع','التاريخ','الحالة','عدد الأصناف','المطلوب','المعتمد','المستلم'], rows:S.requests.filter(r=>myBranches().includes(r.branch) && (!t.branch||r.branch===t.branch) && r.date>=t.from && r.date<=t.to).map(r=>[r.ref,esc(br(r.branch).name),r.date,pill(r.status),r.items.length,r.items.reduce((a,i)=>a+i.req,0),r.items.reduce((a,i)=>a+i.app,0),r.items.reduce((a,i)=>a+i.rcv,0)])};
  if(t.type==='quotas') return {cols:['الفرع','الصنف','الفترة','الحصة','المستهلك','النسبة'], rows:S.quotas.filter(q=>myBranches().includes(q.branch)&&(!t.branch||q.branch===t.branch)).map(q=>{ const u = quotaUse({...q,from:t.from,to:t.to}); const f = factor(q.prod,q.unit); return [esc(br(q.branch).name),esc(prod(q.prod).name),q.period,fmt(q.qty)+' '+q.unit,fmt(u.used/f,1)+' '+q.unit,fmt(u.pct,0)+'٪']; })};
  if(t.type==='cost') return {cols:['التشغيلة','التاريخ','الوصفة','المستودع','الكمية','التكلفة','تكلفة الوحدة'], rows:S.batches.filter(b=>whs.includes(b.wh)&&b.date>=t.from&&b.date<=t.to).map(b=>[b.no,b.date,esc(b.recipe),esc(wh(b.wh).name),fmt(b.qty),jod(b.cost),jod(b.cost/b.qty)])};
  if(t.type==='crops') return {cols:['المحصول','المساحة','المتوقع','الفعلي','نسبة التحقق','التكلفة','التكلفة/كغ'], rows:S.crops.map(c=>{ const cost = c.res.reduce((a,r)=>a+ +r.cost,0); return [esc(c.name),fmt(c.area),fmt(c.expected),fmt(c.actual),c.expected?fmt(c.actual/c.expected*100,0)+'٪':'—',jod(cost),c.actual?jod(cost/c.actual):'—']; })};
  return {cols:[],rows:[]};
}

V.users = () => page('المستخدمون والصلاحيات','حسابات مستقلة لكل دور، ونطاق الفرع يحدد ما يراه المستخدم', addBtn('مستخدم جديد','editUser')) +
  `<div class="grid"><div class="card c8">${table('users',['الاسم','البريد','الدور','الفرع','الحالة',''], S.users.map(u=>[`<b>${esc(u.name)}</b>`,esc(u.email),ROLES[u.role],esc(u.branch?br(u.branch).name:'كل الفروع'),pill(u.status), ro()?'':btn('تعديل','editUser',{id:u.id},'s')+btn('الدخول كهذا المستخدم','switch',{id:u.id},'s')]))}</div>
  <div class="card c4"><h3>مصفوفة الصلاحيات</h3>${table('perm',['الدور','الأقسام المتاحة'], Object.entries(ROLES).map(([k,v])=>[`<b>${v}</b>`,`<span class="hint">${(ACCESS[k]||[]).map(p=>PAGES[p][0]).join('، ')}${READONLY.includes(k)?' — مشاهدة فقط':''}</span>`]))}</div></div>`;

V.audit = () => page('السجل الرقابي','كل عملية حساسة: من، متى، القيمة القديمة والجديدة. غير قابل للتعديل أو الحذف', exportBtns('audit')) +
  `<div class="card">${table('audit',['الوقت','المستخدم','العملية','المرجع','القيمة القديمة','القيمة الجديدة'], S.audit.slice(0,400).map(a=>[`<span class="num">${a.at}</span>`,esc(a.user),`<b>${esc(a.action)}</b>`,esc(a.entity),`<span class="hint">${esc(a.old)}</span>`,`<span class="hint">${esc(a.new)}</span>`]),'لا توجد عمليات مسجّلة بعد')}</div>`;

V.settings = () => page('الإعدادات','إعدادات النظام المركزية', '') +
  `<div class="grid"><div class="card c6"><h3>سياسات المخزون</h3>
  <p><label><input type="checkbox" id="sneg" ${S.settings.allowNegative?'checked':''}> السماح بالصرف بأكثر من الرصيد (غير مستحسن)</label></p>
  <p><label>نسبة التنبيه عند الاقتراب من الحصة ٪ <input id="swp" type="number" value="${S.settings.warnPct}" style="width:90px;padding:8px;border-radius:8px;border:1px solid var(--line)"></label></p>
  <p>العملة الأساسية: <b>الدينار الأردني (د.أ – JOD)</b></p>${btn('حفظ الإعدادات','saveSettings',{},'p')}</div>
  <div class="card c6"><h3>البيانات</h3><p class="hint">كل البيانات محفوظة محلياً في هذا المتصفح فقط ولا تُرسل لأي خادم. خذ نسخة احتياطية بانتظام.</p><div class="acts">${btn('⇩ نسخة احتياطية (JSON)','backup')}<label class="btn">⇧ استعادة نسخة<input type="file" id="restore" accept="application/json" hidden></label>${btn('إعادة البيانات التجريبية','reset',{},'d')}</div></div></div>`;

/* ---------- الإجراءات ---------- */
const A = {};
const branchOpts = () => S.branches.map(b=>[b.id,b.name]);
const whOpts = (f) => S.warehouses.filter(w=>myWhs().includes(w.id) && w.type!=='نقل' && (!f||f(w))).map(w=>[w.id,w.name]);
const transitWh = () => S.warehouses.find(w=>w.type==='نقل');

A.go = d => { location.hash = d.p; };
A.menu = () => document.body.classList.toggle('open');
A.tab = d => { tab[d.g] = d.v; render(); };
A.addrow = (d, el) => el.closest('.items').querySelector('.rows').insertAdjacentHTML('beforeend', itemRow());
A.delrow = (d, el) => { const rows = el.closest('.rows'); if(rows.children.length > 1) el.closest('.ir').remove(); };
A.switch = d => { S.me = d.id; save(); location.hash = can('dash') ? 'dash' : 'deliveries'; render(); toast('تم الدخول كـ ' + me().name); };
A.notes = () => { const mine = S.notes.filter(n=>n.to==='all'||n.to===me().role||n.to===me().id||(me().role==='admin')); mine.forEach(n=>n.read=true); save(); form('الإشعارات',[{t:'html',html:mine.length?`<ul class="feed">${mine.slice(0,40).map(n=>`<li>${esc(n.text)}<small>${n.at}</small></li>`).join('')}</ul>`:'<div class="empty">لا توجد إشعارات</div>'}],{},()=>{},'تم'); render(); };

A.editBranch = d => { const b = S.branches.find(x=>x.id===d.id) || {status:'نشط',country:'الأردن'}; form(b.id?'تعديل فرع':'فرع جديد',[{k:'name',l:'اسم الفرع',req:1},{k:'code',l:'رقم/رمز الفرع',req:1},{k:'type',l:'نوع النشاط',t:'select',o:['محل','محل ومخبز','مخبز','مطحنة','إنتاج','مستودع','إدارة']},{k:'country',l:'الدولة',t:'select',o:['الأردن','سوريا','لبنان','العراق','فلسطين','السعودية','أخرى']},{k:'city',l:'المدينة',req:1},{k:'address',l:'العنوان التفصيلي',w:1},{k:'lat',l:'خط العرض',t:'number'},{k:'lng',l:'خط الطول',t:'number'},{k:'manager',l:'اسم المدير'},{k:'phone',l:'الهاتف'},{k:'email',l:'البريد الإلكتروني',t:'email'},{k:'status',l:'الحالة',t:'select',o:['نشط','معطل']},{t:'html',html:'<p class="hint">للحصول على الإحداثيات: افتح الموقع على خرائط Google، اضغط مطولاً على المكان وانسخ الرقمين.</p>'}], b, v => {
  if(S.branches.some(x=>x.code===v.code && x.id!==b.id)) throw new Error('رمز الفرع مستخدم مسبقاً');
  if(b.id){ audit('تعديل فرع', b.name, {...b}, v); Object.assign(b, v); } else { const nb = {id:uid(),...v,created:today()}; S.branches.push(nb); S.warehouses.push({id:uid(),name:'مستودع '+v.name,type:'فرع',branchId:nb.id}); audit('إنشاء فرع', v.name, null, v); toast('تم إنشاء الفرع ومستودعه'); } }); };
A.toggleBranch = d => { const b = S.branches.find(x=>x.id===d.id); const o = b.status; b.status = o==='نشط'?'معطل':'نشط'; audit('تغيير حالة فرع', b.name, {status:o}, {status:b.status}); save(); render(); };
A.editWh = () => form('مستودع جديد',[{k:'name',l:'اسم المستودع',req:1},{k:'type',l:'النوع',t:'select',o:['رئيسي','فرع','مخبز','مطحنة','مزرعة']},{k:'branchId',l:'يتبع الفرع',t:'select',o:branchOpts()}],{},v=>{ S.warehouses.push({id:uid(),...v}); audit('إنشاء مستودع', v.name, null, v); });
A.newCat = () => form('تصنيف جديد',[{k:'name',l:'اسم التصنيف',req:1}],{},v=>{ if(S.cats.includes(v.name)) throw new Error('موجود مسبقاً'); S.cats.push(v.name); audit('إنشاء تصنيف', v.name); });
A.editProd = d => { const p = S.products.find(x=>x.id===d.id) || {base:'كغ',status:'نشط',packs:{}}; const pk = Object.entries(p.packs).map(([k,v])=>k+'='+v).join('، ');
  form(p.id?'تعديل صنف':'صنف جديد',[{k:'name',l:'اسم الصنف',req:1},{k:'sku',l:'رمز الصنف SKU',req:1},{k:'cat',l:'التصنيف',t:'select',o:S.cats},{k:'base',l:'الوحدة الأساسية',t:'select',o:[['كغ','كيلوغرام'],['لتر','لتر'],['حبة','حبة']]},{k:'packs',l:'وحدات التعبئة (مثال: شوال=50، باكيت=0.5)',w:1},{k:'cost',l:'التكلفة (د.أ / وحدة أساسية)',t:'number'},{k:'price',l:'سعر البيع (د.أ)',t:'number'},{k:'min',l:'الحد الأدنى',t:'number'},{k:'max',l:'الحد الأعلى',t:'number'},{k:'shelf',l:'الصلاحية (يوم)',t:'number'},{k:'status',l:'الحالة',t:'select',o:['نشط','معطل']},{k:'desc',l:'الوصف',t:'textarea'}], {...p, packs:pk}, v => {
    if(S.products.some(x=>x.sku===v.sku && x.id!==p.id)) throw new Error('SKU مستخدم مسبقاً');
    const packs = {}; String(v.packs||'').split(/[،,]/).map(s=>s.trim()).filter(Boolean).forEach(s=>{ const [k,n] = s.split('='); if(!k || !(+n>0)) throw new Error('صيغة وحدة التعبئة غير صحيحة: ' + s); packs[k.trim()] = +n; });
    const nv = {...v, packs, cost:+v.cost||0, price:+v.price||0, min:+v.min||0, max:+v.max||0, shelf:+v.shelf||0};
    if(p.id){ audit('تعديل صنف', p.name, {cost:p.cost,packs:p.packs,min:p.min}, {cost:nv.cost,packs,min:nv.min}); Object.assign(p, nv); } else { S.products.push({id:uid(),branches:'all',...nv}); audit('إنشاء صنف', v.name, null, nv); } }); };
A.prodLedger = d => { const p = prod(d.id); let run = 0; const rows = S.tx.filter(t=>t.prod===p.id && myWhs().includes(t.wh)).map(t=>{ run += t.dir*t.base; return [t.date,esc(t.type),esc(wh(t.wh).name),(t.dir>0?'+':'−')+fmt(t.qty)+' '+t.unit,fmt(run)]; }).reverse().slice(0,100);
  form('سجل حركة: ' + p.name,[{t:'html',html:table('pl',['التاريخ','النوع','المستودع','الكمية','الرصيد التراكمي'],rows)}],{},()=>{},'إغلاق'); };

const TXT = [['شراء',1],['وارد',1],['مرتجع',1],['تسوية زيادة',1],['صرف',-1],['استهلاك',-1],['هدر',-1],['تسوية نقص',-1]];
A.newTx = d => { const p0 = S.products[0]; form('حركة مخزنية جديدة',[{k:'type',l:'نوع الحركة',t:'select',o:TXT.map(t=>t[0])},{k:'wh',l:'المستودع',t:'select',o:whOpts()},{k:'prod',l:'الصنف',t:'select',o:prodOpts(),dep:'unit'},{k:'unit',l:'الوحدة',t:'select',o:unitsFor(p0)},{k:'qty',l:'الكمية',t:'number',req:1},{k:'date',l:'التاريخ',t:'date'},{k:'note',l:'ملاحظات / السبب / رقم الفاتورة',t:'textarea'}], {type:d.type||'وارد'}, v => {
  const dir = TXT.find(t=>t[0]===v.type)[1]; if(['هدر','تسوية نقص','تسوية زيادة'].includes(v.type) && !v.note) throw new Error('يجب ذكر السبب لهذا النوع من الحركات');
  const ref = post([{...v, dir}]); toast('تم الترحيل ' + ref); }, 'ترحيل الحركة'); };
A.newTransfer = () => { form('تحويل بين المستودعات',[{k:'from',l:'من مستودع',t:'select',o:whOpts()},{k:'to',l:'إلى مستودع',t:'select',o:S.warehouses.filter(w=>w.type!=='نقل').map(w=>[w.id,w.name])},{k:'items',l:'الأصناف',t:'items'},{k:'note',l:'ملاحظات',t:'textarea'}],{},v=>{
  if(v.from===v.to) throw new Error('لا يمكن التحويل لنفس المستودع'); if(!v.items.length) throw new Error('أضف صنفاً واحداً على الأقل');
  const lines = v.items.flatMap(i=>[{wh:v.from,prod:i.prod,qty:i.qty,unit:i.unit,dir:-1,type:'تحويل صادر',note:v.note},{wh:v.to,prod:i.prod,qty:i.qty,unit:i.unit,dir:1,type:'تحويل وارد',note:v.note}]);
  toast('تم التحويل ' + post(lines)); }, 'تنفيذ التحويل'); };
A.reverse = d => { const t = S.tx.find(x=>x.id===d.id); confirmBox(`عكس الحركة ${t.ref} (${t.type} ${fmt(t.qty)} ${t.unit} ${prod(t.prod).name})؟ سيتم إنشاء حركة تصحيحية ولن يُحذف الأصل.`, () => {
  post([{wh:t.wh,prod:t.prod,qty:t.qty,unit:t.unit,dir:-t.dir,type:'حركة عكسية',note:'عكس '+t.ref}]); t.rev = true; toast('تم إنشاء الحركة العكسية'); }); };
A.newCount = () => { const p0 = S.products[0]; form('جرد مخزون',[{k:'wh',l:'المستودع',t:'select',o:whOpts()},{k:'prod',l:'الصنف',t:'select',o:prodOpts(),dep:'unit'},{k:'unit',l:'وحدة العد',t:'select',o:unitsFor(p0)},{k:'qty',l:'الكمية المعدودة فعلياً',t:'number',req:1},{k:'reason',l:'سبب الفرق إن وجد',t:'textarea'}],{},v=>{
  const exp = balance(v.wh, v.prod), act = +v.qty * factor(v.prod, v.unit), diff = act - exp; const ref = nextRef('CNT');
  if(Math.abs(diff) > 1e-6){ if(!v.reason) throw new Error(`يوجد فرق ${fmt(diff)} ${prod(v.prod).base} — اذكر السبب`); post([{wh:v.wh,prod:v.prod,qty:Math.abs(diff),unit:baseName(prod(v.prod)),dir:diff>0?1:-1,type:diff>0?'تسوية زيادة':'تسوية نقص',note:'جرد '+ref+': '+v.reason}]); notify(`فرق جرد ${fmt(diff)} في ${prod(v.prod).name} – ${wh(v.wh).name}`); }
  S.counts.push({id:uid(),ref,date:today(),wh:v.wh,prod:v.prod,exp,act,reason:v.reason,by:me().name}); toast(Math.abs(diff)>1e-6?'تم الجرد والتسوية':'الجرد مطابق ✓'); }, 'اعتماد الجرد'); };

A.useFlour = () => { const fl = S.products.filter(p=>p.cat==='طحين'); form('تسجيل استهلاك طحين',[{k:'wh',l:'المستودع / الفرع',t:'select',o:whOpts(w=>['فرع','مخبز'].includes(w.type))},{k:'prod',l:'نوع الطحين',t:'select',o:fl.map(p=>[p.id,p.name]),dep:'unit'},{k:'unit',l:'الوحدة',t:'select',o:unitsFor(fl[0])},{k:'qty',l:'الكمية',t:'number',req:1},{k:'date',l:'التاريخ',t:'date'}],{unit:'شوال'},v=>{ quotaGuard(v); toast('تم التسجيل ' + post([{...v,dir:-1,type:'استهلاك'}])); }); };
function quotaGuard(v){ const w = wh(v.wh); const qs = S.quotas.filter(q=>q.branch===w.branchId && q.prod===v.prod); for(const q of qs){ const u = quotaUse(q); const after = u.used + v.qty*factor(v.prod,v.unit); if(after > u.lim) notify(`تجاوز الحصة ${q.period}: ${br(q.branch).name} – ${prod(q.prod).name} (${fmt(after/u.lim*100,0)}٪)`); else if(after/u.lim*100 >= S.settings.warnPct) notify(`اقتراب من الحصة: ${br(q.branch).name} – ${prod(q.prod).name} (${fmt(after/u.lim*100,0)}٪)`, 'all'); } }
A.newSale = () => { const fp = S.products.filter(p=>['مخبوزات','حلويات','طحين'].includes(p.cat)); form('تسجيل مبيعات',[{k:'wh',l:'المستودع',t:'select',o:whOpts()},{k:'prod',l:'الصنف',t:'select',o:fp.map(p=>[p.id,p.name]),dep:'unit'},{k:'unit',l:'الوحدة',t:'select',o:unitsFor(fp[0])},{k:'qty',l:'الكمية',t:'number',req:1},{k:'date',l:'التاريخ',t:'date'}],{},v=>{ toast('تم ' + post([{...v,dir:-1,type:'مبيعات'}])); }); };
A.newWaste = () => { const p0 = S.products[0]; form('تسجيل هدر / إتلاف',[{k:'wh',l:'المستودع',t:'select',o:whOpts()},{k:'prod',l:'الصنف',t:'select',o:prodOpts(),dep:'unit'},{k:'unit',l:'الوحدة',t:'select',o:unitsFor(p0)},{k:'qty',l:'الكمية',t:'number',req:1},{k:'reason',l:'سبب الهدر',t:'select',o:['تالف','منتهي الصلاحية','مرتجع غير صالح','خطأ إنتاج','أخرى']},{k:'note',l:'تفاصيل',t:'textarea'}],{},v=>{ toast('تم ' + post([{...v,dir:-1,type:'هدر',note:v.reason+(v.note?' – '+v.note:'')}])); }); };

A.editRecipe = d => { const r = S.recipes.find(x=>x.id===d.id); const v0 = r ? r.versions[r.versions.length-1] : {out:100,ings:[]};
  form(r?'تعديل الوصفة (سيُحفظ كإصدار جديد)':'وصفة جديدة',[{k:'name',l:'اسم الوصفة',req:1},{k:'prod',l:'المنتج الناتج',t:'select',o:prodOpts(p=>['مخبوزات','حلويات','طحين'].includes(p.cat))},{k:'out',l:'الكمية الناتجة (بالوحدة الأساسية للمنتج)',t:'number',req:1},{k:'prep',l:'وقت التحضير (دقيقة)',t:'number'},{k:'ings',l:'المقادير',t:'items'}], {name:r?.name, prod:r?.prod, out:v0.out, prep:v0.prep, ings:v0.ings}, v => {
    if(!v.ings.length) throw new Error('أضف مقادير الوصفة'); const ver = {v:r?r.versions.length+1:1,date:today(),out:+v.out,prep:+v.prep||0,by:me().name,ings:v.ings};
    if(r){ audit('إصدار جديد لوصفة', r.name, {v:v0.v,ings:v0.ings}, ver); r.name = v.name; r.prod = v.prod; r.versions.push(ver); } else { S.recipes.push({id:uid(),name:v.name,prod:v.prod,versions:[ver]}); audit('إنشاء وصفة', v.name, null, ver); } }); };
A.versions = d => { const r = S.recipes.find(x=>x.id===d.id); form('إصدارات: ' + r.name,[{t:'html',html:r.versions.slice().reverse().map(v=>`<div class="task"><b>الإصدار ${v.v}</b> · ${v.date} · ${esc(v.by||'')} · ناتج ${fmt(v.out)}<div class="hint">${v.ings.map(i=>esc(prod(i.prod).name)+': '+fmt(i.qty)+' '+esc(i.unit)).join(' · ')}</div></div>`).join('')}],{},()=>{},'إغلاق'); };
A.produce = d => { const r = S.recipes.find(x=>x.id===d.id), v = r.versions[r.versions.length-1], p = prod(r.prod);
  const fields = [{k:'wh',l:'مستودع الإنتاج',t:'select',o:whOpts(w=>['فرع','مخبز','رئيسي'].includes(w.type))},{k:'qty',l:`الكمية المنتجة (${p.base})`,t:'number',req:1},{k:'molds',l:'عدد القوالب',t:'number'},{k:'date',l:'تاريخ الإنتاج',t:'date'},{t:'html',html:'<p class="hint">اتركها فارغة لاعتماد الاستهلاك النظري من الوصفة، أو اكتب الكمية الفعلية المستهلكة لتسجيل الفرق.</p>'}].concat(v.ings.map((i,n)=>({k:'act'+n,l:`فعلي: ${prod(i.prod).name} (${i.unit})`,t:'number'})));
  form('إنتاج دفعة: ' + r.name, fields, {}, f => {
    const k = +f.qty / v.out; if(!(k>0)) throw new Error('أدخل كمية الإنتاج'); const no = nextRef('BAT'); const vars = [];
    const lines = v.ings.map((i,n)=>{ const theo = i.qty*k; const act = f['act'+n] !== '' && f['act'+n] != null ? +f['act'+n] : theo; vars.push({name:prod(i.prod).name,d:(act-theo)*factor(i.prod,i.unit)}); return {wh:f.wh,prod:i.prod,qty:act,unit:i.unit,dir:-1,type:'استهلاك إنتاج',note:no}; }).filter(l=>l.qty>0 && prod(l.prod).name!=='ماء');
    const cost = lines.reduce((a,l)=>a+l.qty*factor(l.prod,l.unit)*prod(l.prod).cost,0);
    lines.push({wh:f.wh,prod:r.prod,qty:+f.qty,unit:baseName(p),dir:1,type:'إنتاج',note:no,date:f.date});
    post(lines, no); const exp = new Date(f.date); exp.setDate(exp.getDate() + (p.shelf||0));
    S.batches.push({id:uid(),no,date:f.date,recipe:r.name,v:v.v,wh:f.wh,qty:+f.qty,molds:+f.molds||0,exp:dstr(exp),cost,var:vars.filter(x=>Math.abs(x.d)>1e-6)}); tab.prod = 'batches'; toast('تم تسجيل الدفعة ' + no); }, 'اعتماد الإنتاج'); };

A.millIn = () => { const wheat = S.products.filter(p=>p.cat==='مواد خام' && p.packs['شوال'] && p.name.includes('قمح')); form('استلام شحنة قمح للمطحنة',[{k:'ship',l:'رقم الشحنة',req:1},{k:'sup',l:'المورد',t:'select',o:S.suppliers.map(s=>s.name)},{k:'prod',l:'نوع القمح',t:'select',o:wheat.map(p=>[p.id,p.name]),dep:'unit'},{k:'unit',l:'الوحدة',t:'select',o:unitsFor(wheat[0])},{k:'qty',l:'الكمية',t:'number',req:1},{k:'plate',l:'رقم المركبة'},{k:'by',l:'الموظف المستلم',req:1},{k:'date',l:'تاريخ الوصول',t:'date'}],{unit:'طن'},v=>{
  const w = S.warehouses.find(x=>x.type==='مطحنة'); toast('تم الاستلام ' + post([{wh:w.id,prod:v.prod,qty:v.qty,unit:v.unit,dir:1,type:'شراء',date:v.date,note:`شحنة ${v.ship} · ${v.sup} · مركبة ${v.plate} · استلم ${v.by}`}])); }); };
A.millRun = () => { const mw = S.warehouses.find(w=>w.type==='مطحنة'), main = S.warehouses.find(w=>w.type==='رئيسي'); const wheat = S.products.filter(p=>p.name.includes('قمح') && p.cat==='مواد خام'); const fl = S.products.filter(p=>p.cat==='طحين' && p.name!=='نخالة'); const bran = S.products.find(p=>p.name==='نخالة');
  form('تشغيلة طحن',[{k:'wheat',l:'القمح الداخل',t:'select',o:wheat.map(p=>[p.id,p.name])},{k:'inKg',l:'كمية القمح (كغ)',t:'number',req:1},{k:'flour',l:'نوع الطحين الناتج',t:'select',o:fl.map(p=>[p.id,p.name])},{k:'flourKg',l:'الطحين الناتج (كغ)',t:'number',req:1},{k:'branKg',l:'النخالة (كغ)',t:'number'},{k:'to',l:'يُخزَّن الطحين في',t:'select',o:whOpts(),},{k:'cost',l:'تكلفة التشغيل (د.أ)',t:'number'}],{to:main.id},v=>{
    const inKg = +v.inKg, fk = +v.flourKg, bk = +v.branKg || 0; if(fk + bk > inKg) throw new Error('النواتج أكبر من القمح الداخل'); const ref = nextRef('MILL');
    const lines = [{wh:mw.id,prod:v.wheat,qty:inKg,unit:'كيلوغرام',dir:-1,type:'تشغيلة طحن',note:ref},{wh:v.to,prod:v.flour,qty:fk,unit:'كيلوغرام',dir:1,type:'ناتج طحن',note:ref}]; if(bk) lines.push({wh:v.to,prod:bran.id,qty:bk,unit:'كيلوغرام',dir:1,type:'ناتج طحن',note:ref});
    post(lines, ref); S.millRuns.push({id:uid(),ref,date:today(),inKg,flourKg:fk,branKg:bk,lossKg:inKg-fk-bk,cost:+v.cost||0,by:me().name}); toast('تم تسجيل التشغيلة ' + ref); }, 'اعتماد التشغيلة'); };

A.editFarm = d => { const f = S.farms.find(x=>x.id===d.id) || {status:'نشطة',country:'الأردن'}; form(f.id?'تعديل مزرعة':'مزرعة جديدة',[{k:'name',l:'اسم المزرعة',req:1},{k:'country',l:'الدولة',t:'select',o:['الأردن','سوريا','لبنان','أخرى']},{k:'city',l:'المدينة'},{k:'area',l:'المساحة (دونم)',t:'number'},{k:'land',l:'نوع الأرض'},{k:'manager',l:'المسؤول'},{k:'plots',l:'عدد القطع',t:'number'},{k:'lat',l:'خط العرض',t:'number'},{k:'lng',l:'خط الطول',t:'number'},{k:'status',l:'الحالة',t:'select',o:['نشطة','متوقفة']}], f, v=>{ if(f.id){ audit('تعديل مزرعة', f.name, {...f}, v); Object.assign(f, v); } else { S.farms.push({id:uid(),...v}); audit('إنشاء مزرعة', v.name); } }); };
A.editCrop = d => { const c = S.crops.find(x=>x.id===d.id) || {status:'تم التخطيط للزراعة',res:[],actual:0,damaged:0,stored:0}; form(c.id?'تعديل محصول':'محصول جديد',[{k:'name',l:'المحصول',t:'select',o:['قمح طري','قمح قاسي','شعير','ذرة','خضروات','فواكه','أخرى']},{k:'farm',l:'المزرعة',t:'select',o:S.farms.map(f=>[f.id,f.name])},{k:'area',l:'المساحة المزروعة (دونم)',t:'number'},{k:'seed',l:'كمية البذور (طن)',t:'number'},{k:'planted',l:'تاريخ الزراعة',t:'date'},{k:'harvest',l:'الحصاد المتوقع',t:'date'},{k:'expected',l:'الإنتاج المتوقع (كغ)',t:'number'},{k:'status',l:'الحالة',t:'select',o:['تم التخطيط للزراعة','تمت الزراعة','في مرحلة النمو','يحتاج إلى عناية','جاهز للحصاد','تم الحصاد','انتهى الموسم']}], c, v=>{ const nv = {...v, area:+v.area, expected:+v.expected, seed:+v.seed}; if(c.id){ audit('تعديل محصول', c.name, {status:c.status}, {status:v.status}); Object.assign(c, nv); } else S.crops.push({id:uid(),...c,...nv}); }); };
A.cropRes = d => { const c = S.crops.find(x=>x.id===d.id); form('تسجيل مورد / نشاط زراعي: ' + c.name,[{k:'type',l:'النوع',t:'select',o:['مياه','أسمدة','مبيدات','بذور','وقود','ساعات معدات','أجور عمال','صيانة']},{k:'qty',l:'الكمية',t:'number',req:1},{k:'unit',l:'الوحدة',t:'select',o:['م³','لتر','كغ','شوال','ساعة','يوم','مرة']},{k:'cost',l:'التكلفة (د.أ)',t:'number',req:1},{k:'date',l:'التاريخ',t:'date'}],{},v=>{ c.res.push({...v}); audit('مورد زراعي', c.name, null, v); }); };
A.harvest = d => { const c = S.crops.find(x=>x.id===d.id); form('تسجيل الحصاد: ' + c.name,[{k:'actual',l:'كمية الحصاد الفعلية (كغ)',t:'number',req:1},{k:'damaged',l:'التالف (كغ)',t:'number'},{k:'wh',l:'يُخزَّن في',t:'select',o:S.warehouses.filter(w=>['مزرعة','مطحنة','رئيسي'].includes(w.type)).map(w=>[w.id,w.name])}],{},v=>{
  c.actual = +v.actual; c.damaged = +v.damaged || 0; c.stored = c.actual - c.damaged; c.status = 'تم الحصاد'; let p = S.products.find(x=>x.name===c.name);
  if(!p){ p = {id:uid(),sku:'CRP-'+(S.products.length+1),name:c.name,cat:'مواد خام',base:'كغ',packs:{'شوال':50},cost:0,price:0,min:0,max:0,shelf:365,status:'نشط'}; S.products.push(p); }
  if(c.stored > 0) post([{wh:v.wh,prod:p.id,qty:c.stored,unit:'كيلوغرام',dir:1,type:'حصاد',note:c.name}]); toast('تم تسجيل الحصاد وإدخاله للمخزون'); }); };

A.newReq = () => { const u = me(); form('طلب مواد من الإدارة',[{k:'branch',l:'الفرع',t:'select',o:S.branches.filter(b=>myBranches().includes(b.id)).map(b=>[b.id,b.name])},{k:'needBy',l:'مطلوب قبل',t:'date'},{k:'items',l:'الأصناف المطلوبة',t:'items'},{k:'note',l:'ملاحظات',t:'textarea'},{k:'send',l:'الحالة',t:'select',o:[['1','إرسال للإدارة مباشرة'],['0','حفظ كمسودة']]}],{branch:u.branch},v=>{
  if(!v.items.length) throw new Error('أضف صنفاً واحداً على الأقل'); const st = v.send==='1'?'مرسل للإدارة':'مسودة';
  const r = {id:uid(),ref:nextRef('REQ'),branch:v.branch,date:today(),needBy:v.needBy,note:v.note,status:st,wh:'',driver:'',items:v.items.map(i=>({prod:i.prod,unit:i.unit,req:i.qty,app:0,shp:0,rcv:0})),hist:[{s:st,by:me().name,at:nowStr()}]};
  S.requests.push(r); audit('إنشاء طلب', r.ref, null, {status:st}); if(st!=='مسودة') notify(`طلب جديد ${r.ref} من ${br(r.branch).name}`); toast('تم إنشاء الطلب ' + r.ref); }); };
function setReq(r, s, note){ const o = r.status; r.status = s; r.hist.push({s,by:me().name,at:nowStr(),note:note||''}); audit('تغيير حالة طلب', r.ref, {status:o}, {status:s,note}); }
A.reqSet = d => { const r = S.requests.find(x=>x.id===d.id); if(r.hold) return toast('الطلب معلّق — استأنفه أولاً');
  if(d.s==='تم الاستلام'){ setReq(r,'تم الاستلام'); notify(`تم استلام الطلب ${r.ref} في ${br(r.branch).name}`); }
  else { setReq(r, d.s); if(d.s==='مرسل للإدارة') notify(`طلب جديد ${r.ref} من ${br(r.branch).name}`); }
  save(); render(); };
A.reqHold = d => { const r = S.requests.find(x=>x.id===d.id); r.hold = !r.hold; r.hist.push({s:r.hold?'تعليق':'استئناف',by:me().name,at:nowStr()}); audit(r.hold?'تعليق طلب':'استئناف طلب', r.ref); save(); render(); };
A.reqApprove = d => { const r = S.requests.find(x=>x.id===d.id);
  form('اعتماد الطلب ' + r.ref,[{k:'wh',l:'مستودع الصرف',t:'select',o:whOpts(w=>w.type!=='فرع')}].concat(r.items.map((i,n)=>{ const p = prod(i.prod); return {k:'a'+n,l:`${p.name}: المطلوب ${fmt(i.req)} ${i.unit} — المعتمد (${i.unit})`,t:'number'}; })).concat([{t:'html',html:'<p class="hint">اكتب صفراً لعدم اعتماد صنف. الكمية الأقل من المطلوب تُسجَّل كاعتماد جزئي.</p>'}]),
  Object.fromEntries(r.items.map((i,n)=>['a'+n,i.req])), v => {
    r.items.forEach((i,n)=>{ i.app = Math.max(0, +v['a'+n] || 0); }); if(!r.items.some(i=>i.app>0)) throw new Error('لم يُعتمد أي صنف — استخدم الرفض بدلاً من ذلك');
    for(const i of r.items) if(i.app > 0){ const have = balance(v.wh, i.prod), need = i.app*factor(i.prod,i.unit); if(need > have) throw new Error(`رصيد ${prod(i.prod).name} في ${wh(v.wh).name} غير كافٍ (${fmt(have)} ${prod(i.prod).base})`); }
    r.wh = v.wh; const partial = r.items.some(i=>i.app < i.req); setReq(r,'موافق عليه', partial?'اعتماد جزئي':''); notify(`تمت الموافقة على الطلب ${r.ref}${partial?' (جزئياً)':''}`, 'manager'); }, 'اعتماد'); };
A.reqReject = d => { const r = S.requests.find(x=>x.id===d.id); form('رفض الطلب ' + r.ref,[{k:'reason',l:'سبب الرفض',t:'textarea'}],{},v=>{ if(!v.reason) throw new Error('سبب الرفض إلزامي'); r.reason = v.reason; setReq(r,'مرفوض',v.reason); notify(`تم رفض الطلب ${r.ref}: ${v.reason}`, 'manager'); }, 'رفض'); };
A.reqAssign = d => { const r = S.requests.find(x=>x.id===d.id); form('تعيين سائق — ' + r.ref,[{k:'driver',l:'السائق',t:'select',o:S.drivers.filter(x=>x.status==='نشط').map(x=>[x.id,x.name+' · '+x.plate])},{k:'date',l:'موعد التوصيل',t:'date'},{k:'note',l:'تعليمات التوصيل',t:'textarea'}],{},v=>{
  r.driver = v.driver; setReq(r,'جاهز للتوزيع'); const dl = {id:uid(),ref:nextRef('DLV'),req:r.id,driver:v.driver,from:r.wh,to:r.branch,date:v.date,note:v.note,status:'بانتظار الاستلام من المصدر'}; S.deliveries.push(dl);
  const du = S.users.find(u=>u.driver===v.driver); notify(`مهمة توصيل جديدة ${dl.ref} إلى ${br(r.branch).name}`, du?du.id:'driver'); audit('تعيين سائق', r.ref, null, {driver:drv(v.driver).name}); toast('تم إنشاء مهمة التوزيع ' + dl.ref); }); };
A.reqHist = d => { const r = S.requests.find(x=>x.id===d.id); form('سجل الطلب ' + r.ref,[{t:'html',html:`<ul class="feed">${r.hist.map(h=>`<li>${pill(h.s)} ${esc(h.by)} ${h.note?'— '+esc(h.note):''}<small>${h.at}</small></li>`).join('')}</ul>`}],{},()=>{},'إغلاق'); };
A.printReq = d => { const r = S.requests.find(x=>x.id===d.id); const w = window.open('', '_blank'); if(!w) return toast('اسمح بالنوافذ المنبثقة للطباعة');
  w.document.write(`<html dir="rtl"><head><title>${r.ref}</title><style>body{font-family:Tahoma,sans-serif;padding:30px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:8px;text-align:right}h1{margin:0}.sig{display:flex;justify-content:space-between;margin-top:60px}</style></head><body><h1>سنبلة — إذن صرف مواد</h1><p>رقم الطلب: <b>${r.ref}</b> · التاريخ: ${r.date} · الفرع: ${esc(br(r.branch).name)} · مستودع الصرف: ${esc(r.wh?wh(r.wh).name:'—')} · الحالة: ${esc(r.status)}</p><table><tr><th>الصنف</th><th>المطلوب</th><th>المعتمد</th><th>المشحون</th><th>المستلم</th><th>الوحدة</th></tr>${r.items.map(i=>`<tr><td>${esc(prod(i.prod).name)}</td><td>${i.req}</td><td>${i.app}</td><td>${i.shp}</td><td>${i.rcv}</td><td>${esc(i.unit)}</td></tr>`).join('')}</table><div class="sig"><span>توقيع أمين المستودع: ________</span><span>توقيع السائق: ________</span><span>توقيع المستلم: ________</span></div><script>print()<\/script></body></html>`); w.document.close(); };

A.pickup = d => { const dl = S.deliveries.find(x=>x.id===d.id), r = S.requests.find(x=>x.id===dl.req); const its = r.items.filter(i=>i.app>0);
  form('تأكيد استلام الشحنة من ' + wh(dl.from).name, its.map((i,n)=>({k:'q'+n,l:`${prod(i.prod).name} (${i.unit}) — المعتمد ${fmt(i.app)}`,t:'number',req:1})).concat([{k:'person',l:'اسم الموظف المسلِّم',req:1},{k:'note',l:'ملاحظات / فرق',t:'textarea'}]), Object.fromEntries(its.map((i,n)=>['q'+n,i.app])), v => {
    const lines = []; its.forEach((i,n)=>{ const q = +v['q'+n]; if(q > i.app) throw new Error('لا يمكن استلام أكثر من الكمية المعتمدة'); if(q < i.app && !v.note) throw new Error('يوجد فرق عن الكمية المعتمدة — اكتب السبب في الملاحظات'); i.shp = q; if(q>0) lines.push({wh:dl.from,prod:i.prod,qty:q,unit:i.unit,dir:-1,type:'تحويل صادر',note:dl.ref},{wh:transitWh().id,prod:i.prod,qty:q,unit:i.unit,dir:1,type:'قيد النقل',note:dl.ref}); });
    post(lines, dl.ref); dl.pickup = {at:nowStr(),person:v.person,note:v.note,by:me().name}; dl.status = 'قيد التوصيل'; setReq(r,'جاهز للتوزيع','استلمها السائق من المصدر'); notify(`الشحنة ${dl.ref} في الطريق إلى ${br(dl.to).name}`, 'all'); toast('تم تأكيد الاستلام — الشحنة الآن قيد التوصيل'); }, 'تأكيد الاستلام'); };
A.dropoff = d => { const dl = S.deliveries.find(x=>x.id===d.id), r = S.requests.find(x=>x.id===dl.req); const its = r.items.filter(i=>i.shp>0); const dest = S.warehouses.find(w=>w.branchId===dl.to && w.type==='فرع') || S.warehouses.find(w=>w.branchId===dl.to);
  form('تأكيد التسليم إلى ' + br(dl.to).name, its.map((i,n)=>({k:'q'+n,l:`${prod(i.prod).name} (${i.unit}) — المشحون ${fmt(i.shp)}: المسلَّم`,t:'number',req:1})).concat([{k:'person',l:'اسم مستلم الشحنة',req:1},{k:'sign',l:'توقيع المستلم (اكتب اسمه للتوقيع الإلكتروني)',req:1},{k:'photo',l:'صورة إثبات التسليم (اختياري)',t:'file'},{k:'note',l:'ملاحظات / سبب المرتجع',t:'textarea'}]), Object.fromEntries(its.map((i,n)=>['q'+n,i.shp])), v => {
    const lines = []; its.forEach((i,n)=>{ const q = +v['q'+n]; if(q > i.shp) throw new Error('الكمية المسلّمة أكبر من المشحونة'); if(q < i.shp && !v.note) throw new Error('يوجد مرتجع/نقص — اذكر السبب'); i.rcv = q; i.ret = i.shp - q;
      lines.push({wh:transitWh().id,prod:i.prod,qty:i.shp,unit:i.unit,dir:-1,type:'خروج من النقل',note:dl.ref}); if(q>0) lines.push({wh:dest.id,prod:i.prod,qty:q,unit:i.unit,dir:1,type:'تحويل وارد',note:dl.ref}); if(i.ret>0) lines.push({wh:dl.from,prod:i.prod,qty:i.ret,unit:i.unit,dir:1,type:'مرتجع',note:dl.ref+' – '+v.note}); });
    post(lines, dl.ref); dl.drop = {at:nowStr(),person:v.person,sign:v.sign,note:v.note,by:me().name}; dl.status = 'تم التسليم'; setReq(r,'تم التسليم'); notify(`تم تسليم ${dl.ref} إلى ${br(dl.to).name} — بانتظار تأكيد الفرع`, 'all'); toast('تم التسليم وتحديث مخزون الفرع'); }, 'تأكيد التسليم'); };

A.editDriver = d => { const x = S.drivers.find(y=>y.id===d.id) || {status:'نشط'}; form(x.id?'تعديل سائق':'سائق جديد',[{k:'name',l:'الاسم',req:1},{k:'phone',l:'الهاتف',req:1},{k:'email',l:'البريد (لحساب الدخول)',t:'email'},{k:'plate',l:'رقم المركبة',req:1},{k:'vtype',l:'نوع المركبة'},{k:'status',l:'الحالة',t:'select',o:['نشط','معطل']}], x, v=>{ if(x.id) Object.assign(x, v); else { const nd = {id:uid(),...v}; S.drivers.push(nd); S.users.push({id:uid(),name:v.name+' (سائق)',email:v.email||'',role:'driver',branch:'',driver:nd.id,status:'نشط'}); } audit(x.id?'تعديل سائق':'إنشاء سائق', v.name); }); };
A.editSup = d => { const x = S.suppliers.find(y=>y.id===d.id) || {}; form(x.id?'تعديل مورد':'مورد جديد',[{k:'name',l:'اسم المورد',req:1},{k:'country',l:'الدولة'},{k:'phone',l:'الهاتف'},{k:'items',l:'الأصناف التي يوردها',w:1},{k:'terms',l:'شروط الدفع'}], x, v=>{ x.id ? Object.assign(x, v) : S.suppliers.push({id:uid(),...v}); audit('مورد', v.name); }); };
A.editQuota = d => { const q = S.quotas.find(y=>y.id===d.id) || {period:'يومية'}; const p0 = prod(q.prod) .id ? prod(q.prod) : S.products[0]; form(q.id?'تعديل حصة':'حصة جديدة',[{k:'branch',l:'الفرع',t:'select',o:branchOpts()},{k:'prod',l:'الصنف',t:'select',o:prodOpts(),dep:'unit'},{k:'period',l:'نوع الحصة',t:'select',o:['يومية','أسبوعية','شهرية','موسمية','مخصصة']},{k:'qty',l:'الكمية',t:'number',req:1},{k:'unit',l:'الوحدة',t:'select',o:unitsFor(p0)},{k:'from',l:'من تاريخ (للموسمية/المخصصة)',t:'date'},{k:'to',l:'إلى تاريخ',t:'date'}], q, v=>{ const nv = {...v, qty:+v.qty}; if(!['موسمية','مخصصة'].includes(v.period)){ nv.from = ''; nv.to = ''; } if(q.id){ audit('تعديل حصة', br(q.branch).name, {qty:q.qty}, nv); Object.assign(q, nv); } else { S.quotas.push({id:uid(),...nv}); audit('إنشاء حصة', br(v.branch).name, null, nv); } }); };
A.quotaEx = d => { const q = S.quotas.find(y=>y.id===d.id); form('استثناء حصة',[{k:'qty',l:`كمية إضافية (${q.unit})`,t:'number',req:1},{k:'reason',l:'سبب الاستثناء',t:'textarea'}],{},v=>{ if(!v.reason) throw new Error('السبب إلزامي'); q.extra = (q.extra||0) + v.qty*factor(q.prod,q.unit); audit('استثناء حصة', br(q.branch).name, null, v); }, 'اعتماد الاستثناء'); };
A.editUser = d => { const u = S.users.find(y=>y.id===d.id) || {status:'نشط',role:'manager'}; form(u.id?'تعديل مستخدم':'مستخدم جديد',[{k:'name',l:'الاسم',req:1},{k:'email',l:'البريد الإلكتروني / اسم المستخدم',req:1},{k:'role',l:'الدور',t:'select',o:Object.entries(ROLES)},{k:'branch',l:'نطاق الفرع',t:'select',o:[['','كل الفروع']].concat(branchOpts())},{k:'driver',l:'ربط بحساب سائق',t:'select',o:[['','—']].concat(S.drivers.map(x=>[x.id,x.name]))},{k:'status',l:'الحالة',t:'select',o:['نشط','معطل']},{t:'html',html:'<p class="hint">كلمات المرور تُدار في الخادم (المرحلة التالية – Argon2id). في هذه النسخة المحلية يتم التبديل بين المستخدمين من أعلى الشاشة.</p>'}], u, v=>{
  if(v.role==='manager' && !v.branch) throw new Error('مدير الفرع يجب أن يرتبط بفرع'); if(S.users.some(x=>x.email===v.email && x.id!==u.id)) throw new Error('البريد مستخدم');
  if(u.id){ audit('تعديل صلاحيات مستخدم', u.name, {role:u.role,branch:u.branch}, {role:v.role,branch:v.branch}); Object.assign(u, v); } else { S.users.push({id:uid(),...v}); audit('إنشاء مستخدم', v.name, null, {role:v.role}); } }); };

A.runRep = () => { tab.rep = {type:$('#rt').value, from:$('#rf').value, to:$('#rto').value, branch:$('#rb').value}; render(); };
A.saveSettings = () => { const o = {...S.settings}; S.settings.allowNegative = $('#sneg').checked; S.settings.warnPct = +$('#swp').value || 80; audit('تعديل الإعدادات','system',o,S.settings); save(); toast('تم الحفظ'); };
A.backup = () => download(`sunbula-backup-${today()}.json`, JSON.stringify(S), 'application/json');
A.reset = () => confirmBox('سيتم حذف كل البيانات المحلية وإعادة البيانات التجريبية. متأكد؟', () => { S = seed(); toast('تمت إعادة التهيئة'); });
A.print = () => { try{ window.print(); }catch(e){ toast('الطباعة غير متاحة هنا'); } };

function tableData(){ const t = $('#view table'); if(!t) return null; return [...t.rows].map(r=>[...r.cells].map(c=>c.innerText.replace(/\s+/g,' ').trim())); }
function download(name, content, type){ const blob = new Blob([content], {type}); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 500); toast('تم التصدير: ' + name); }
A.csv = d => { const rows = tableData(); if(!rows) return toast('لا يوجد جدول للتصدير'); download(`sunbula-${d.t}-${today()}.csv`, '\ufeff' + rows.map(r=>r.map(c=>`"${c.replace(/"/g,'""')}"`).join(',')).join('\r\n'), 'text/csv;charset=utf-8'); };
A.xls = d => { const rows = tableData(); if(!rows) return toast('لا يوجد جدول للتصدير');
  const cell = (c, h) => { const n = c.replace(/[٬,]/g,'').replace(/[٠-٩]/g, x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace('٫','.'); const isNum = /^-?\d+(\.\d+)?$/.test(n); return `<Cell${h?' ss:StyleID="h"':''}><Data ss:Type="${isNum&&!h?'Number':'String'}">${esc(isNum&&!h?n:c)}</Data></Cell>`; };
  const xml = `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet" xmlns:x="urn:schemas-microsoft-com:office:excel"><Styles><Style ss:ID="h"><Font ss:Bold="1"/><Interior ss:Color="#DBE4F5" ss:Pattern="Solid"/></Style></Styles><Worksheet ss:Name="سنبلة" ss:RightToLeft="1"><Table>${rows.map((r,i)=>`<Row>${r.map(c=>cell(c,i===0)).join('')}</Row>`).join('')}</Table><WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel"><DisplayRightToLeft/><FreezePanes/><SplitHorizontal>1</SplitHorizontal><TopRowBottomPane>1</TopRowBottomPane></WorksheetOptions><AutoFilter x:Range="R1C1:R${rows.length}C${rows[0].length}" xmlns="urn:schemas-microsoft-com:office:excel"/></Worksheet></Workbook>`;
  download(`sunbula-${d.t}-${today()}.xls`, xml, 'application/vnd.ms-excel'); };

/* ---------- التوجيه والعرض ---------- */
function render(){
  const u = me(); let p = location.hash.slice(1) || (can('dash') ? 'dash' : 'deliveries'); if(!PAGES[p] || !can(p)) p = (ACCESS[u.role]||['dash'])[0];
  $('#nav').innerHTML = GROUPS.map(([g,ps])=>{ const vis = ps.filter(can); return vis.length ? (g?`<div class="g">${g}</div>`:'') + vis.map(k=>`<a href="#${k}" class="${k===p?'on':''}"><span>${PAGES[k][1]}</span>${PAGES[k][0]}</a>`).join('') : ''; }).join('');
  $('#me').innerHTML = `<b style="color:#fff">${esc(u.name)}</b><br>${ROLES[u.role]}${u.branch?' · '+esc(br(u.branch).name):''}${ro()?'<br><span class="pill warn">مشاهدة فقط</span>':''}<br><span class="hint" style="color:inherit;opacity:.6">البيانات محفوظة محلياً على هذا الجهاز</span>`;
  $('#who').innerHTML = S.users.filter(x=>x.status==='نشط').map(x=>`<option value="${x.id}" ${x.id===u.id?'selected':''}>${esc(x.name)}</option>`).join('');
  const unread = S.notes.filter(n=>!n.read && (u.role==='admin'||n.to==='all'||n.to===u.role||n.to===u.id)).length; $('#nc').textContent = unread || '';
  $('#view').innerHTML = V[p]();
  document.title = PAGES[p][0] + ' – سنبلة';
  document.body.classList.remove('open');
}

document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if(!el) return; const f = A[el.dataset.act]; if(!f) return; e.preventDefault(); try{ f(el.dataset, el); }catch(err){ toast('⚠ ' + err.message, 4000); } });
document.addEventListener('keydown', e => { if(e.key === 'Enter' && e.target.matches('.kpi')) e.target.click(); });
$('#who').addEventListener('change', e => A.switch({id:e.target.value}));
let qh; $('#q').addEventListener('input', () => { clearTimeout(qh); qh = setTimeout(()=>{ const v = $('#q').value.trim(); if(['products','inventory'].includes(location.hash.slice(1))) return render(); document.querySelectorAll('#view tbody tr, #view .task').forEach(r=>{ r.style.display = !v || r.textContent.includes(v) ? '' : 'none'; }); }, 200); });
document.addEventListener('change', e => { if(e.target.id === 'rp' && e.target.value !== ''){ $('#rf').value = daysAgo(+e.target.value); $('#rto').value = today(); }
  if(e.target.id === 'restore'){ const file = e.target.files[0]; if(!file) return; const rd = new FileReader(); rd.onload = () => { try{ const d = JSON.parse(rd.result); if(!d.tx || !d.products) throw new Error('ملف غير صالح'); S = d; save(); render(); toast('تمت الاستعادة'); }catch(err){ toast('⚠ ' + err.message); } }; rd.readAsText(file); } });
window.addEventListener('hashchange', () => { $('#q').value = ''; render(); });

S = load() || seed(); save(); render();
}
