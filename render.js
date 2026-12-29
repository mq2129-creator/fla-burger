

const stateName={available:'موجود',soldout:'ناموجود',hidden:'پنهان در منو'};
const categories=['صبحانه','چای','پیش‌غذا','ساندویچ','برگر','پیتزا','سالاد','نوشیدنی'];
const categoryOf=p=>p.category==='سیب‌زمینی'?'پیش‌غذا':p.category;
const styles=['☀','❧','▰','◒','✦','◔','✿','❋'];
const nf=new Intl.NumberFormat('fa-IR');
const num=n=>nf.format(n);
const esc=(s)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function shell(title,body,cls=''){
 return body;
}
const brand='<a class="wordmark" href="./index.html" aria-label="خانهٔ فلا برگر"><img src="./logo.webp" alt="فلا برگر" width="100" height="52"></a>';
function menu(rows){
 const sections=categories.map((cat,i)=>{
  const subset=rows.filter(p=>categoryOf(p)===cat);
  if(cat==='پیش‌غذا'){const order=['سیب زمینی ساده','سیب رویال','سیب زمینی ویژه فلا برگر','پیاز سوخاری'];const rank=p=>{const n=order.indexOf(p.name.replaceAll('‌',' '));return n<0?99:n;};subset.sort((a,b)=>rank(a)-rank(b)||a.id-b.id);}
  if(!subset.length)return '';
  return `<section class="category" id="c${i}"><div class="section-head"><div class="sect-symbol">${styles[i]}</div><div><div class="eyebrow">انتخاب از منو</div><h2>${esc(cat)}</h2></div><span class="count">${num(subset.length)} آیتم</span></div>
  <div class="cards">${subset.map(p=>`<article class="card" data-menu-item><div><h3>${esc(p.name)}</h3>${p.description?`<p>${esc(p.description)}</p>`:''}</div><div class="card-bottom">${p.state==='soldout'?'<span class="tag sold">ناموجود</span>':''}<span class="${p.price===null?'muted':'price'}">${p.price===null?'قیمت ثبت نشده':`${num(p.price)} <small>تومان</small>`}</span></div></article>`).join('')}</div></section>`;
 }).join('');
 const nav=categories.map((c,i)=>rows.some(p=>categoryOf(p)===c)?`<a href="#c${i}">${styles[i]} <span>${esc(c)}</span></a>`:'').join('');
 return shell('منوی دیجیتال',`<a class="skip" href="#menu">رفتن به منو</a><header class="top"><div class="wrap top-row">${brand}<a class="top-link" href="#menu">دیدن منو <span aria-hidden="true">↓</span></a></div></header>
 <main><div class="wrap hero"><div class="hero-content"><span class="hero-label"><span class="dot"></span> منوی دیجیتال فلا برگر</span>
 <h1>طعم لذیذ<br><em>در هر وعده.</em></h1><p>یه لقمه خوشمزگی، یه عالمه لذت! از صبحانه تا برگر و پیتزا، انتخابت رو پیدا کن.</p>
 <a class="primary" href="#menu">بریم سراغ منو <span aria-hidden="true">↓</span></a></div>
 <div class="hero-art" aria-hidden="true"><div class="hero-photo"><img src="./burger.webp" alt="" width="306" height="324"></div><b class="art-label" dir="ltr">FLA<br>BURGER<span>✷</span></b><span class="art-index" dir="ltr">MENU / 01</span></div></div>
 <div class="wrap browse" id="menu"><div class="browse-top"><div><span class="eyebrow">فلا برگر</span><h2>چی میل داری؟</h2></div>
 <label class="search"><span aria-hidden="true">⌕</span><input type="search" id="menu-search" placeholder="جست‌وجوی غذا…" aria-label="جست‌وجوی غذا"></label></div>
 <nav class="pills" aria-label="دسته‌های منو">${nav}</nav><p class="empty" id="empty-search" role="status" hidden>آیتمی با این عبارت پیدا نشد.</p>
 ${sections||'<p class="empty">فعلاً آیتمی در منو نمایش داده نمی‌شود.</p>'}</div></main>
 <footer><div class="wrap top-row">${brand}<span>منوی دیجیتال فلا برگر</span><a href="./admin.html">پنل مدیریت</a></div></footer>`);
}
function login(nonce,message=''){
 return shell('ورود مدیر',`<main class="login-wrap">${brand}<section class="login-panel"><span class="eyebrow">پنل فلا برگر</span><h1>ورود مدیر</h1><p>برای تغییر منو با ایمیل و رمز مدیر وارد شو.</p>
 ${message?`<p class="alert" role="alert">${esc(message)}</p>`:''}
 <form data-action="login" method="post"><label>ایمیل مدیریت<input name="email" type="email" required autocomplete="username" dir="ltr"></label><label>رمز مدیریت<input name="password" type="password" required maxlength="256" autocomplete="current-password"></label><button class="primary">ورود به پنل</button></form><a href="./index.html">بازگشت به منو</a></section></main>`,'manager');
}
const opt=(v,t,selected)=>`<option value="${esc(v)}"${selected===v?' selected':''}>${esc(t)}</option>`;
const csrf=()=>"";
const statusFields=p=>Object.entries(stateName).map(([v,t])=>opt(v,t,p.state||'available')).join('');
const categoriesFields=p=>categories.map(c=>opt(c,c,categoryOf(p))).join('');
function editor(p,session){
 return `<form class="editor" method="post" data-action="${p.id?'edit':'add'}">${csrf(session)}${p.id?`<input type="hidden" name="id" value="${p.id}">`:''}
 <div class="form-grid"><label>نام محصول<input name="name" required maxlength="100" value="${esc(p.name)}"></label>
 <label>دسته‌بندی<select name="category">${categoriesFields(p)}</select></label>
 <label>قیمت به تومان<input name="price" inputmode="numeric" maxlength="18" value="${esc(p.price)}" placeholder="بدون قیمت"></label>
 <label>وضعیت<select name="state">${statusFields(p)}</select></label></div>
 <label>توضیح یا ترکیبات<textarea name="description" maxlength="700" rows="2">${esc(p.description)}</textarea></label>
 <button class="primary">${p.id?'ذخیرهٔ تغییرات':'افزودن به منو'}</button></form>`;
}
function dashboard(rows,session,notice='',kind=''){
 return shell('مدیریت منو',`<header class="top"><div class="wrap top-row">${brand}<div class="actions"><a class="top-link" href="./index.html">نمایش منو ↗</a><form method="post" data-action="logout">${csrf(session)}<button class="subtle">خروج</button></form></div></div></header>
 <main class="wrap manage"><span class="eyebrow">فلا برگر / میز مدیریت</span><h1>مدیریت منو</h1><p class="intro">تغییرات پس از بارگذاری مجدد در منوی مشتری دیده می‌شن.</p>
 <p id="panel-notice" class="alert ${kind}" role="status" ${notice?'':'hidden'}>${esc(notice)}</p>
 <div class="stats"><div><strong>${num(rows.length)}</strong><span>کل محصولات</span></div><div><strong>${num(rows.filter(p=>p.state==='available').length)}</strong><span>موجود</span></div><div><strong>${num(rows.filter(p=>p.price===null).length)}</strong><span>بدون قیمت</span></div></div>
 <details class="add"><summary>＋ افزودن محصول</summary>${editor({},session)}</details>
 <div class="browse-top"><h2>محصولات</h2><label class="search">⌕<input type="search" id="admin-search" placeholder="پیدا کردن محصول…" aria-label="پیدا کردن محصول"></label></div>
 <p id="empty-search" class="empty" hidden>محصولی پیدا نشد.</p>
 <div class="manage-list">${rows.map(p=>`<article class="manage-item" id="p${p.id}" data-admin-item><div class="row-info"><strong>${esc(p.name)}</strong><small>${esc(categoryOf(p))} · ${stateName[p.state]}</small></div>
 <form class="quick" method="post" data-action="price">${csrf(session)}<input type="hidden" name="id" value="${p.id}"><input class="quick-input" name="price" inputmode="numeric" maxlength="18" aria-label="قیمت ${esc(p.name)} به تومان" value="${esc(p.price)}" placeholder="قیمت / تومان"><button class="subtle">ذخیره قیمت</button></form>
 <details><summary>ویرایش جزئیات</summary>${editor(p,session)}</details></article>`).join('')}</div>
 </main>`,'manager');
}


export {menu, login, dashboard, esc, categories, stateName};
