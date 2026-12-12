/* Simple Fitness Tracker
   Plain JavaScript, no build step. Data lives in localStorage under one key. */

/* ---------- Storage ---------- */
var K='fit-v1',D={w:[],d:{}};
var AUTH={user:null,avail:false,timer:0,dirty:false,msg:'',confirmDel:false,busy:false};
try{var r=localStorage.getItem(K);if(r)D=JSON.parse(r)}catch(e){}
/* save(true) stores without marking the data as changed (used when adopting cloud data) */
function save(keep){if(!keep)D.t=Date.now();try{localStorage.setItem(K,JSON.stringify(D))}catch(e){}if(!keep&&AUTH.user)queuePush()}

/* ---------- Helpers ---------- */
var $=function(i){return document.getElementById(i)};
function iso(d){var o=d.getTimezoneOffset();return new Date(d-o*60000).toISOString().slice(0,10)}
var today=iso(new Date());$('wd').value=$('dd').value=today;
function age(b){var t=new Date(),d=new Date(b+'T00:00:00'),a=t.getFullYear()-d.getFullYear(),m=t.getMonth()-d.getMonth();if(m<0||(m==0&&t.getDate()<d.getDate()))a--;return a}
function curKg(){var ks=Object.keys(D.d).filter(function(k){return D.d[k].kg}).sort();return ks.length?D.d[ks[ks.length-1]].kg:D.p.kg}

/* ---------- Profile banner (name, age, BMI) ---------- */
function showHead(){
 if(!D.p){document.body.classList.add('nop');return}
 document.body.classList.remove('nop');
 var kg=curKg(),m=D.p.cm/100,b=kg/(m*m),a=age(D.p.bday),c=b<18.5?'Underweight':b<25?'Normal weight':b<30?'Overweight':'Obese';
 $('hn').textContent=D.p.name;$('ha').textContent=a+' years old';$('hh').textContent=D.p.cm+' cm · '+kg+' kg';
 $('hb').textContent=b.toFixed(1);$('hc').textContent=c+(a<18?' (adult scale)':'');
}

/* ---------- Meal plan data: [description, approximate kcal at a regular portion] ---------- */
var nDay=(new Date().getDay()+6)%7;
var FIL={b:[['Sinangag (garlic brown rice, 3/4 cup) with 1 egg, tomato and cucumber',380],['2 small pandesal with scrambled egg, tomato and a saba banana',400],['Arroz caldo with lean chicken, ginger, greens and a squeeze of calamansi',380],['Champorado with low-fat milk (light on sugar) and a boiled egg',400],['Tortang talong (eggplant omelet) with 1/2 cup brown rice and tomatoes',380],['Tofu and egg (tokwa at itlog) with a small cup of rice and sliced tomatoes',420],['Daing na bangus (grilled milkfish) with tomato-onion salad and 1/2 cup rice',430]],
 l:[['Chicken tinola with sayote and malunggay, plus 3/4 cup brown rice',520],['Ginisang monggo (mung bean stew) with spinach, grilled fish and a small cup of rice',520],['Pinakbet (mixed vegetables) with grilled lean pork and brown rice',540],['Inihaw na tilapia with ensaladang talong and 3/4 cup rice',500],['Chicken adobo (skinless, light oil) with steamed vegetables and 3/4 cup brown rice',560],['Sinigang na baboy (lean pork) with kangkong and a small cup of rice',520],['Tofu sisig (lighter version) with brown rice and cucumber-tomato salad',520]],
 d:[['Sinigang na bangus or hipon with lots of vegetables and 1/2 cup rice',470],['Nilagang baka (lean beef soup with cabbage, corn and potato)',500],['Grilled chicken breast (inasal style) with a side salad and 3/4 cup rice',540],['Paksiw na isda with steamed okra and eggplant, plus 1/2 cup rice',460],['Ginisang ampalaya with egg, grilled tofu and a small cup of rice',480],['Dinengdeng (vegetable soup) with grilled fish and 1/2 cup rice',480],['Lean chicken pochero with saba banana and cabbage, small cup of rice',520]],
 s:[['1 boiled saba banana',120],['1 cup ripe mango with a few cashews',170],['Small boiled kamote (sweet potato)',130],['Papaya or pineapple with a small handful of peanuts',160],['Small cup of taho (go light on the syrup)',140],['Small boiled corn on the cob',130],['Small handful of boiled peanuts',150]],
 r:[['Water + calamansi juice, no sugar',10],['Water + black coffee, no sugar',5],['Water + 1 cup buko (young coconut) water',45],['Water + unsweetened tanglad (lemongrass) tea',0],['Water + 1 glass low-fat milk',100],['Water + salabat (ginger tea), no or very little sugar',10],['Water infused with pandan leaves',0]]};
var NB=[['Oatmeal with banana, peanut butter and a boiled egg',420],['Scrambled eggs with spinach on whole-grain toast, plus papaya',400],['Greek yogurt parfait with berries, oats and a few nuts',380],['Garlic brown rice with egg, tomato and cucumber',430],['Avocado and egg on whole-grain toast, plus an orange',410],['Overnight oats with chia, mango and unsweetened soy milk',390],['Veggie omelet (mushroom, pepper) with 1 slice whole-grain toast and fruit',400]];
var NL=[['Grilled chicken with brown rice and steamed mixed vegetables',550],['Tuna and chickpea salad bowl with olive oil and whole-grain bread',520],['Tofu and vegetable stir-fry with brown rice',520],['Chicken tinola (ginger chicken soup) with greens and a small cup of rice',500],['Grilled fish with quinoa or rice and a side salad',540],['Lentil and vegetable soup with a whole-grain roll and side salad',480],['Chicken and veggie whole-wheat wrap with a piece of fruit',520]];
var ND=[['Baked salmon with sweet potato and broccoli',560],['Sinigang na isda (sour fish soup with vegetables) with half a cup of rice',480],['Lean beef and broccoli stir-fry with brown rice',560],['Bean and vegetable chili with a side salad',500],['Grilled shrimp and vegetable skewers with brown rice',520],['Tofu and vegetable curry with a small portion of rice',520],['Roast chicken breast with roasted potatoes and green beans',540]];
var NS=[['Apple slices with 1 tbsp peanut butter',190],['Small handful of nuts and a banana',220],['Plain yogurt with berries',150],['Hummus with carrot and cucumber sticks',160],['Hard-boiled egg and a piece of fruit',170],['Edamame with a pinch of sea salt',130],['Whole-grain crackers with cottage cheese',180]];
var NR=[['Water + unsweetened green tea',5],['Water with lemon + black coffee, no sugar',5],['Water + 1 glass low-fat or unsweetened soy milk',100],['Water + ginger or herbal tea, no sugar',0],['Water + 1 cup coconut water',45],['Water + unsweetened hibiscus tea',0],['Water infused with cucumber and mint',0]];

/* ---------- Nutrition: calorie target, nutrient targets, weekly meal plan ---------- */
function nutri(){
 var box=$('nb');if(!D.p)return;
 var a=age(D.p.bday);
 if(!D.p.sex){box.innerHTML='<p class=note>Choose your sex so I can work out your calories. It only affects the formula.</p><div class=btns><button data-a=sx data-v=M>Male</button><button class=g data-a=sx data-v=F>Female</button></div>';return}
 var kg=curKg(),cm=D.p.cm,male=D.p.sex=='M',i,d,tm=0,s=[];
 for(i=0;i<7;i++){d=new Date();d.setDate(d.getDate()-i);s.push(iso(d))}
 D.w.forEach(function(x){if(s.indexOf(x.date)>-1)tm+=x.min});
 var bmr=10*kg+6.25*cm-5*a+(male?5:-161),f=tm>=300?1.725:tm>=150?1.55:tm>=60?1.375:1.2,tdee=bmr*f,b=kg/Math.pow(cm/100,2);
 var cui=D.p.cui||'fil',g=D.p.goal||'auto',eff=g=='auto'?(b>=25?'lose':b<18.5?'gain':'keep'):g;
 if(a<18)eff='keep';
 var t=tdee,label='Maintain your weight';
 if(eff=='lose'){t=Math.max(tdee-Math.min(500,tdee*0.2),Math.min(tdee,male?1500:1200));label='Gentle weight loss'}
 else if(eff=='gain'){t=tdee+300;label='Healthy weight gain'}
 t=Math.round(t/10)*10;
 var p=Math.min((eff=='lose'?1.6:1.2)*kg,t*0.3/4),fg=t*0.27/9,c=(t-p*4-fg*9)/4,fi=14*t/1000,sug=t*0.1/4,wl=Math.max(2,Math.min(3.5,kg*0.033));
 var h='<div class=big>'+t+' <small>kcal per day</small></div><div class=sub>'+label+' · you burn about '+Math.round(tdee)+' kcal a day (resting '+Math.round(bmr)+' × activity '+f+')</div>';
 h+='<label class=lb>Goal</label><select id=ng>'+[['auto','Auto (based on your BMI)'],['lose','Lose weight gently'],['keep','Maintain weight'],['gain','Gain weight']].map(function(o){return '<option value='+o[0]+(o[0]==g?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select><label class=lb>Food style</label><select id=nc><option value=fil'+(cui=='fil'?' selected':'')+'>Filipino meals</option><option value=int'+(cui=='int'?' selected':'')+'>International mix</option></select>';
 var C=[[Math.round(p)+' g','Protein'],[Math.round(c)+' g','Carbs'],[Math.round(fg)+' g','Fat'],[Math.round(fi)+' g','Fiber (at least)'],[wl.toFixed(1)+' L','Fluids a day'],[Math.round(sug)+' g','Added sugar (max)'],['2,000 mg','Sodium (max)']];
 h+='<div class=chips>'+C.map(function(x){return '<div class=chip><b>'+x[0]+'</b><span>'+x[1]+'</span></div>'}).join('')+'</div>';
 if(a<18)h+='<p class=sub>Calorie needs for under 18s vary a lot with growth. Treat this as a rough guide and ask a doctor or dietitian.</p>';
 h+='<div class=tabs>'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(function(n,j){return '<button'+(j==nDay?'':' class=g')+' data-a=day data-i='+j+'>'+n+'</button>'}).join('')+'</div>';
 var M=cui=='int'?{b:NB,l:NL,d:ND,s:NS,r:NR}:FIL,dr=M.r[nDay],bud=t-dr[1],tot=dr[1];
 function row(ic,lab,it,share){var fc=Math.max(0.6,Math.min(1.8,bud*share/it[1])),kc=Math.round(it[1]*fc/5)*5;tot+=kc;return '<div class=meal><div class=ic>'+ic+'</div><div class=tx><b>'+lab+'</b>'+it[0]+'<small>'+(fc<0.85?'Smaller portion':fc>1.15?'Bigger portion':'Regular portion')+' (about ×'+fc.toFixed(1)+')</small></div><div class=kc>'+kc+' kcal</div></div>'}
 h+=row('🍳','Breakfast',M.b[nDay],0.26)+row('🥗','Lunch',M.l[nDay],0.32)+row('🍲','Dinner',M.d[nDay],0.32)+row('🍎','Snack',M.s[nDay],0.10);
 h+='<div class=meal><div class=ic>🥤</div><div class=tx><b>Drinks</b>'+dr[0]+'<small>Aim for about '+wl.toFixed(1)+' L of fluids today, mostly water</small></div><div class=kc>'+(dr[1]?dr[1]+' kcal':'~0 kcal')+'</div></div>';
 h+='<p class=tot>Day total: about '+tot+' kcal</p>';
 h+='<ul class=tips><li>Fill half your plate with vegetables and fruit (about 400 g a day).</li><li>Choose whole grains, beans, fish, eggs and lean meat. Limit sugary drinks, processed meats and salty sauces.</li><li>Get calcium (yogurt, milk, tofu, greens) and iron (beans, lean meat, greens with citrus).</li><li>Amounts are estimates. Adjust for allergies (nuts, shellfish, dairy, eggs), medical conditions and your own preferences. This is not medical advice, so check with a doctor or dietitian if unsure.</li></ul>';
 box.innerHTML=h;
}
$('nb').onclick=function(e){var bt=e.target.closest('button');if(!bt)return;var A=bt.dataset.a;if(A=='sx'){D.p.sex=bt.dataset.v;save();nutri()}else if(A=='day'){nDay=+bt.dataset.i;nutri()}};
$('nb').onchange=function(e){if(e.target.id=='ng'){D.p.goal=e.target.value;save();nutri()}else if(e.target.id=='nc'){D.p.cui=e.target.value;save();nutri()}};

/* ---------- Workout suggestion ---------- */
var sOff=0,cur=null;
function sugg(){
 var box=$('sugb');if(!D.p)return;
 var a=age(D.p.bday),b=curKg()/Math.pow(D.p.cm/100,2),t=iso(new Date()),yd=new Date();yd.setDate(yd.getDate()-1);yd=iso(yd);
 var w7=[],i,d;for(i=0;i<7;i++){d=new Date();d.setDate(d.getDate()-i);w7.push(iso(d))}
 var tm=0,last={},done=false,hard=false;
 D.w.forEach(function(x){if(w7.indexOf(x.date)<0)return;tm+=x.min;if(!last[x.type]||x.date>last[x.type])last[x.type]=x.date;if(x.date==t)done=true;if(x.date==yd&&x.eff=='Hard')hard=true});
 var lv=tm<60?0:tm<150?1:2,low=a>=60||b>=30,L=[];
 function P(type,title,min,tips){L.push({type:type,title:title,min:min[lv],tips:tips})}
 P('Strength','Full-body strength circuit',[20,30,40],low?'Chair squats, wall push-ups, glute bridges, dead bugs and standing rows with a water bottle. 2 to 3 rounds of 8-12 reps, rest 45 seconds between moves.':'Squats, push-ups (on knees if needed), lunges, glute bridges and a 30 second plank. '+(lv?3:2)+' rounds of 10-15 reps, rest 45 seconds between moves.');
 P('Walk','Brisk walk',[20,30,45],'Keep a pace where you can talk but not sing. Swing your arms and add a hill or stairs if you can.');
 if(!low)P('Run','Run and walk intervals',[20,25,35],'Walk 5 minutes to warm up, then repeat '+['1 min jog / 2 min walk','2 min jog / 1 min walk','4 min jog / 1 min walk'][lv]+', and finish with a 5 minute easy walk.');
 P('Cycling','Steady bike ride',[20,30,45],'Easy, steady effort. Add a few 1 minute harder pushes only if you feel good. Indoor or outdoor both work.');
 P('Swim','Easy swim',[15,25,35],'Swim a few laps, rest, repeat. Any stroke is fine. A great low-impact option for your joints.');
 P('Yoga','Stretch and mobility flow',[15,20,25],'Cat-cow, hip openers, hamstring and chest stretches, then a calm resting pose. Move slowly and breathe steadily.');
 var h;
 if(done){cur=null;h='<h3>You already trained today 🎉</h3><p>An easy stroll or light stretching is plenty. Rest days are when your body improves.</p>'}
 else{
  var note='';
  if(hard){L=L.filter(function(x){return x.type=='Yoga'||x.type=='Walk'});note='Yesterday was hard, so go gentle today.'}
  else L.sort(function(p,q){var lp=last[p.type]||'',lq=last[q.type]||'';return lp<lq?-1:lp>lq?1:0});
  cur=L[sOff%L.length];
  h='<div class=meta>'+cur.type+' · '+cur.min+' min</div><h3>'+cur.title+'</h3><p>'+cur.tips+'</p>'+(note?'<p><b>'+note+'</b></p>':'')+'<div class=btns><button data-a=log>Log this workout</button><button class=g data-a=next>Another idea</button></div>';
 }
 if(a>=18)h+='<p class=meta2>This week: '+tm+' of 150 min (common adult guideline)</p>';
 h+='<p class=meta2>General ideas, not medical advice. Check with a doctor first if you have health concerns.</p>';
 box.innerHTML=h;
}
$('sugb').onclick=function(e){var bt=e.target.closest('button');if(!bt)return;if(bt.dataset.a=='next'){sOff++;sugg()}else if(cur){$('wt').value=cur.type;$('wm').value=cur.min;$('wd').value=today;$('wm').scrollIntoView({block:'center',behavior:'smooth'});$('wm').focus()}};

/* ---------- Render: banner, suggestions, nutrition, stats, chart, history ---------- */
function render(){showHead();sugg();nutri();
 var mins={};D.w.forEach(function(x){mins[x.date]=(mins[x.date]||0)+x.min});
 var c='',i,d,k,mx=1,days=[];
 for(i=6;i>=0;i--){d=new Date();d.setDate(d.getDate()-i);k=iso(d);days.push([k,d]);mx=Math.max(mx,mins[k]||0)}
 days.forEach(function(p){var m=mins[p[0]]||0;c+='<div><i style="--p:'+(m/mx).toFixed(3)+'"></i>'+m+'<br>'+'SMTWTFS'[p[1].getDay()]+'</div>'});
 $('chart').innerHTML=c;
 var wk=days.map(function(p){return p[0]}),tm=0,tw=0;
 D.w.forEach(function(x){if(wk.indexOf(x.date)>-1){tm+=x.min;tw++}});
 $('s2').textContent=tm;$('s3').textContent=tw;
 var s=0,t=new Date();if(!mins[iso(t)])t.setDate(t.getDate()-1);
 while(mins[iso(t)]){s++;t.setDate(t.getDate()-1)}$('s1').textContent=s;
 var all=[];D.w.forEach(function(x,j){all.push({date:x.date,t:'w',j:j,h:'🏋️ '+x.type+' · '+x.min+' min · '+x.eff})});
 Object.keys(D.d).forEach(function(k){var v=D.d[k],a=[];if(v.steps)a.push(v.steps+' steps');if(v.water)a.push(v.water+' glasses');if(v.sleep)a.push(v.sleep+'h sleep');if(v.kg)a.push(v.kg+' kg');all.push({date:k,t:'d',k:k,h:'📋 '+a.join(' · ')})});
 all.sort(function(a,b){return a.date<b.date?1:-1});
 $('hist').innerHTML=all.slice(0,30).map(function(x){return '<div class="item"><span><small style="color:var(--mut)">'+esc(x.date)+'</small><br>'+x.h.replace(/</g,'&lt;')+'</span><button class="x" data-t="'+x.t+'" data-i="'+(x.t=='w'?x.j:x.k)+'">✕</button></div>'}).join('')||'<p style="color:var(--mut);margin:0">Nothing logged yet.</p>';
}

/* ---------- Event handlers ---------- */
$('addw').onclick=function(){var m=+$('wm').value;if(!m||m<1)return;D.w.push({date:$('wd').value||today,type:$('wt').value,min:m,eff:$('we').value});$('wm').value='';save();render()};
$('addd').onclick=function(){var k=$('dd').value||today,o={steps:+$('ds').value||0,water:+$('dw').value||0,sleep:+$('dsl').value||0,kg:+$('dkg').value||0};D.d[k]=o;['ds','dw','dsl','dkg'].forEach(function(i){$(i).value=''});save();render()};
$('hist').onclick=function(e){var b=e.target.closest('button');if(!b)return;if(b.dataset.t=='w')D.w.splice(+b.dataset.i,1);else delete D.d[b.dataset.i];save();render()};
$('exp').onclick=function(){$('bk').value=JSON.stringify(D);$('bk').select();try{navigator.clipboard.writeText($('bk').value);$('note').textContent='Backup shown and copied. Keep it somewhere safe.'}catch(e){$('note').textContent='Backup shown. Select and copy it.'}};
$('imp').onclick=function(){try{var x=JSON.parse($('bk').value);if(x&&x.w&&x.d){D=x;save();render();$('note').textContent='Restored.'}else throw 0}catch(e){$('note').textContent='That backup could not be read.'}};
$('psave').onclick=function(){var n=$('pn').value.trim(),b=$('pb').value,h=+$('ph').value,w=+$('pw').value,e=$('perr');
 if(!n||!b||!h||!w||!$('ps').value){e.textContent='Please fill in every field.';return}
 if(new Date(b)>new Date()||age(b)>120){e.textContent='Check your birthday.';return}
 if(h<50||h>260){e.textContent='Height should be in cm, e.g. 170.';return}
 if(w<10||w>400){e.textContent='Weight should be in kg, e.g. 65.';return}
 e.textContent='';D.p={name:n,bday:b,cm:h,kg:w,sex:$('ps').value,goal:(D.p&&D.p.goal)||'auto'};save();render()};
$('edit').onclick=function(){$('pn').value=D.p.name;$('pb').value=D.p.bday;$('ph').value=D.p.cm;$('pw').value=curKg();$('ps').value=D.p.sex||'';$('pcancel').style.display='';document.body.classList.add('nop')};
$('pcancel').onclick=function(){render()};
$('pb').max=today;

/* ---------- Account and cloud sync ----------
   Optional. Works only where the /api functions and a database are set up; otherwise the card stays hidden
   and the tracker keeps saving to this browser only. Whole-document sync, newest save wins. */
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function api(m,p,b){
 var o={method:m,credentials:'same-origin',keepalive:m=='PUT'};
 if(m!='GET'){o.headers={'Content-Type':'application/json'};o.body=JSON.stringify(b||{})}
 return fetch(p,o).then(function(r){return r.json().catch(function(){return{}}).then(function(j){j._s=r.status;return j})});
}
function sstat(t){var h=$('hsync');if(!AUTH.avail||!AUTH.user){h.hidden=true;return}h.hidden=false;h.textContent=t}
function setMsg(t){AUTH.msg=t;var e=$('astat');if(e)e.textContent=t}
function aerr(t){var e=$('aerr');if(e)e.textContent=t||''}
function clock(){return new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}
function acctRender(){
 var box=$('ab');
 if(!AUTH.avail){$('acct').hidden=true;return}
 $('acct').hidden=false;
 if(AUTH.user){
  box.innerHTML='<p class=who>'+esc(AUTH.user)+'</p><p class=sub id=astat>'+esc(AUTH.msg)+'</p><div class=btns><button data-a=sync>Sync now</button><button class=g data-a=out>Log out</button><button class=g data-a=del>Delete account</button></div>'+
  (AUTH.confirmDel?'<div class=f style="margin-top:14px"><div><label for=adp>Enter your password to delete your account and cloud data. Data on this device stays.</label><input id=adp type=password autocomplete=current-password></div></div><div class=btns><button data-a=delyes>Delete forever</button><button class=g data-a=delno>Cancel</button></div>':'')+'<p class=err id=aerr></p>';
 }else{
  box.innerHTML='<p class=sub>Optional. The tracker works without an account. Sign in to keep your data across devices.</p><div class=f><div><label for=ae>Email</label><input id=ae type=email autocomplete=email inputmode=email></div><div><label for=ap>Password (8 or more characters)</label><input id=ap type=password autocomplete=current-password></div></div><div class=btns><button data-a=in>Log in</button><button class=g data-a=up>Create account</button></div><p class=err id=aerr></p>';
 }
}
function merge(l,s){
 function K2(x){return [x.date,x.type,x.min,x.eff].join('|')}
 var A={},B={},ks=[],w=[],d={};
 (l.w||[]).forEach(function(x){var k=K2(x);(A[k]=A[k]||[]).push(x)});
 (s.w||[]).forEach(function(x){var k=K2(x);(B[k]=B[k]||[]).push(x)});
 Object.keys(A).concat(Object.keys(B)).forEach(function(k){if(ks.indexOf(k)<0){ks.push(k);var a=A[k]||[],b=B[k]||[];w=w.concat(a.length>=b.length?a:b)}});
 Object.keys(l.d||{}).forEach(function(k){d[k]=l.d[k]});
 Object.keys(s.d||{}).forEach(function(k){d[k]=s.d[k]});
 return {w:w,d:d,p:s.p||l.p,t:Date.now()};
}
function lost(){AUTH.user=null;AUTH.confirmDel=false;acctRender();sstat('')}
function queuePush(){AUTH.dirty=true;clearTimeout(AUTH.timer);AUTH.timer=setTimeout(push,1200);sstat('☁️ Saving…')}
function push(){
 if(!AUTH.user)return Promise.resolve();
 clearTimeout(AUTH.timer);sstat('☁️ Syncing…');
 return api('PUT','/api/data',{data:D}).then(function(j){
  if(j._s==401){lost();return}
  if(j.ok){AUTH.dirty=false;sstat('☁️ Synced');setMsg('Last synced at '+clock())}
  else{AUTH.dirty=true;sstat('☁️ Not synced, will retry');setMsg(j.error||'Could not sync yet.')}
 }).catch(function(){AUTH.dirty=true;sstat('☁️ Offline, will sync later');setMsg('Offline. Changes are saved on this device and will sync later.')});
}
function pull(first){
 if(!AUTH.user)return Promise.resolve();
 sstat('☁️ Syncing…');
 return api('GET','/api/data').then(function(j){
  if(j._s==401){lost();return}
  if(j._s!=200){sstat('☁️ Not synced');setMsg(j.error||'Could not sync yet.');return}
  var s=j.data;
  if(!s){if(D.p||D.w.length||Object.keys(D.d).length)return push();sstat('☁️ Synced');setMsg('Nothing to sync yet.');return}
  if(first){D=merge(D,s);save(true);render();return push()}
  var st=s.t||0,lt=D.t||0;
  if(st>lt){D=s;save(true);render();AUTH.dirty=false;sstat('☁️ Synced');setMsg('Last synced at '+clock())}
  else if(lt>st)return push();
  else{AUTH.dirty=false;sstat('☁️ Synced');setMsg('Last synced at '+clock())}
 }).catch(function(){sstat('☁️ Offline, will sync later');setMsg('Offline. Changes are saved on this device and will sync later.')});
}
function authGo(kind){
 if(AUTH.busy)return;
 var email=$('ae').value.trim(),pw=$('ap').value;
 if(!email||!pw){aerr('Enter your email and password.');return}
 AUTH.busy=true;aerr('Please wait…');
 api('POST',kind=='up'?'/api/signup':'/api/login',{email:email,password:pw}).then(function(j){
  AUTH.busy=false;
  if(j.user){AUTH.user=j.user;AUTH.msg='Syncing…';acctRender();pull(true)}
  else aerr(j.error||'Could not sign in. Please try again.');
 }).catch(function(){AUTH.busy=false;aerr('Could not reach the server. Check your connection.')});
}
$('ab').onclick=function(e){
 var bt=e.target.closest('button');if(!bt)return;var A=bt.dataset.a;
 if(A=='in'||A=='up')authGo(A);
 else if(A=='sync')pull(false);
 else if(A=='out')api('POST','/api/logout').then(function(){lost()}).catch(function(){aerr('Could not log out. Check your connection.')});
 else if(A=='del'){AUTH.confirmDel=true;acctRender()}
 else if(A=='delno'){AUTH.confirmDel=false;acctRender()}
 else if(A=='delyes'){
  api('POST','/api/delete-account',{password:$('adp').value}).then(function(j){
   if(j.ok){lost();aerr('Account deleted.')}else aerr(j.error||'Could not delete the account.');
  }).catch(function(){aerr('Could not reach the server. Check your connection.')});
 }
};
$('ab').onkeydown=function(e){if(e.key=='Enter'&&e.target.id=='ap')authGo('in')};
window.addEventListener('online',function(){if(AUTH.user&&AUTH.dirty)push()});
document.addEventListener('visibilitychange',function(){if(document.visibilityState=='hidden'&&AUTH.user&&AUTH.dirty)push()});
api('GET','/api/me').then(function(j){
 if(j._s!=200){return}
 AUTH.avail=true;
 if(j.user){AUTH.user=j.user;AUTH.msg='Syncing…';acctRender();pull(false)}else acctRender();
}).catch(function(){});

render();
