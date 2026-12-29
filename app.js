import {menu, login, dashboard, esc, categories, stateName} from './render.js';
import {setupSearch} from './search.js';
import {catalog} from './catalog.js';

const root=document.querySelector('#app');
const isAdmin=document.body.dataset.page==='admin';
let credential=null, busy=false, config=null;
const cfg=window.FLA_CONFIG||{};
const url=String(cfg.url||'').trim().replace(/\/$/,'');
const key=String(cfg.publishableKey||'').trim();
const emptyConfig=!url&&!key;
function isPublicKey(k){
 if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(k))return true;
 try{
  const header=k.split('.');
  if(header.length!==3)return false;
  return JSON.parse(atob(header[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon';
 }catch{return false;}
}
if(/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)&&isPublicKey(key))config={url,key};
class ApiError extends Error{constructor(status){super('API '+status);this.status=status;}}
async function api(path,{method='GET',body,token,write=false}={}){
 if(!config)throw new Error('not configured');
 const headers={apikey:config.key,Accept:'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 if(body!==undefined)headers['Content-Type']='application/json';
 if(write)headers.Prefer='return=representation';
 const response=await fetch(config.url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw new ApiError(response.status);
 const value=await response.text();
 return value?JSON.parse(value):null;
}
const fields='id,category,name,description,price,state';
function validateRow(p){
 return p&&Number.isSafeInteger(p.id)&&p.id>0&&categories.includes(p.category)&&typeof p.name==='string'&&typeof p.description==='string'&&(p.price===null||Number.isSafeInteger(p.price)&&p.price>=0)&&Object.hasOwn(stateName,p.state);
}
async function loadProducts(token){
 const rows=[];
 for(let offset=0;;offset+=200){
  const page=await api('/rest/v1/fla_products?select='+fields+'&order=id.asc&limit=200&offset='+offset+(token?'':'&state=neq.hidden'),{token});
  if(!Array.isArray(page)||!page.every(validateRow))throw new Error('invalid response');
  rows.push(...page);
  if(page.length<200)return rows;
  if(offset>=10000)throw new Error('too many products');
 }
}
function message(text,good=false){
 const n=root.querySelector('#panel-notice');
 if(n){n.textContent=text;n.classList.toggle('good',good);n.hidden=false;n.scrollIntoView({block:'nearest'});}
 else showLogin(text);
}
function displayMenu(rows,banner=''){
 root.innerHTML=menu(rows);
 if(banner){
  const n=document.createElement('p'); n.className='setup-banner'; n.setAttribute('role','status'); n.textContent=banner;
  root.querySelector('#menu').prepend(n);
 }
 setupSearch();
}
function showLogin(msg=''){
 credential=null;
 root.innerHTML=login('',msg);
}
function showDashboard(rows,notice='',kind=''){
 root.innerHTML=dashboard(rows,null,notice,kind);
 setupSearch();
}
function blocked(msg){
 root.innerHTML='<main class="wrap manage"><h1>پنل مدیریت فلا برگر</h1><p class="alert" role="alert">'+esc(msg)+'</p><a href="./index.html">بازگشت به منو</a></main>';
}
function priceField(value){
 const p=String(value??'').trim().replace(/[۰-۹٠-٩]/g,c=>String(c.codePointAt(0)-(c<'۰'?1632:1776))).replaceAll('٬','').replaceAll(',','');
 if(!p)return null;
 if(!/^\d{1,10}$/.test(p))throw new Error('قیمت باید عدد صحیح و نامنفی به تومان باشد.');
 return Number(p);
}
function productData(data){
 const name=String(data.get('name')||'').trim(),description=String(data.get('description')||'').trim();
 const category=String(data.get('category')||''),state=String(data.get('state')||'');
 if(!name||name.length>100||description.length>700||!categories.includes(category)||!Object.hasOwn(stateName,state))throw new Error('نام، دسته و وضعیت معتبر لازم است.');
 return {name,description,category,state,price:priceField(data.get('price'))};
}
function itemId(data){
 const raw=String(data.get('id')||'');
 if(!/^[1-9]\d{0,14}$/.test(raw))throw new Error('محصول معتبر نیست.');
 return raw;
}
root.addEventListener('submit',async e=>{
 const form=e.target;
 e.preventDefault();
 if(!isAdmin||!config||busy||!(form instanceof HTMLFormElement))return;
 const action=form.dataset.action;
 if(!['login','logout','price','edit','add'].includes(action))return;
 const data=new FormData(form);
 busy=true;
 const buttons=[...root.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
 try{
  if(action==='login'){
   let auth;
   try{auth=await api('/auth/v1/token?grant_type=password',{method:'POST',body:{email:String(data.get('email')).trim(),password:String(data.get('password'))}});}
   catch(err){showLogin(err.status===400||err.status===401?'ایمیل یا رمز درست نیست.':'ورود انجام نشد؛ اتصال اینترنت یا پروژه را بررسی کن.');return;}
   if(typeof auth?.access_token!=='string'){showLogin('ورود انجام نشد.');return;}
   credential=auth.access_token;
   try{
    const members=await api('/rest/v1/fla_menu_admins?select=user_id',{token:credential});
    if(!Array.isArray(members)||!members.length){showLogin('این حساب اجازه مدیریت منو را ندارد.');return;}
    showDashboard(await loadProducts(credential));
   }catch{showLogin('ورود انجام شد ولی دسترسی پنل یا اتصال پایگاه داده برقرار نشد.');}
   return;
  }
  if(action==='logout'){
   const token=credential;credential=null;showLogin();
   if(token)try{await api('/auth/v1/logout?scope=local',{method:'POST',token});}catch{}
   return;
  }
  if(!credential){showLogin('برای مدیریت دوباره وارد شو.');return;}
  let body,id;
  try{
   body=action==='price'?{price:priceField(data.get('price'))}:productData(data);
   if(action!=='add')id=itemId(data);
  }catch(err){message(err.message);return;}
  let saved;
  try{
   saved=await api('/rest/v1/fla_products'+(id?'?id=eq.'+id:''),{method:id?'PATCH':'POST',body,token:credential,write:true});
  }catch(err){
   if(err.status===401){showLogin('اعتبار ورود تمام شده؛ دوباره وارد شو.');return;}
   if(err.status===403){message('اجازه ذخیره تغییرات وجود ندارد.');return;}
   message('ذخیره تأیید نشد. قبل از تلاش دوباره، پنل را تازه کن تا محصول تکراری ثبت نشود.');return;
  }
  if(!Array.isArray(saved)||saved.length!==1||!validateRow(saved[0])){message('ذخیره تأیید نشد؛ قبل از تلاش دوباره پنل را تازه کن.');return;}
  try{
   showDashboard(await loadProducts(credential),'تغییرات ذخیره شد.','good');
   root.querySelector('#p'+saved[0].id)?.scrollIntoView({block:'center'});
  }catch{message('تغییرات ذخیره شد، ولی تازه‌سازی فهرست انجام نشد. صفحه را دوباره باز کن.',true);}
 }finally{
  busy=false;
  root.querySelectorAll('button').forEach(b=>b.disabled=false);
 }
});
if(isAdmin){
 if(!config)blocked(emptyConfig?'ابتدا پایگاه داده Supabase را مطابق راهنما وصل کن.':'تنظیمات اتصال معتبر نیست؛ URL پروژه و کلید عمومی را بررسی کن.');
 else showLogin();
}else if(!config){
 displayMenu(catalog,emptyConfig?'پیش‌نمایش کاتالوگ • قیمت‌ها هنوز وارد نشده‌اند.':'تنظیمات اتصال معتبر نیست؛ این فقط پیش‌نمایش کاتالوگ است.');
}else{
 try{displayMenu(await loadProducts());}
 catch{displayMenu([],'منوی آنلاین موقتاً در دسترس نیست. لطفاً صفحه را دوباره بارگذاری کن.');}
}
