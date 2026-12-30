const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const money=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const H=36e5,KEY='aa2';
let db;try{db=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!db)db={users:[],user:null,watch:{},bids:[],dark:false,items:SEED.map(([id,title,cat,era,year,region,cond,price,s,h,files,desc])=>({id,title,cat,era,year,region,cond,price,start:Date.now()+s*H,end:Date.now()+h*H,files,desc,seller:'House'}))};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){toast('Could not save in this browser.')}};
let timer;const toast=m=>{const t=$('#toast');t.textContent=m;t.className='show';clearTimeout(timer);timer=setTimeout(()=>t.className='',3500)};
const item=id=>db.items.find(i=>i.id==id);
const bidsFor=i=>db.bids.filter(b=>b.item==i.id);
const lead=i=>bidsFor(i).at(-1);
const now=i=>lead(i)?.amount||i.price;
const next=i=>lead(i)?now(i)+500:i.price;
const phase=i=>Date.now()<i.start?'Upcoming':Date.now()>=i.end?'Ended':i.end-Date.now()<24*H?'Ending Soon':'Live';
const isLive=i=>['Live','Ending Soon'].includes(phase(i));
const clock=i=>{const p=phase(i);if(p=='Ended')return 'Auction closed';const s=((p=='Upcoming'?i.start:i.end)-Date.now())/1000|0;return `${p=='Upcoming'?'Starts in':'Ends in'} ${s/3600|0}h ${s%3600/60|0}m ${s%60}s`};
const mask=u=>esc(u[0])+'***';
const file=(f,w)=>`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=${w}`;
const credit=f=>`<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f)}" target="_blank" rel="noopener">Photo source and licence</a>`;
const FALLBACK='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#ece6da"/><text x="200" y="155" text-anchor="middle" fill="#6b675e" font-family="serif" font-size="22">Photo unavailable</text></svg>');
const img=(i,n=0,cls='pic')=>`<img class="${cls}" src="${i.files?.[n]?file(i.files[n],900):i.url?esc(i.url):FALLBACK}" alt="${esc(i.title)}" referrerpolicy="no-referrer">`;
const watching=i=>db.watch[db.user]?.includes(i.id);
const card=i=>`<article class="card">${img(i)}<span class="badge">${phase(i)}</span><h3>${esc(i.title)}</h3><span class="mute">${esc(i.cat)}</span><div><span class="price">${money(now(i))}</span> <span class="mute">${lead(i)?'current bid':'starting price'} · ${bidsFor(i).length} bids</span></div><div data-clock="${i.id}" data-phase="${phase(i)}">${clock(i)}</div><div class="row"><button class="alt" data-watch="${i.id}" aria-label="Watchlist">${watching(i)?'♥':'♡'}</button><a class="btn" href="#item/${i.id}">View details</a></div></article>`;
const grid=(l,c='')=>l.length?`<div class="grid ${c}">${l.map(card).join('')}</div>`:'<p class="box">Nothing here yet.</p>';
const opts=(a,all)=>(all?`<option value="">${all}</option>`:'')+a.map(x=>`<option>${x}</option>`).join('');
const ERAS=['Pre-1800','Victorian','Pre-1900','Modern'],REGIONS=['Asia','Europe','Americas','Africa'],CONDS=['Excellent','Good','Fair'];
const select=(n,a,all)=>`<select name="${n}" aria-label="${all||n}">${opts(a,all)}</select>`;
const field=(n,p,t='text',req='required')=>`<input name="${n}" type="${t}" placeholder="${p}" aria-label="${p}" ${req}>`;
const table=(head,rows)=>rows.length?`<div class="scroll"><table><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`:'<p>No records yet.</p>';
const needLogin='<h2>Please log in first</h2><a class="btn" href="#login">Login or sign up</a>';
const ending=()=>db.items.filter(i=>phase(i)=='Ending Soon').sort((a,b)=>a.end-b.end);
const pages={
home:()=>{const f=item(2)||db.items[0];return `<section class="hero"><div><h1>Discover Timeless Treasures.</h1><p>Bid on rare antiques, historic collectibles, and extraordinary pieces of the past.</p><a class="btn" href="#browse">Explore auctions</a> <a class="btn alt" href="#seller">Sell an antique</a></div><div>${f?img(f,0,''):''}</div></section>
<h2>Live auctions</h2>${grid(db.items.filter(isLive).slice(0,4))}<h2>Ending soon</h2>${grid(ending().slice(0,4))}
<h2>Featured categories</h2><div class="row">${CATEGORIES.map(c=>`<a class="btn alt" href="#browse/${encodeURIComponent(c)}">${c}</a>`).join('')}</div>
<h2>How it works</h2><div class="grid">${[['Register','Create a demo account.'],['Discover','Search and filter the catalogue.'],['Bid','Offer at least the minimum next bid.'],['Win','The highest bid at closing wins.']].map((s,n)=>`<div class="box"><h3>${n+1}. ${s[0]}</h3>${s[1]}</div>`).join('')}</div>
<h2>Recently added</h2>${grid([...db.items].reverse().slice(0,4))}
<h2>Trust and authenticity</h2><p class="box">Each house lot has a sample certificate and an open bid history. This demo does not verify real objects or take payments.</p>`},
browse:()=>`<h2>Browse antiques</h2><form id="filters" class="row">${field('q','Search','search','')}${select('cat',CATEGORIES,'All categories')}${select('era',ERAS,'All eras')}${select('region',REGIONS,'All regions')}${select('cond',CONDS,'Any condition')}${field('max','Max price','number','')}${select('sort',['Ending soonest','Highest bid','Newest'],'Sort by')}<label><input type="checkbox" name="gallery"> Gallery view</label></form><div id="results"></div>`,
live:()=>`<h2>Live auctions</h2>${grid(db.items.filter(isLive))}<h2>Upcoming</h2>${grid(db.items.filter(i=>phase(i)=='Upcoming'))}`,
ending:()=>`<h2>Ending within 24 hours</h2>${grid(ending())}`,
watchlist:()=>db.user?`<h2>Your watchlist</h2>${grid(db.items.filter(watching))}`:needLogin,
item:id=>{const i=item(id);if(!i)return '<h2>Item not found</h2>';const b=bidsFor(i);return `<div class="two"><div>${img(i)}${i.files?.[1]?img(i,1):''}<p class="mute">${(i.files||[]).map(credit).join(' · ')}</p></div>
<div class="box"><span class="badge">${phase(i)}</span><h2 style="margin-top:8px">${esc(i.title)}</h2><p>${esc(i.desc)}</p><div class="mute">${lead(i)?'Current highest bid':'Starting price'}</div><div class="price">${money(now(i))}</div><div data-clock="${i.id}" data-phase="${phase(i)}">${clock(i)}</div>
${isLive(i)?`<p>Minimum next bid: <b>${money(next(i))}</b></p><form id="bid" class="row" data-id="${i.id}">${field('amount','Your bid (₹)','number')}<button>Place bid</button></form>`:phase(i)=='Ended'?`<p><b>${lead(i)?'Winner: '+mask(lead(i).user):'Closed without bids'}</b></p>`:'<p>Bidding has not opened yet.</p>'}
<div class="row"><button class="alt" data-watch="${i.id}">${watching(i)?'♥ Watching':'♡ Watch'}</button><a class="btn alt" href="#verify/${i.id}">Certificate</a></div></div></div>
<h2>Bid history</h2>${table(['Bidder','Amount','Time'],[...b].reverse().map(x=>[mask(x.user),money(x.amount),new Date(x.at).toLocaleString()]))}
<h2>Specifications</h2>${table(['Year','Era','Region','Condition','Seller'],[[i.year,i.era,i.region,i.cond,esc(i.seller=='House'?'AntiqueAuction (demo)':i.seller)]])}
<h2>Rules and delivery</h2><p>Bids must rise by at least ₹500 and cannot be withdrawn. The highest bid at closing wins. Delivery is illustrative only: insured courier, 7 to 14 days.</p>
<h2>Related auctions</h2>${grid(db.items.filter(x=>x.id!=i.id&&(x.cat==i.cat||x.era==i.era)).slice(0,3))}`},
valuation:()=>`<h2>Valuation (simulated)</h2><form id="value" class="stack">${field('name','Item name')}${field('year','Approximate year','number')}${select('cond',CONDS)}<button>Get estimate</button></form><p id="out"></p>`,
verify:id=>{const i=item(id);return `<h2>Verify certificate</h2><form id="check" class="row">${field('code','Certificate ID, e.g. AA-1')}<button>Verify</button></form>${i&&i.seller=='House'?`<div class="cert"><h2>Sample Certificate</h2><p>AA-${i.id}</p><h3>${esc(i.title)}</h3><p>${i.year}, ${i.region}. Condition: ${i.cond}.<br>Demo only, not a real appraisal.</p></div><button data-print>Save as PDF</button>`:id?'<p>No certificate found.</p>':''}`},
collector:()=>{if(!db.user)return needLogin;const mine=db.bids.filter(b=>b.user==db.user);return `<h2>${esc(db.user)}’s collection</h2><h3>Won items</h3>${grid(db.items.filter(i=>phase(i)=='Ended'&&lead(i)?.user==db.user))}<h3>Bidding history</h3>${table(['Item','Bid','Date'],mine.map(b=>[esc(item(b.item)?.title||'Removed'),money(b.amount),new Date(b.at).toLocaleString()]))}<button data-csv>Export CSV</button> <button data-logout>Log out</button>`},
seller:()=>{if(!db.user)return needLogin;const mine=db.items.filter(i=>i.seller==db.user);return `<h2>Sell an antique</h2><form id="list" class="stack">${field('title','Title')}${select('cat',CATEGORIES)}${select('era',ERAS)}${field('year','Year','number')}${select('region',REGIONS)}${select('cond',CONDS)}${field('price','Starting price','number')}${field('desc','Description')}${field('url','Photo web address (optional)','url','')}<button>List antique</button></form><h3>Your listings</h3>${table(['Item','Price','Status',''],mine.map(i=>[`<a href="#item/${i.id}">${esc(i.title)}</a>`,money(now(i)),phase(i),lead(i)?'':`<button data-del="${i.id}">Remove</button>`]))}`},
login:()=>db.user?`<h2>Signed in as ${esc(db.user)}</h2><a class="btn" href="#collector">My collection</a> <button data-logout>Log out</button>`:`<div class="two" style="align-items:start"><div class="box"><h2 style="margin-top:0">Create account</h2><form id="signup" class="stack">${field('name','Choose a username')}${field('pass','Choose a password','password')}<button value="register">Create account</button></form></div><div class="box"><h2 style="margin-top:0">Login</h2><form id="auth" class="stack">${field('name','Username')}${field('pass','Password','password')}<button value="login">Login</button></form></div></div><p class="mute">Demo only and not secure. Do not use a real password.</p>`,
about:()=>`<h2>About and contact</h2><p>AntiqueAuction is a fictional auction house built as a frontend project. Contact: hello@example.com</p>`,
faq:()=>`<h2>FAQ and terms</h2><h3>Is this real?</h3><p>No. No money changes hands and no goods are sold.</p><h3>Where is my data?</h3><p>Only in this browser's local storage.</p>`};
function filter(){const f=Object.fromEntries(new FormData($('#filters'))),q=(f.q||'').toLowerCase();const l=db.items.filter(i=>['cat','era','region','cond'].every(k=>!f[k]||i[k]==f[k])&&(!f.max||now(i)<=+f.max)&&(i.title+' '+i.cat+' '+i.desc).toLowerCase().includes(q));
if(f.sort=='Ending soonest')l.sort((a,b)=>(phase(a)=='Ended')-(phase(b)=='Ended')||a.end-b.end);if(f.sort=='Highest bid')l.sort((a,b)=>now(b)-now(a));if(f.sort=='Newest')l.reverse();$('#results').innerHTML=grid(l,f.gallery?'gallery':'')}
let query='';
function render(){const [p,a]=location.hash.slice(1).split('/');const arg=a&&decodeURIComponent(a);$('#app').innerHTML=(pages[p]||pages.home)(arg);
if($('#filters')){if(arg)$('#filters [name=cat]').value=arg;$('#filters [name=q]').value=query;filter()}
$('#userName').textContent=db.user||'Account';$('#count').textContent=db.watch[db.user]?.length||0;
document.querySelectorAll('nav>a').forEach(x=>x.classList.toggle('on',x.hash=='#'+(p||'home')));
document.documentElement.classList.toggle('dark',db.dark)}
const hash=s=>[...s].reduce((h,c)=>(h*31+c.charCodeAt(0))|0,7);
addEventListener('error',e=>{if(e.target.tagName=='IMG'&&e.target.src!=FALLBACK)e.target.src=FALLBACK},true);
document.addEventListener('input',e=>{if(e.target.closest('#filters')){query=$('#filters [name=q]').value;filter()}});
document.addEventListener('submit',e=>{e.preventDefault();const form=e.target,id=form.getAttribute('id'),f=Object.fromEntries(new FormData(form));
if(id=='search'){query=f.q;$('nav').classList.remove('open');location.hash=='#browse'?render():location.hash='browse'}
if(id=='filters')filter();
if(id=='auth'||id=='signup'){const u=db.users.find(x=>x.name==f.name),h=hash(f.pass);if(id=='signup'){if(u)return toast('That username is taken.');db.users.push({name:f.name,h})}else if(!u||u.h!==h)return toast('Wrong username or password.');db.user=f.name;save();location.hash='collector'}
if(id=='bid'){const i=item(form.dataset.id),v=+f.amount;if(!db.user){toast('Log in to bid.');return location.hash='login'}if(!isLive(i))return toast('This auction is not open.');if(i.seller==db.user)return toast('You cannot bid on your own item.');if(lead(i)?.user==db.user)return toast('You are already the highest bidder.');if(!(v>=next(i)))return toast('Minimum bid is '+money(next(i)));db.bids.push({item:i.id,user:db.user,amount:v,at:Date.now()});save();render();toast('Bid placed. You are the highest bidder.')}
if(id=='value'){const v=(5000+Math.max(new Date().getFullYear()-f.year,0)*150)*{Excellent:1.5,Good:1,Fair:.6}[f.cond];$('#out').textContent=`${f.name}: ${money(v*.8)} to ${money(v*1.2)} (formula-based demo).`}
if(id=='check')location.hash='verify/'+f.code.trim().replace(/^AA-/i,'');
if(id=='list'){if(+f.price<=0)return toast('Enter a price above zero.');db.items.push({...f,id:Date.now(),year:+f.year,price:+f.price,start:Date.now(),end:Date.now()+72*H,seller:db.user});save();render();toast('Your antique is now live.')}});
document.addEventListener('click',e=>{const t=e.target.closest('button,a');if(!e.target.closest('details'))document.querySelectorAll('details').forEach(d=>d.open=false);if(!t)return;const d=t.dataset;
if(t.id=='menu')$('nav').classList.toggle('open');
if(t.tagName=='A'){$('nav').classList.remove('open');document.querySelectorAll('details').forEach(x=>x.open=false)}
if(t.id=='theme'){db.dark=!db.dark;save();render()}
if(d.watch){if(!db.user){toast('Log in to use the watchlist.');return location.hash='login'}const w=db.watch[db.user]||=[],id=+d.watch,n=w.indexOf(id);n<0?w.push(id):w.splice(n,1);save();render();toast(n<0?'Added to watchlist.':'Removed from watchlist.')}
if(d.del){db.items=db.items.filter(i=>i.id!=d.del);save();render()}
if('logout'in d){db.user=null;save();location.hash='home';render()}
if('print'in d)print();
if('csv'in d){const rows=[['Item','Amount','Date'],...db.bids.filter(b=>b.user==db.user).map(b=>[item(b.item)?.title,b.amount,new Date(b.at).toISOString()])];const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(c=>`"${String(c??'').replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')}"`).join(',')).join('\n')],{type:'text/csv'}));a.download='bids.csv';a.click()}});
setInterval(()=>{let changed=false;document.querySelectorAll('[data-clock]').forEach(el=>{const i=item(el.dataset.clock);if(!i)return;el.textContent=clock(i);if(el.dataset.phase!=phase(i))changed=true});if(changed)$('#filters')?filter():render()},1000);
addEventListener('storage',e=>{if(e.key==KEY&&e.newValue){db=JSON.parse(e.newValue);render()}});
$('#catMenu').innerHTML='<a href="#browse">All antiques</a>'+CATEGORIES.map(c=>`<a href="#browse/${encodeURIComponent(c)}">${c}</a>`).join('');
addEventListener('hashchange',()=>{render();scrollTo(0,0)});render();
