const $=s=>document.querySelector(s), panel=$('dialog'), money=n=>'₹'+n.toLocaleString('en-IN'), esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),get=(k,d)=>JSON.parse(localStorage.getItem('blendday:'+k)||'null')??d,save=(k,v)=>localStorage.setItem('blendday:'+k,JSON.stringify(v))
let items=[], cart=get('cart',{}), fav=get('fav',[]), auth=get('auth',null), section='', sort='featured', current=0, discount=false,connected=false, noticeTimer, busy=false
const paths={Search:'M17 17l5 5 M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0',Account:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',Wishlist:'M12 21 3 12C-3 4 7 0 12 7 17 0 27 4 21 12Z',Bag:'M4 7h16l1 15H3ZM8 9V6a4 4 0 1 1 8 0v3',Next:'M4 12h16m-7-7 7 7-7 7',Previous:'M20 12H4m7-7-7 7 7 7'}
const icon=s=>'<svg viewBox="0 0 24 24"><path d="'+paths[s]+'"/></svg>',btn=(label,action,cls='')=>'<button type="button" class="'+cls+'" onclick="'+action+'">'+label+'</button>', control=(s,a,n)=>'<button aria-label="'+s+'" onclick="'+a+'">'+icon(s)+(n?'<sup>'+n+'</sup>':'')+'</button>'
const byId=id=>items.find(p=>p.id==id), live=()=>items.filter(p=>p.active), picture=p=>'<img src="'+esc(/^(https:\/\/|d[0-9]+\.webp$)/.test(p.image)?p.image:'d10093673906496.webp')+'" alt="'+esc(p.name)+'">'
function icons(){save('cart',cart); save('fav',fav);$('#icons').innerHTML=control('Search','search()')+control('Account','account()')+control('Wishlist','wishlist()',fav.length)+control('Bag','bag()',Object.values(cart).reduce((a,b)=>a+b,0))}
function show(t,html){$('#title').textContent=t;$('#body').innerHTML=html;$('#error').textContent='';if(!panel.open)panel.showModal();panel.scrollTop=0}
panel.onclick=e=>{if(e.clientX<panel.getBoundingClientRect().left)panel.close()}
function toast(t){clearTimeout(noticeTimer);$('#toast').textContent=t;noticeTimer=setTimeout(()=>$('#toast').textContent='',3800)}
function slide(n){current=(n+3)%3;let [label,heading,img,cat]=[['Everyday essentials','The art of<br><em>living well.</em>','d10093673906496','All'],['Kitchen essentials','A little less<br><em>prep time.</em>','d10088284684608','Kitchen'],['Desk essentials','A better<br><em>desk setup.</em>','d10088444297536','Desk']][current];$('#hero').className='alt';$('#hero').style.setProperty('--image','url('+img+'.webp)');$('#copy').innerHTML='<small>'+label.toUpperCase()+'</small><h1>'+heading+'</h1>'+btn('Shop collection '+icon('Next'),"collection('"+cat+"')",'solid');$('#steps').innerHTML='0'+(current+1)+' '+[0,1,2].map(i=>btn('<span aria-label="Slide '+(i+1)+'"></span>','slide('+i+')',i===current?'active':'')).join('')+' 03'}
$('#arrows').innerHTML=control('Previous','slide(current-1)')+control('Next','slide(current+1)')
function cats(){return ['All',...new Set(live().map(p=>p.category))]}
function menu(){show('Shop',cats().map((c,i)=>'<div class="row">'+btn(esc(c)+(i?'':' products'),'collection(cats()['+i+'])','grow')+'→</div>').join('')+btn('New arrivals',"collection('All','new')",'solid')+'<p><a href="#about" onclick="panel.close()">Our story</a></p>')}
function collection(c,s='featured'){section=c;sort=s;panel.close();render();$('#shop').scrollIntoView()}
function render(){
icons();let list=live();if(section&&section!='All')list=list.filter(p=>p.category===section)
if(sort!='featured')list.sort((a,b)=>sort=='new'?b.id-a.id:sort=='low'?a.price-b.price:b.price-a.price)
$('#heading').textContent=section?(sort=='new'?'New arrivals':section=='All'?'Shop all':section):'Bestsellers'
$('#all').hidden=!!section
$('#filters').innerHTML=section?cats().map((c,i)=>btn(esc(c),'collection(cats()['+i+'],sort)',section==c?'active':'')).join('')+'<select aria-label="Sort" onchange="sort=this.value;render()">'+Object.entries({featured:'Featured',new:'Newest',low:'Price: low to high',high:'Price: high to low'}).map(([v,l])=>'<option value="'+v+'" '+(v==sort?'selected':'')+'>'+l+'</option>').join('')+'</select>':''
$('#products').innerHTML=(section?list:list.slice(0,8)).map(p=>'<article>'+btn('<figure>'+picture(p)+'</figure>'+esc(p.name)+'<span>'+money(p.price)+'</span>','product('+p.id+')')+'<button aria-label="Save '+esc(p.name)+'" class="heart '+(fav.includes(p.id)?'saved':'')+'" onclick="heart('+p.id+')">'+icon('Wishlist')+'</button>'+(p.stock?'<button class="plus" aria-label="Add '+esc(p.name)+'" onclick="add('+p.id+')">+</button>':'<b class="badge">Sold out</b>')+'</article>').join('')||(connected?'<p>No items in this collection.</p>':'<p>Loading products…</p>')
}
function heart(id){fav=fav.includes(id)?fav.filter(x=>x!=id):[...fav,id];render()}
function rows(list,w=false){return list.map(p=>'<div class="row">'+picture(p)+btn(esc(p.name)+'<br>'+money(p.price),'product('+p.id+')','grow')+(w?btn('Remove','heart('+p.id+');wishlist()','line'):'→')+'</div>').join('')||'<p>'+(w?'Tap a heart to save your favourites.':'No products found.')+'</p>'}
function wishlist(){show('Wishlist',rows(live().filter(p=>fav.includes(p.id)),true)+btn('Continue shopping',"collection('All')",'solid'))}
function search(){show('Search','<input id="q" type="search" placeholder="Search products or categories" oninput="results(this.value)"><div id="matches"></div>');results('');$('#q').focus()}
function results(v){$('#matches').innerHTML=rows(live().filter(p=>(p.name+' '+p.category).toLowerCase().includes(v.trim().toLowerCase())))}
function product(id){let p=byId(id);show(p.name,picture(p)+'<h3>'+money(p.price)+'</h3><p>'+esc(p.description)+'</p>'+(p.stock?btn('Add to bag','add('+id+')','solid'):'Sold out')+btn(fav.includes(id)?'Remove from wishlist':'Save to wishlist','heart('+id+');product('+id+')','solid')+'<p>Cash on delivery · India</p>')}
function add(id,n=1){cart[id]=Math.min(byId(id).stock,20,(cart[id]||0)+n);if(cart[id]<=0)delete cart[id];icons();bag()}
const lines=()=>live().filter(p=>cart[p.id]),total=()=>lines().reduce((n,p)=>n+p.price*cart[p.id],0)
function summary(){let t=total(),d=discount?Math.floor(t/10):0,s=t>2000?0:99;return '<p>Subtotal · '+money(t)+'<br>Shipping · '+(s?money(s):'Free')+(d?'<br>WELCOME10 · −'+money(d):'')+'</p><h3>Total '+money(t+s-d)+'</h3>'}
function bag(){show('Shopping bag',lines().length?lines().map(p=>'<div class="row">'+picture(p)+'<div class="grow">'+esc(p.name)+'<div class="qty">'+btn('−','add('+p.id+',-1)')+cart[p.id]+btn('+','add('+p.id+')')+btn('Remove','add('+p.id+',-20)','line')+'</div></div>'+money(p.price*cart[p.id])+'</div>').join('')+'<form class="row" onsubmit="event.preventDefault();applyDiscount()"><input id="coupon" placeholder="Discount code" value="'+(discount?'WELCOME10':'')+'"><button>Apply</button></form>'+summary()+btn('Checkout →','checkout()','solid'):'<p>Your bag is empty.</p>'+btn('Shop collection',"collection('All')",'solid'))}
function applyDiscount(){let c=$('#coupon').value.trim().toUpperCase();discount=c=='WELCOME10';bag();if(c&&!discount)$('#error').textContent='Invalid discount code'}
function info(){show('Delivery & returns','<p>India only. Cash on delivery. Shipping is ₹99, waived on orders over ₹2,000 before discounts.</p><p>Preview store. No items will be dispatched. Return terms are pending seller approval.</p>')}
slide(0);render()
async function api(path,data,method=data?'POST':'GET',guest=false){
let headers={apikey:key,'Content-Type':'application/json'}
if(auth&&!guest)headers.Authorization='Bearer '+auth.access_token
let r=await fetch(url+path,{method,headers,body:data?JSON.stringify(data):undefined})
let result=await r.text();try{result=JSON.parse(result)}catch{}
if(!r.ok){if(r.status===401&&!guest){auth=null;save('auth',null)}throw Error(result?.msg||result?.message||result?.error_description||'Please sign in again.')}
return result
}
const db=(path,...args)=>api('/rest/v1/blendday_'+path,...args),rpc=(path,data={})=>api('/rest/v1/rpc/blendday_'+path,data)
async function refresh(){
try{items=await db('products?order=id.asc',null,'GET',true);connected=true;fav=fav.filter(id=>byId(id));for(let id in cart)if(!byId(id))delete cart[id];render()}
catch{connected=false;$('#products').innerHTML=btn('Retry loading products','refresh()','pill');toast('Catalogue unavailable · Try refreshing')}
}
function fail(e){if(panel.open)$('#error').textContent=e.message;else toast(e.message)}
const input=(n,label,type='text',value='',opts='')=>'<label>'+label+'<input required name="'+n+'" type="'+type+'" value="'+esc(value)+'" '+opts+'></label>'
const form=(action,fields,label)=>'<form onsubmit="event.preventDefault();submitForm(this,'+action+')">'+fields+'<button class="solid">'+label+'</button></form>'
async function submitForm(el,action){if(busy)return;busy=true;let b=el.querySelector('button');b.disabled=true;$('#error').textContent='';try{await action(Object.fromEntries(new FormData(el)))}catch(e){fail(e)}finally{busy=false;b.disabled=false}}
let destination='account'
function signin(target='account',create=false){
destination=target
show(create?'Create account':'Sign in','<p>'+(target=='admin'?'Use the store owner’s verified email.':target=='checkout'?'Sign in to place your order. Your bag will be saved.':'Track your orders and delivery status.')+'</p>'+form(create?'register':'login',input('email','Email','email')+input('password','Password','password','','minlength="8"'),create?'Create account':'Sign in')+btn(create?'Back to sign in':'Create account','signin(destination,'+!create+')','solid'))}
async function register(data){let r=await api('/auth/v1/signup',data,'POST',true);if(r.access_token)return start(r);show('Check your email','<p>Confirm your email, then return here to sign in. If you already have an account, sign in directly.</p>'+btn('Sign in','signin(destination)','solid'))}
async function login(data){start(await api('/auth/v1/token?grant_type=password',data,'POST',true))}
function start(r){auth={access_token:r.access_token,user:r.user,expires_at:r.expires_at};save('auth',auth);({admin,checkout,account})[destination]()}
async function logout(){try{await api('/auth/v1/logout?scope=local',{})}catch{}auth=null;save('auth',null);panel.close();refresh()}
function checkout(){if(!connected)return show('Checkout unavailable','<p>We could not reach the store. Your bag is saved.</p>'+btn('Retry','refresh().then(bag)','solid'))
if(!lines().length)return bag()
show(auth?'Checkout':'Guest checkout',summary()+'<p>Cash on delivery · India<br>Test orders only. No dispatch or payment.</p>'+(!auth?'<p>No account required. Guest test orders won’t appear in an account or reserve stock.</p>':'')+form('place',input('name','Full name','text','','minlength="2"')+input('phone','Mobile number','tel','','pattern="[6-9][0-9]{9}"')+input('street','House and street','text','','minlength="5"')+input('city','City and state')+input('pin','PIN code','text','','inputmode="numeric" pattern="[1-9][0-9]{5}"'),'Place test order')+(!auth?btn('Sign in instead',"signin('checkout')",'line'):''))}
async function place(address){const guest=!auth;let t=total(),expected=t+(t>2000?0:99)-(discount?Math.floor(t/10):0), fingerprint=JSON.stringify([cart,expected,address,guest?'guest':auth.user.id]),request_id=crypto.randomUUID()
let k=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(fingerprint)))).join('-')
request_id=get(k,request_id);save(k,request_id)
let id=await api('/rest/v1/rpc/blendday_'+(guest?'guest_checkout':'checkout'),{address,bag:cart,expected,request_id,code:discount?'WELCOME10':''},'POST',guest)
localStorage.removeItem('blendday:'+k);cart={};discount=false;icons();show('Order confirmed','<p>Test order #'+esc(id.slice(0,8))+' · '+money(expected)+'</p>'+(guest?'<p>Save this reference for your records. No payment was collected.</p>'+btn('Continue shopping',"collection('All')",'solid'):btn('View orders','account()','solid')));refresh()}
function orders(list,manage=false){return list.map(o=>'<details><summary>#'+esc(o.id.slice(0,8))+' · '+money(o.total)+' · '+esc(o.status)+'</summary><p>'+new Date(o.created_at).toLocaleDateString('en-IN')+' · Cash on delivery</p>'+o.products.map(p=>esc(p.name)+' × '+p.qty+' · '+money(p.price*p.qty)).join('<br>')+'<p>Shipping '+money(o.shipping)+' · Discount '+money(o.discount)+'</p><p>'+['name','phone','street','city','pin'].map(k=>esc(o.delivery[k])).join(', ')+'</p>'+(manage&&!['Cancelled','Delivered'].includes(o.status)?['Packed','Shipped','Delivered','Cancelled'].filter(s=>s!==o.status).map(s=>btn(s,"statusChange('"+o.id+"','"+s+"')",'pill')).join(' '):'')+'</details>').join('')||'<p>No orders yet.</p>'}
async function account(){if(!auth)return signin();show('My account','<p>'+esc(auth.user.email)+'</p>'+btn('Sign out','logout()','line')+'<h3>My orders</h3><div id="orders"></div>');try{let list=await db('orders?buyer=eq.'+encodeURIComponent(auth.user.id)+'&order=created_at.desc');if($('#orders'))$('#orders').innerHTML=orders(list)}catch(e){fail(e)}}
let inventory=[],sources=[]
function sourcing(p){
const s=sources.find(row=>row.product_id===p.id)
if(!s)return ''
const net=p.price-Number(s.cost)-50
return '<div class="supply"><a target="_blank" rel="noopener noreferrer" class="line" href="'+esc(/^https:\/\//i.test(s.link)?s.link:'#')+'">Dropplier →</a><br>'+esc(s.sku)+'<br>Cost '+money(Number(s.cost))+' · Est. '+money(Math.round(net*100)/100)+' ('+(100*net/p.price).toFixed(1)+'%)<br>After WELCOME10 '+money(Math.round((net-Math.floor(p.price/10))*100)/100)+'</div>'
}
const adminViews=['Overview','Orders','Inventory','Customers']
const orderStages=['Pending','Packed','Shipped','Delivered','Cancelled']
const adminFormatDate=new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeZone:'Asia/Kolkata'})
let adminState=null, adminView='Overview', adminRevision=0, adminBusy=false
const adminFind=(value,query)=>String(value??'').toLowerCase().includes(query)
const adminTotal=(list,field='total')=>list.reduce((total,row)=>total+(Number(row[field])||0),0)
const adminOption=(value,label=value)=>'<option value="'+esc(value)+'">'+esc(label)+'</option>'
const adminCards=rows=>'<div class="admin-cards">'+rows.map(([label,value])=>'<div><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>').join('')+'</div>'
async function adminList(path){
  const rows=[],limit=200
  for(let offset=0;offset<4000;offset+=limit){
    const batch=await db(path+'&limit='+limit+'&offset='+offset)
    if(!Array.isArray(batch))throw Error('Unexpected admin data. Try refreshing.')
    rows.push(...batch)
    if(batch.length<limit)return {rows,partial:false}
  }
  return {rows,partial:true}
}
async function admin(view=adminView){
  if(!auth){adminState=null;return signin('admin')}
  const request=++adminRevision,user=auth.user.id
  show('Store admin','<p role="status">Checking access…</p>')
  adminState=null
  try{
    const allowed=await rpc('manager')
    if(request!==adminRevision||!panel.open||auth?.user?.id!==user||$('#title').textContent!=='Store admin')return
    if(allowed!==true)return show('Restricted access','<p>Sign in with the verified owner email.</p>'+btn('Sign out','logout()','solid'))
    const [orderData,productData,supplierData]=await Promise.all([
      adminList('orders?order=created_at.desc,id.desc'),adminList('products?order=id.asc'),
      adminList('sourcing?order=product_id.asc').catch(()=>({rows:[],unavailable:true}))
    ])
    if(request!==adminRevision||!panel.open||auth?.user?.id!==user||$('#title').textContent!=='Store admin')return
    inventory=productData.rows;sources=supplierData.rows
    adminState={user,orders:orderData.rows,partial:orderData.partial||productData.partial||supplierData.partial,supplyUnavailable:supplierData.unavailable}
    adminScreen(view)
  }catch(e){if(request===adminRevision&&panel.open&&$('#title').textContent==='Store admin'){show('Store admin','<p>Could not load the admin.</p>'+btn('Retry','admin()','pill'));fail(e)}}
}
function adminScreen(view){
  if(!adminState||auth?.user?.id!==adminState.user||!adminViews.includes(view))return
  adminView=view
  const opts=(values,label)=>adminOption('',label)+values.map(x=>adminOption(x)).join('')
  let filters=''
  if(view==='Orders')filters='<input type="search" id="adminQuery" aria-label="Find orders" placeholder="Order ID, customer or product"><select id="adminFilter" aria-label="Order status">'+opts(orderStages,'All statuses')+'</select><select id="adminKind" aria-label="Customer type">'+opts(['Guest','Account'],'Guest and account')+'</select>'
  if(view==='Inventory')filters='<input type="search" id="adminQuery" aria-label="Find products" placeholder="Product, collection or SKU"><select id="adminFilter" aria-label="Inventory status">'+opts(['Low stock','Sold out','Hidden','Published'],'All stock and visibility')+'</select>'+btn('Add product','edit()','solid')
  if(view==='Customers')filters='<input type="search" id="adminQuery" aria-label="Find customers" placeholder="Customer name or phone"><select id="adminKind" aria-label="Customer type">'+opts(['Guest','Account'],'Guest and account')+'</select>'
  const csv=['Orders','Inventory'].includes(view)?btn('Export filtered CSV','adminExport()','pill'):''
  show('Store admin','<section class="admin-shell"><div class="admin-head"><p><strong>Blendday Essentials</strong> · Test mode</p><div>'+btn('Refresh','admin()','line')+' '+btn('Sign out','logout()','line')+'</div></div><div class="admin-tabs" role="group" aria-label="Admin sections">'+adminViews.map(name=>'<button type="button" aria-pressed="'+(name===view)+'" onclick="adminScreen(\''+name+'\')">'+name+'</button>').join('')+'</div>'+
    (adminState.partial?'<p class="admin-note" role="status">Results are limited to the first 4,000 rows per list.</p>':'')+
    '<h3>'+view+'</h3>'+(filters?'<div class="admin-filters">'+filters+csv+'</div>':'')+'<div id="adminResults"></div></section>')
  for(const field of ['#adminQuery','#adminFilter','#adminKind'])$(field)?.addEventListener(field==='#adminQuery'?'input':'change',adminDraw)
  adminDraw()
}
const adminOrderKind=o=>o.buyer?'Account':'Guest'
const adminStock=p=>Number(p.stock)||0
function adminCustomers(list){
  const customers=new Map()
  for(const o of list){
    const d=o.delivery??{},phone=String(d.phone??'').replace(/\D/g,''),type=adminOrderKind(o)
    const group=o.buyer?'account:'+o.buyer:phone?'guest:'+phone:'order:'+o.id
    if(!customers.has(group))customers.set(group,{name:d.name||'Unnamed customer',phone,type,orders:0,total:0})
    const c=customers.get(group);c.orders++;if(o.status!=='Cancelled')c.total+=Number(o.total)||0
  }
  return [...customers.values()]
}
function adminFiltered(){
  if(!adminState||auth?.user?.id!==adminState.user)return []
  const q=$('#adminQuery')?.value.trim().toLowerCase()||'',f=$('#adminFilter')?.value||'',kind=$('#adminKind')?.value||''
  if(adminView==='Orders')return adminState.orders.filter(o=>(!f||o.status===f)&&(!kind||adminOrderKind(o)===kind)&&
      (!q||[o.id,o.delivery?.name,o.delivery?.phone,...(o.products??[]).map(p=>p.name)].some(x=>adminFind(x,q))))
  if(adminView==='Inventory')return inventory.filter(p=>(!f||({
    'Low stock':p.active&&adminStock(p)>0&&adminStock(p)<=5,'Sold out':p.active&&adminStock(p)===0,
    Hidden:!p.active,Published:p.active
  })[f])&&(!q||[p.name,p.category,sources.find(s=>s.product_id===p.id)?.sku].some(x=>adminFind(x,q))))
  if(adminView==='Customers')return adminCustomers(adminState.orders).filter(c=>(!kind||c.type===kind)&&
      (!q||[c.name,c.phone].some(x=>adminFind(x,q))))
  return []
}
function adminListHtml(list,render,label){
  return '<p class="admin-count">'+list.length+' '+(list.length===1?({orders:'order',products:'product',customers:'customer'})[label]:label)+(list.length>100?' · showing first 100; narrow filters for more':'')+'</p>'+
      (list.length?list.slice(0,100).map(render).join(''):'<p>No matching '+label+'.</p>')
}
function adminOrderThumbnail(line){
  const id=String(line.id??line.product_id??'')
  const image=id?inventory.find(product=>String(product.id)===id)?.image:null
  const source=typeof image==='string'&&/^(?:https:\/\/[^\s]+|d[0-9]+\.webp)$/.test(image)?image:null
  return '<span class="admin-order-thumb" aria-hidden="true">'+
    (source?'<img src="'+esc(source)+'" alt="" width="44" height="44" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">':'')+'</span>'
}
function adminOrderRow(o){
  const id=String(o.id), safeId=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)
  const date=new Date(o.created_at),d=o.delivery??{}
  const actions=safeId&&!['Cancelled','Delivered'].includes(o.status)?orderStages.slice(1)
    .filter(x=>x!==o.status).map(x=>btn(x,"statusChange('"+id+"','"+x+"')",'pill')).join(' '):''
  return '<details class="admin-record"><summary><strong>#'+esc(id.slice(0,8))+'</strong> · '+esc(money(Number(o.total)||0))+' · '+esc(o.status)+' · '+adminOrderKind(o)+'</summary><p>'+(!Number.isNaN(+date)?adminFormatDate.format(date):'Date unavailable')+' · Test order</p><p>'+['name','phone','street','city','pin'].map(k=>esc(d[k])).filter(Boolean).join(', ')+'</p>'+
    '<ul class="admin-order-lines" role="list">'+ (o.products??[]).map(p=>'<li>'+adminOrderThumbnail(p)+'<span>'+esc(p.name)+' × '+esc(p.qty)+' · '+money((Number(p.price)||0)*(Number(p.qty)||0))+'</span></li>').join('')+'</ul>'+
    '<p>Shipping '+money(Number(o.shipping)||0)+' · Discount '+money(Number(o.discount)||0)+'</p><div class="admin-actions">'+actions+'</div></details>'
}
function adminDraw(){
  if(!adminState||auth?.user?.id!==adminState.user||!$('#adminResults'))return
  let html
  const list=adminFiltered()
  if(adminView==='Overview'){
    const rows=adminState.orders,open=rows.filter(o=>!['Cancelled','Delivered'].includes(o.status)),delivered=rows.filter(o=>o.status==='Delivered')
    html=adminCards([['Test orders',rows.length],['Open test orders',open.length],['Delivered test value',money(adminTotal(delivered))],['Low / zero stock',inventory.filter(p=>p.active&&adminStock(p)<=5).length]])+
      '<p class="admin-note">Test activity only. No payments were collected or shipments sent by this dashboard.</p><h4>Recent orders</h4>'+ (rows.length?rows.slice(0,5).map(adminOrderRow).join(''):'<p>No test orders yet.</p>')
  }else if(adminView==='Orders')html=adminListHtml(list,adminOrderRow,'orders')
  else if(adminView==='Inventory')html='<p class="admin-note">Low stock: 1–5 units. Stock is a local test limit; check supplier availability before fulfilment.'+(adminState.supplyUnavailable?' Supplier details could not be loaded.':'')+'</p>'+
    adminListHtml(list,p=>'<div class="row admin-record admin-product">'+picture(p)+'<div class="grow"><strong>'+esc(p.name)+'</strong><br>'+esc(p.category)+' · '+money(Number(p.price)||0)+'<br>'+adminStock(p)+' available · '+(p.active?'Published':'Hidden')+
      sourcing(p)+'</div>'+(Number.isSafeInteger(Number(p.id))?btn('Edit','edit('+Number(p.id)+')','line'):'')+'</div>','products')
  else html='<p class="admin-note">From order history only. Guest orders are grouped by delivery phone.</p>'+adminListHtml(list,c=>'<div class="admin-record"><strong>'+esc(c.name)+'</strong> · '+c.type+'<br>'+esc(c.phone)+' · '+c.orders+' order'+(c.orders===1?'':'s')+' · '+money(c.total)+' non-cancelled test value</div>','customers')
  $('#adminResults').innerHTML=html
}
function adminCSV(value){
  let s=String(value??'')
  if(/^[\s\uFEFF]*[=+@-]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s
  return '"'+s.replace(/"/g,'""')+'"'
}
function adminExport(){
  if(!adminState||auth?.user?.id!==adminState.user||!['Orders','Inventory'].includes(adminView))return
  const list=adminFiltered(),isOrders=adminView==='Orders'
  const rows=isOrders?[['Order ID','Created','Status','Checkout type','Test order value INR'],...list.map(o=>[o.id,o.created_at,o.status,adminOrderKind(o),o.total])]:
    [['Product ID','Name','Collection','Price INR','Stock','Visibility'],...list.map(p=>[p.id,p.name,p.category,p.price,p.stock,p.active?'Published':'Hidden'])]
  const csv='\ufeff'+rows.map(r=>r.map(adminCSV).join(',')).join('\r\n')
  const object=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
  const link=document.createElement('a');link.href=object;link.download='blendday-'+adminView.toLowerCase()+'.csv';link.click()
  setTimeout(()=>URL.revokeObjectURL(object),1000)
}
async function statusChange(id,status){
  if(adminBusy||!adminState||auth?.user?.id!==adminState.user||!orderStages.slice(1).includes(status))return
  const order=adminState.orders.find(o=>o.id===id)
  if(!order||order.status===status||['Cancelled','Delivered'].includes(order.status)||!confirm('Mark this test order as '+status+'?'))return
  adminBusy=true
  try{
    const path='orders?id=eq.'+encodeURIComponent(id)
    await db(path+'&status=eq.'+encodeURIComponent(order.status),{status},'PATCH')
    const latest=await db(path+'&select=status')
    if(latest[0]?.status!==status)throw Error('Status was not saved. Refresh and check the latest order status.')
    await refresh()
    if(panel.open&&$('#title').textContent==='Store admin')await admin()
  }catch(e){fail(e)}finally{adminBusy=false}
}
panel.addEventListener('close',()=>{if(panel.open)return;adminRevision++;if(adminState||$('#title').textContent==='Store admin')$('#body').replaceChildren();adminState=null;inventory=[];sources=[]})
let editing
function edit(id){editing=id;let p=inventory.find(x=>x.id==id)||{};show(id?'Edit product':'Add product',form('saveProduct',input('name','Product name','text',p.name)+input('price','Price in INR','number',p.price,'min="1" max="1000000"')+input('stock','Stock','number',p.stock,'min="0"')+input('category','Collection','text',p.category)+'<label>Upload image (JPG, PNG or WebP, up to 5 MB)<input type="file" name="file" accept="image/jpeg,image/png,image/webp"></label><label>Or use an HTTPS URL or built-in filename<input name="image" value="'+esc(p.image)+'"></label>'+input('description','Description','text',p.description)+'<select name="active"><option value="true">Published</option><option value="false" '+(p.active===false?'selected':'')+'>Hidden</option></select>','Save product')+btn('Cancel','admin()','solid'))}
async function saveProduct(data){
let file=data.file;delete data.file
if(file?.size){
let ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type]
if(!ext||file.size>5242880)throw Error('Choose a JPG, PNG or WebP up to 5 MB.')
let path='blendday-images/'+crypto.randomUUID()+'.'+ext
let res=await fetch(url+'/storage/v1/object/'+path,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+auth.access_token,'Content-Type':file.type},body:file})
if(!res.ok)throw Error('Upload failed. Check your file or sign in again.')
data.image=url+'/storage/v1/object/public/'+path
}
if(!/^(https:\/\/\S+|d[0-9]+\.webp)$/.test(data.image))throw Error('Enter an HTTPS image URL or keep the current product image');data.active=data.active==='true';await db('products'+(editing?'?id=eq.'+editing:''),data,editing?'PATCH':'POST');await refresh();admin()}
if(auth?.expires_at<Date.now()/1000){auth=null;save('auth',null)}
if(url)refresh()
