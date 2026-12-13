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
return '<div class="supply"><a target="_blank" rel="noopener noreferrer" class="line" href="'+esc(s.link)+'">Dropplier →</a><br>'+esc(s.sku)+'<br>Cost '+money(Number(s.cost))+' · Est. '+money(Math.round(net*100)/100)+' ('+(100*net/p.price).toFixed(1)+'%)<br>After WELCOME10 '+money(Math.round((net-Math.floor(p.price/10))*100)/100)+'</div>'
}
async function admin(){if(!auth)return signin('admin');show('Store admin','<p>Checking access…</p>');try{
if(!await rpc('manager'))return show('Restricted access','<p>Sign in with the verified owner email.</p>'+btn('Sign out','logout()','solid'))
let list=await db('orders?order=created_at.desc');inventory=await db('products?order=id.asc');sources=await db('sourcing?select=*')
show('Store admin','<h3>'+list.length+' orders · '+money(list.filter(o=>o.status==='Delivered').reduce((s,o)=>s+o.total,0))+' delivered</h3>'+orders(list,true)+'<h3>Inventory</h3><p>Supplier prices checked 12 Dec 2026. Estimates deduct ₹50 for delivery and exclude customer shipping charges, taxes, ads, fees and returns. Stock is a local test limit. Check supplier availability before fulfilment.</p>'+btn('New product','edit()','solid')+inventory.map(p=>'<div class="row">'+picture(p)+'<div class="grow">'+esc(p.name)+'<br>'+money(p.price)+' · '+(p.active?p.stock+' left':'Hidden')+sourcing(p)+'</div>'+btn('Edit','edit('+p.id+')','line')+'</div>').join('')+btn('Sign out','logout()','solid'))
}catch(e){fail(e)}}
async function statusChange(id,status){if(!confirm('Mark order as '+status+'?'))return;try{await db('orders?id=eq.'+id,{status},'PATCH');await refresh();admin()}catch(e){fail(e)}}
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
