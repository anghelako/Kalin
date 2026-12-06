import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const driver = process.env.BATCH_C_PLAYWRIGHT_JS;
const { chromium } = await import(driver ? pathToFileURL(resolve(driver)).href : 'playwright-core');
const root = fileURLToPath(new URL('../../', import.meta.url));
const base = 'https://kalin.example.invalid';
const circleId = '00000000-0000-4000-8000-000000000101';

// All backend operations below use in-memory synthetic records. No live requests are allowed.
function mock(){
const instant='2026-12-05T01:30:00Z';const RealDate=Date;window.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[instant]));}static now(){return +new RealDate(instant);}};localStorage.setItem('kalin-theme','light');
const owner='00000000-0000-4000-8000-000000000001',helper='00000000-0000-4000-8000-000000000002';const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');const today='2026-12-05';
const circles=['River','Meadow','Cedar'].map((name,i)=>({id:id(101+i),name,description:i===0?'A sample care plan · synthetic demo data':i===1?'Shared routines and everyday support':'A little help, thoughtfully organized',created_by:owner,is_active:true,invite_code:['A1B2C3D4','B2C3D4E5','C3D4E5F6'][i],created_at:'2026-11-22T08:00:00Z',ai_enabled:false,circle_members:[{count:3,user_id:owner,role:'owner'},{user_id:helper,role:'member'}]}));
const memberships=circles.flatMap((c,i)=>[{circle_id:c.id,user_id:owner,role:'owner',color:['#8fe3c8','#b9b8ff','#a5d4f7'][i],joined_at:'2026-11-22T08:00:00Z',circles:c},{circle_id:c.id,user_id:helper,role:'member',color:'#b9b8ff',circles:c}]);
const item=(n,name,stock,threshold,expiry,form='tablet',unit='tablet')=>({id:id(n),circle_id:circles[0].id,name,strength:n===201?'100 mg':'',form,unit,stock,low_stock_threshold:threshold,expires_on:expiry,notes:'Synthetic sample inventory',is_active:true,created_at:'2026-12-01T08:00:00Z'});
const items=[item(201,'Demo daily tablet',24,10,'2027-08-15'),item(202,'Sample capsule',4,8,'2027-02-20','capsule','capsule'),item(203,'Practice care lotion',2,1,'2026-12-18','cream','g'),item(204,'Demo evening tablet',18,5,'2027-07-01')];
const schedules=[{id:id(301),circle_id:circles[0].id,item_id:id(201),dose_amount:1,frequency:'daily',times:['08:00:00','18:00:00'],days_of_week:[],start_date:'2026-12-01',end_date:null,instructions:'After meals',is_active:true},{id:id(302),circle_id:circles[0].id,item_id:id(202),dose_amount:1,frequency:'daily',times:['12:00:00'],days_of_week:[],start_date:'2026-12-01',end_date:null,instructions:'Sample schedule',is_active:true}];
const tasks=[{id:id(401),circle_id:circles[0].id,title:'Refill the water bottle',due_date:today,is_done:false,created_by:owner,created_at:'2026-12-05T00:10:00Z',frequency:'once',times:[],days_of_week:[]},{id:id(402),circle_id:circles[0].id,title:'Prepare the afternoon bag',due_date:today,is_done:false,created_by:owner,created_at:'2026-12-05T00:20:00Z',frequency:'once',times:[],days_of_week:[]},{id:id(403),circle_id:circles[0].id,title:'Check in and add a note',due_date:'2026-12-01',is_done:false,created_by:owner,created_at:'2026-12-05T00:30:00Z',frequency:'daily',times:['09:00:00','18:00:00'],days_of_week:[],end_date:null,instructions:''},{id:id(404),circle_id:circles[0].id,title:'Charge the phone',due_date:today,is_done:true,created_by:owner,created_at:'2026-12-05T00:40:00Z',frequency:'once',times:[],days_of_week:[]}];
const shifts=[];for(let d=0;d<7;d++){let date='2026-12-'+String(1+d).padStart(2,'0');for(let p=0;p<2;p++){let who=(d+p)%3===0?null:(p?owner:helper);shifts.push({id:id(501+d*2+p),circle_id:circles[0].id,shift_date:date,starts_at:p?'15:00:00':'07:00:00',ends_at:p?'22:00:00':'15:00:00',assigned_to:who,assigned_name:who===owner?'Demo caregiver':who===helper?'Sample helper':null,profiles:who?{full_name:who===owner?'Demo caregiver':'Sample helper'}:null,circles:{name:'River'},created_by:owner});}}
shifts.push({id:id(530),circle_id:circles[1].id,shift_date:today,starts_at:'10:00:00',ends_at:'14:00:00',assigned_to:owner,assigned_name:'Demo caregiver',profiles:{full_name:'Demo caregiver'},circles:{name:'Meadow'}});shifts.push({id:id(531),circle_id:circles[0].id,shift_date:'2026-12-08',starts_at:'09:00:00',ends_at:'15:00:00',assigned_to:null,assigned_name:null,circles:{name:'River'}});
const records={shifts,circles,circle_members:memberships,profiles:[{id:owner,full_name:'Demo caregiver'},{id:helper,full_name:'Sample helper'}],circle_join_requests:[],pharmacy_items:items,medication_schedules:schedules,medication_doses:[{id:id(601),circle_id:circles[0].id,schedule_id:id(301),item_id:id(201),amount:1,slot_date:today,slot_time:'08:00:00',taken_by:helper,taken_by_name:'Sample helper',taken_at:'2026-12-05T00:05:00Z',status:'taken',flagged:false,stock_after:24}],circle_tasks:tasks,circle_task_completions:[{id:id(701),circle_id:circles[0].id,task_id:id(403),slot_date:today,slot_time:'09:00:00',done_by:helper,done_at:'2026-12-05T01:05:00Z'}],care_notes:[{id:id(801),circle_id:circles[0].id,author_id:helper,body:'Comfortable after a short walk. Water bottle refilled and afternoon bag ready.',created_at:'2026-12-05T01:10:00Z'},{id:id(802),circle_id:circles[0].id,author_id:owner,body:'Morning check-in complete. A calm start to the day.',created_at:'2026-12-05T00:30:00Z'}],stock_movements:[],ai_log:[]};
window.__mock={records,writes:[],rpcs:[]};let serial=10000;window.AFTER_LOGIN_URL='dashboard.html';window.RESET_REDIRECT_URL=new URL('reset-password.html',location.href).href;const get=(r,k)=>k.split('.').reduce((a,b)=>a?.[b],r);
class Query{constructor(t){this.t=t;this.filters=[];this.orders=[];this.start=0;this.end=Infinity;this.max=Infinity;}select(_s,options){this.head=options?.head;this.counted=options?.count;return this;}eq(k,v){this.filters.push(r=>get(r,k)===v);return this;}neq(k,v){this.filters.push(r=>get(r,k)!==v);return this;}in(k,v){this.filters.push(r=>v.includes(get(r,k)));return this;}gte(k,v){this.filters.push(r=>get(r,k)>=v);return this;}gt(k,v){this.filters.push(r=>get(r,k)>v);return this;}lte(k,v){this.filters.push(r=>get(r,k)<=v);return this;}lt(k,v){this.filters.push(r=>get(r,k)<v);return this;}is(k,v){return this.eq(k,v);}not(k,_op,v){return this.neq(k,v);}or(){return this;}match(v){for(const[k,x]of Object.entries(v))this.eq(k,x);return this;}order(k,o){this.orders.push([k,o?.ascending!==false]);return this;}limit(n){this.max=n;return this;}range(a,b){this.start=a;this.end=b+1;return this;}rows(){let a=(records[this.t]||[]).filter(r=>this.filters.every(f=>f(r)));for(let i=this.orders.length-1;i>=0;i--){let[k,asc]=this.orders[i];a.sort((x,y)=>String(get(x,k)??'').localeCompare(String(get(y,k)??''))*(asc?1:-1));}return a.slice(this.start,Math.min(this.end,this.start+this.max));}result(){let a=this.rows();if(this.mutation&&!this.finished){this.finished=true;window.__mock.writes.push({table:this.t,action:this.mutation});if(this.mutation==='insert'){a=(Array.isArray(this.payload)?this.payload:[this.payload]).map(v=>({id:id(serial++),author_id:owner,created_by:owner,created_at:new Date().toISOString(),is_done:false,...v}));records[this.t]??=[];records[this.t].push(...a);}else if(this.mutation==='update'){a.forEach(r=>Object.assign(r,this.payload));}else if(this.mutation==='delete'){records[this.t]=records[this.t].filter(r=>!a.includes(r));}}return{data:this.head?null:a,error:null,count:a.length};}maybeSingle(){return Promise.resolve({data:this.result().data?.[0]||null,error:null});}single(){return this.maybeSingle();}then(a,b){return Promise.resolve(this.result()).then(a,b);}insert(v){this.mutation='insert';this.payload=v;return this;}update(v){this.mutation='update';this.payload=v;return this;}delete(){this.mutation='delete';return this;}upsert(v){return this.insert(v);}}
const user={id:owner,user_metadata:{full_name:'Demo caregiver'}};window.createKalinClient=()=>({auth:{getSession:async()=>({data:{session:/login|reset-password/.test(location.pathname)?null:{user}},error:null}),getUser:async()=>({data:{user},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>({error:null})},from:t=>new Query(t),rpc:async (name,args={})=>{window.__mock.rpcs.push(name);if(name==='manila_now')return{data:'2026-12-05T09:30:00',error:null};if(name==='claim_shift'||name==='release_shift'){let s=shifts.find(s=>s.id===args.shift_id);s.assigned_to=name==='claim_shift'?owner:null;s.assigned_name=s.assigned_to?'Demo caregiver':null;return{data:null,error:null};}if(name==='adjust_pharmacy_stock'){let i=items.find(i=>i.id===args.p_item);i.stock=args.p_mode==='set'?args.p_amount:i.stock+(args.p_mode==='remove'?-1:1)*args.p_amount;return{data:{stock:i.stock},error:null};}if(name==='mark_dose_taken'){let s=schedules.find(s=>s.id===args.p_schedule),i=items.find(i=>i.id===s.item_id);i.stock-=s.dose_amount;records.medication_doses.push({id:id(serial++),circle_id:s.circle_id,schedule_id:s.id,item_id:i.id,amount:s.dose_amount,slot_date:args.p_slot_date,slot_time:args.p_slot_time,taken_by:owner,taken_by_name:'Demo caregiver',taken_at:new Date().toISOString(),status:'taken',stock_after:i.stock});return{data:{status:'taken',stock_after:i.stock},error:null};}if(name==='undo_dose'){let d=records.medication_doses.find(d=>d.id===args.p_dose),i=items.find(i=>i.id===d.item_id);d.status='undone';i.stock+=d.amount;return{data:{stock_after:i.stock},error:null};}throw Error('Unexpected mock RPC '+name);},functions:{invoke:async()=>{throw Error('Screenshot fixture forbids provider calls');}}});
}
const browser = await chromium.launch({ headless: true, executablePath: process.env.BATCH_C_CHROMIUM || undefined });
const context = await browser.newContext({ viewport: { width: 1440, height: 1050 }, timezoneId: 'Asia/Manila', reducedMotion: 'reduce', serviceWorkers: 'block' });
context.setDefaultTimeout(8000);
const errors = [];
const missing = [];
const external = [];
await context.addInitScript(mock);
await context.route('**/*', async route => {
  const url = new URL(route.request().url());
  if (url.origin !== base) { external.push(url.hostname); return route.abort(); }
  if (url.pathname === '/js/supabase.js') return route.fulfill({ contentType: 'application/javascript', body: '' });
  const file = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
  if (!file.startsWith(resolve(root) + sep)) return route.abort();
  let body;
  try { body = await readFile(file); } catch { missing.push(url.pathname); return route.fulfill({ status: 404, body: 'Not found' }); }
  const extension = extname(file);
  if (extension === '.html') body = body.toString().replace(/<script\b[^>]*src=["']https?:[^"']+["'][^>]*>\s*<\/script>/gi, '').replace(/<link\b[^>]*href=["']https?:[^"']+["'][^>]*>/gi, '');
  const types = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.png': 'image/png' };
  return route.fulfill({ contentType: types[extension] || 'application/octet-stream', body });
});
async function open(url, width = 1440) {
  const page = await context.newPage();
  if (width !== 1440) await page.setViewportSize({ width, height: 844 });
  page.on('pageerror', e => errors.push({ page: url.split('?')[0], message: e.message }));
  await page.goto(base + url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'));
  return page;
}
try {
  const entry = await open('/');
  assert.match(await entry.title(), /Kalin · Shared care/);
  assert.equal(await entry.locator('a.button').getAttribute('href'), 'login.html');
  await entry.locator('a.button').click();
  assert.ok(entry.url().endsWith('/login.html'), 'Public introduction links to sign in');
  await entry.close();
  const recovery = await open('/reset-password.html');
  assert.match(await recovery.title(), /Reset password/);
  await recovery.close();

  const home = await open('/dashboard.html');
  assert.match(await home.locator('#home-attention-body').innerText(), /Sample capsule/);
  assert.match(await home.locator('#home-shifts-body').innerText(), /Meadow/);
  await home.locator('#profile').click();
  await home.locator('#theme-toggle').click();
  assert.equal(await home.locator('html').getAttribute('data-theme'), 'dark');
  await home.locator('#theme-toggle').click();
  assert.equal(await home.locator('html').getAttribute('data-theme'), 'light');
  await home.locator('#profile').click();
  await home.locator('#create-circle').click();
  assert.ok(await home.locator('#circle-dialog').evaluate(e => e.open));
  await home.locator('#circle-close').click();
  await home.getByRole('button', { name: 'Refresh', exact: true }).click();
  await home.waitForFunction(() => !document.querySelector('[aria-busy="true"]'));
  await home.close();

  const circle = await open('/circle.html?id=' + circleId);
  assert.match(await circle.locator('h1').innerText(), /River/);
  const slot = circle.locator('[data-task-id="00000000-0000-4000-8000-000000000403"] input[data-time="18:00"]');
  await slot.check();
  await circle.waitForFunction(() => document.activeElement?.dataset.time === '18:00');
  assert.ok(await slot.isChecked(), 'Recurring task keeps its checked state and focus');
  await circle.getByRole('button', { name: 'Week', exact: true }).click();
  await circle.getByRole('button', { name: 'All', exact: true }).click();
  await circle.getByRole('button', { name: 'Add task', exact: true }).click();
  await circle.locator('#todo-title').fill('Synthetic browser check');
  await circle.locator('#todo-due').fill('2026-12-05');
  await circle.locator('#todo-save').click();
  await circle.getByText('Synthetic browser check', { exact: true }).waitFor();
  assert.ok(await circle.locator('.chat-input').isDisabled(), 'Care Chat respects disabled circle consent');
  await circle.locator('.chat-archive-toggle').click();
  await circle.getByRole('button', { name: 'Mark taken', exact: true }).first().click();
  await circle.waitForFunction(() => window.__mock.rpcs.includes('mark_dose_taken'));
  await circle.getByRole('button', { name: 'Undo', exact: true }).last().click();
  await circle.waitForFunction(() => window.__mock.rpcs.includes('undo_dose'));
  await circle.close();

  const calendar = await open('/calendar.html');
  assert.ok(await calendar.locator('.shift').count() > 0, 'Calendar contains synthetic shifts');
  await calendar.locator('#create-shift').click();
  assert.ok(await calendar.locator('#shift-dialog').evaluate(e => e.open));
  await calendar.locator('#shift-close').click();
  await calendar.locator('#clear-shifts').click();
  await calendar.locator('#clear-summary').getByText(/permanently delete/).waitFor();
  await calendar.locator('#shift-clear-cancel').click();
  await calendar.close();

  const pharmacy = await open('/pharmacy.html?id=' + circleId);
  assert.equal(await pharmacy.locator('.rx-header').evaluate(e => getComputedStyle(e).backgroundColor), 'rgba(0, 0, 0, 0)');
  await pharmacy.getByRole('button', { name: 'Adjust stock', exact: true }).first().click();
  await pharmacy.locator('#stock-amount').fill('2');
  await pharmacy.locator('#stock-save').click();
  await pharmacy.waitForFunction(() => window.__mock.rpcs.includes('adjust_pharmacy_stock'));
  await pharmacy.getByRole('button', { name: 'Add medicine', exact: true }).click();
  assert.ok(await pharmacy.locator('#item-dialog').evaluate(e => e.open));
  await pharmacy.locator('#item-cancel').click();
  await pharmacy.close();

  for (const url of ['/circles.html', '/pharmacies.html']) {
    const page = await open(url);
    assert.ok(await page.locator('h1').count());
    assert.ok((await page.locator('body').innerText()).includes('River'));
    await page.close();
  }
  for (const url of ['/dashboard.html', '/circle.html?id=' + circleId, '/calendar.html', '/pharmacy.html?id=' + circleId, '/circles.html', '/pharmacies.html']) {
    const mobile = await open(url, 390);
    assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'No horizontal page overflow: ' + url.split('?')[0]);
    await mobile.evaluate(() => document.documentElement.dataset.theme = 'dark');
    assert.equal(await mobile.locator('html').getAttribute('data-theme'), 'dark');
    await mobile.close();
  }
  if (process.env.KALIN_CAPTURE_SCREENSHOTS === '1') {
    for (const [url, name, width] of [
      ['/dashboard.html', 'home-desktop.png', 1440],
      ['/circle.html?id=' + circleId, 'circle-desktop.png', 1440],
      ['/calendar.html', 'calendar.png', 1440],
      ['/pharmacy.html?id=' + circleId, 'pharmacy.png', 1440],
      ['/circles.html', 'circles.png', 1440],
      ['/dashboard.html', 'home-mobile.png', 390]
    ]) {
      const page = await open(url, width);
      await page.screenshot({path: resolve(root, 'images/screenshots', name), fullPage: width !== 390, animations: 'disabled'});
      await page.close();
    }
  }
  assert.deepEqual(errors, [], 'No uncaught browser errors');
  assert.deepEqual(missing, [], 'No missing local assets');
  assert.deepEqual(external, [], 'No external application requests');
  console.log('Offline browser checks passed: entry/auth pages, Home/theme, recurring tasks/focus, consent and dose actions, calendar dialogs, pharmacy, directories and mobile layout.');
} finally { await browser.close(); }
