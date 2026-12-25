// The C wallet owns totals and the receipt ring. Browser storage only saves snapshots.
const key='szu.openworld.wallet.v1';
const money=n=>'¥'+n.toLocaleString('zh-CN');
const date=new Intl.DateTimeFormat('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
export function createWallet(c,places,dialog,mobile,apply,openStore){
 const chip=document.getElementById('walletBtn');
 document.getElementById('tools').append(chip);
 let failure='',last=null;
 function refresh(){
  const n=c.walletBalance(),label=money(n);
  chip.lastElementChild.textContent=mobile&&n>=10000?'¥'+(Math.floor(n/1000)/10)+'万':label;
  chip.setAttribute('aria-label','校园钱包，余额 '+label+(failure?'，未保存':''));
  chip.classList.toggle('unsaved',!!failure);
  chip.hidden=false;
 }
 function read(){
  try{
   const raw=localStorage.getItem(key);
   if(raw===last)return;
   const {version,earned,spent,count,rows,closet}=JSON.parse(raw);
   const gear=version===1?[529,0,4,9]:closet;
   const valid=n=>Number.isInteger(n)&&n>=0&&n<=2147483647;
   if(![1,2].includes(version)||![earned,spent,count].every(valid)||!Array.isArray(rows)||rows.length>c.walletCapacity())throw Error();
   if(!Array.isArray(gear)||gear.length!==4||!gear.every(valid)||!c.shopCheck(...gear,spent))throw Error();
   rows.forEach((r,i)=>{
    if(!Array.isArray(r)||r.length!==3||!r.every(valid))throw Error();
    c.walletStage(i,...r);
   });
   if(!c.walletRestore(earned,spent,count,rows.length))throw Error();
   c.shopRestore(...gear);
   last=raw;
  }catch{
   failure='无法读取本地存档，本次收益仅在当前页面有效。';
  }
 }
 function gear(){return [c.shopItems(),c.shopWorn(0),c.shopWorn(1),c.shopWorn(2)]}
 function deposit(){
  if(!failure)try{
   const rows=Array.from({length:c.walletSize()},(_,i)=>[0,1,2].map(j=>c.walletField(i,j)));
   const raw=JSON.stringify({version:2,closet:gear(),earned:c.walletIncome(),spent:c.walletSpent(),count:c.walletCount(),rows});
   if(localStorage.getItem(key)!==last)failure='其他页面已更改存档，本页新增收益暂未保存。';
   else {localStorage.setItem(key,raw);last=raw}
  }catch{failure='本地存储不可用，本次收益仅在当前页面有效。'}
  refresh();
  chip.animate?.([{filter:'brightness(2)'},{filter:'brightness(1)'}],{duration:650});
 }
 function use(id){
  const before=gear(),spent=c.walletSpent();
  if(!c.shopUse(id))return false;
  deposit();
  if(failure){
   c.walletRestore(c.walletIncome(),spent,c.walletCount(),stageRows());
   c.shopRestore(...before);refresh();return false;
  }
  apply();return true;
 }
 function stageRows(){
  for(let i=0;i<c.walletSize();i++)c.walletStage(i,c.walletField(i,0),c.walletField(i,1),c.walletField(i,2));
  return c.walletSize();
 }
 function open(){
  const list=[];
  for(let i=0;i<c.walletSize();i++){
   const stop=c.walletField(i,0),fee=c.walletField(i,1),time=c.walletField(i,2);
   list.push('<li><span>'+places[stop][0]+'</span><time>'+date.format(time*60000)+'</time><b>+'+money(fee)+'</b></li>');
  }
  dialog('校园钱包','<section id="ledger"><div class="account"><div>可用余额 · 游戏币<strong>'+money(c.walletBalance())+'</strong></div>'+
   '<dl><dt>初始资金</dt><dd>'+money(c.walletStart())+'</dd><dt>外卖收入</dt><dd>'+money(c.walletIncome())+'</dd><dt>已送达</dt><dd>'+c.walletCount()+' 单</dd></dl></div>'+
   '<button id="visitShop">进入商城 <span>已消费 '+money(c.walletSpent())+'　›</span></button>'+
   '<p class="'+(failure?'warn':'')+'">'+(failure||'余额和记录保存在本机浏览器')+'</p>'+
   '<h3>配送收入 <small>最近 '+c.walletCapacity()+' 笔</small></h3>'+
   (list.length?'<ol>'+list.join('')+'</ol>':'<div class="empty"><b>还没有配送收入</b><br>'+(mobile?'点「用车」，再点「送外卖」':'按 F 上车，再按 J 接单')+'<br>每送达一站，配送费就会自动入账。</div>')+
   '</section>','wallet');
  document.getElementById('visitShop').onclick=openStore;
 }
 read();refresh();apply();chip.onclick=open;
 window.addEventListener('storage',e=>{
  if(e.key!==key||failure)return;
  read();refresh();apply();
  if(document.querySelector('dialog[open] #ledger'))open();
 });
 return {open,deposit,use,get failure(){return failure}};
}
