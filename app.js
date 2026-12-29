"use strict";
(function(){
  // ---------- Supabase ----------
  const SB_URL = "https://jjjqgdgxhgenbkyzapow.supabase.co";
  const SB_KEY = "sb_publishable_ZiP48LgXwu-qWhPKuLFOfg_K8Bt6t78";
  const sb = window.supabase.createClient(SB_URL, SB_KEY);

  const LS_THEME = "tabunganku_theme";
  const cacheKey = uid => "tabunganku_cache_" + uid;

  // ---------- state ----------
  let state = { pots: [] };
  let user = null;
  let saveTimer = null;

  const $=s=>document.querySelector(s);
  const $$=s=>document.querySelectorAll(s);

  // ---------- helpers ----------
  const fmt=n=>"Rp"+Math.round(n||0).toLocaleString("id-ID");
  const digits=s=>parseInt(String(s).replace(/[^\d]/g,""),10)||0;
  const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const monogram=n=>(String(n||"?").trim()[0]||"?").toUpperCase();
  const genId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  function liveFormat(el){el.addEventListener("input",()=>{const v=digits(el.value);el.value=v?v.toLocaleString("id-ID"):"";});}
  const potBalance=p=>p.tx.reduce((a,t)=>a+(t.type==="in"?t.amount:-t.amount),0);
  const PALETTE=["#db2777","#f59e0b","#14b8a6","#8b5cf6","#06b6d4","#10b981","#f43f5e","#2563eb"];
  function greeting(){
    const h=new Date().getHours();
    let g="Selamat malam";
    if(h>=4&&h<11)g="Selamat pagi";else if(h<15)g="Selamat siang";else if(h<19)g="Selamat sore";
    const nm=(state.profileName||"").trim();
    return g+(nm?", "+nm:"");
  }

  // ---------- notifikasi (pop-up browser) ----------
  const LS_NOTIF="tabunganku_notif";
  let notifOn=(function(){try{return localStorage.getItem(LS_NOTIF)==="1";}catch(e){return false;}})();
  const notifSupported=()=>("Notification" in window);
  function pushNotif(title,body){
    if(!notifOn||!notifSupported()||Notification.permission!=="granted")return;
    var opts={body:body,tag:"tabunganku",icon:"icon-192.png",badge:"icon-192.png"};
    // HP (Android/iOS) butuh service worker; laptop boleh pakai Notification biasa
    if("serviceWorker" in navigator && navigator.serviceWorker.controller!==undefined){
      navigator.serviceWorker.ready.then(function(reg){reg.showNotification(title,opts);})
        .catch(function(){try{new Notification(title,opts);}catch(e){}});
    }else{
      try{new Notification(title,opts);}catch(e){}
    }
  }
  async function enableNotif(){
    if(!notifSupported()){toast("Browser ini tidak mendukung notifikasi");return false;}
    let perm=Notification.permission;
    if(perm==="default"){try{perm=await Notification.requestPermission();}catch(e){}}
    if(perm==="granted"){notifOn=true;try{localStorage.setItem(LS_NOTIF,"1");}catch(e){}return true;}
    if(perm==="denied"){toast("Notifikasi diblokir — aktifkan lewat pengaturan browser");return false;}
    return false;
  }
  function disableNotif(){notifOn=false;try{localStorage.setItem(LS_NOTIF,"0");}catch(e){}}
  // Daftarkan service worker (wajib supaya notifikasi muncul di HP)
  if("serviceWorker" in navigator){try{navigator.serviceWorker.register("sw.js");}catch(e){}}

  // ---------- email (EmailJS) — isi 3 kode di bawah setelah daftar di emailjs.com ----------
  const EMAIL={publicKey:"gE3X44CgiaArpuWm4",serviceId:"service_1dbm1f7",templateId:"template_nhlt53h"};
  const emailConfigured=()=>!!(EMAIL.publicKey&&EMAIL.serviceId&&EMAIL.templateId);
  let emailjsReady=null;
  function loadEmailjs(){
    if(emailjsReady)return emailjsReady;
    emailjsReady=new Promise((res,rej)=>{
      if(window.emailjs){res();return;}
      const s=document.createElement("script");
      s.src="https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js";
      s.onload=()=>{try{window.emailjs.init({publicKey:EMAIL.publicKey});}catch(e){}res();};
      s.onerror=rej;document.head.appendChild(s);
    });
    return emailjsReady;
  }
  async function sendMail(kind,v){
    if(!emailConfigured()||!user||!user.email)return;
    const subject=kind==="in"?("Kamu menabung "+v.amount)
      :kind==="out"?("Penarikan "+v.amount)
      :"🎉 Target tabungan tercapai!";
    const message=kind==="in"?("Kamu menabung "+v.amount+" ke \""+v.pot+"\". Saldo sekarang "+v.balance+".")
      :kind==="out"?("Kamu menarik "+v.amount+" dari \""+v.pot+"\". Saldo sekarang "+v.balance+".")
      :("Selamat! Tabungan \""+v.pot+"\" sudah mencapai target "+v.target+". Saldo "+v.balance+".");
    try{
      await loadEmailjs();
      await window.emailjs.send(EMAIL.serviceId,EMAIL.templateId,{
        to_email:user.email,subject,message,
        pot:v.pot,amount:v.amount,balance:v.balance||"",target:v.target||""
      });
    }catch(e){console.warn("email gagal",e);}
  }

  // satu transaksi → kabari lewat notifikasi + email
  function onTx(p,type,amt,after,reached){
    if(reached){
      pushNotif("🎉 Target tercapai!","Tabungan \""+p.name+"\" sudah penuh ("+fmt(after)+"). Selamat!");
      sendMail("goal",{pot:p.name,amount:fmt(amt),balance:fmt(after),target:fmt(p.target)});
    }else if(type==="in"){
      pushNotif("Berhasil menabung","+"+fmt(amt)+" ke \""+p.name+"\" · saldo "+fmt(after));
      sendMail("in",{pot:p.name,amount:fmt(amt),balance:fmt(after)});
    }else{
      pushNotif("Penarikan dicatat","−"+fmt(amt)+" dari \""+p.name+"\" · saldo "+fmt(after));
      sendMail("out",{pot:p.name,amount:fmt(amt),balance:fmt(after)});
    }
  }

  // ---------- data (cloud) ----------
  function cacheRead(){
    if(!user)return null;
    try{const r=localStorage.getItem(cacheKey(user.id));if(r)return JSON.parse(r);}catch(e){}
    return null;
  }
  function cacheWrite(){
    if(!user)return;
    try{localStorage.setItem(cacheKey(user.id),JSON.stringify(state));}catch(e){}
  }
  async function loadData(){
    const c=cacheRead();
    if(c&&c.pots){state=c;ensureTs();render();}
    try{
      const {data,error}=await sb.from("savings").select("data").eq("user_id",user.id).maybeSingle();
      if(error){console.warn(error);toast("Gagal memuat data (cek koneksi/tabel)");return;}
      if(data&&data.data){state={pots:(data.data.pots||[]),profileName:data.data.profileName||""};}
      else{state={pots:[],profileName:""};}
      ensureTs();cacheWrite();render();
    }catch(e){console.warn(e);toast("Gagal memuat data");}
  }
  function scheduleSave(){
    cacheWrite();
    clearTimeout(saveTimer);
    saveTimer=setTimeout(saveNow,700);
  }
  async function saveNow(){
    if(!user)return;
    try{
      const {error}=await sb.from("savings").upsert({
        user_id:user.id,
        data:{pots:state.pots,profileName:state.profileName||""},
        updated_at:new Date().toISOString()
      });
      if(error){console.warn(error);toast("Gagal menyimpan ke cloud");}
    }catch(e){console.warn(e);toast("Gagal menyimpan");}
  }
  // called by every mutation
  function save(){scheduleSave();}

  // ---------- auth UI ----------
  let authMode="login";
  function showAuth(){$("#app").hidden=true;$("#auth").hidden=false;}
  function showApp(){$("#auth").hidden=true;$("#app").hidden=false;}
  function setAuthMode(m){
    authMode=m;
    $$("#authSeg button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.mode===m));
    $("#authSub").textContent=m==="login"?"Masuk untuk melihat tabunganmu":"Buat akun baru untuk mulai menabung";
    $("#authSubmit").textContent=m==="login"?"Masuk":"Daftar";
    $("#authPass").setAttribute("autocomplete",m==="login"?"current-password":"new-password");
    authMsg("");
  }
  function authMsg(text,ok){
    const el=$("#authMsg");
    if(!text){el.hidden=true;return;}
    el.hidden=false;el.textContent=text;el.classList.toggle("ok",!!ok);
  }
  $$("#authSeg button").forEach(b=>b.onclick=()=>setAuthMode(b.dataset.mode));
  $("#authForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const email=$("#authEmail").value.trim();
    const pass=$("#authPass").value;
    if(!email||!pass){authMsg("Isi email dan password dulu.");return;}
    if(pass.length<6){authMsg("Password minimal 6 karakter.");return;}
    const btn=$("#authSubmit");btn.disabled=true;const old=btn.textContent;btn.textContent="Mohon tunggu...";
    try{
      if(authMode==="signup"){
        const {data,error}=await sb.auth.signUp({email,password:pass});
        if(error){authMsg(terjemahError(error.message));}
        else if(!data.session){authMsg("Akun dibuat. Cek email untuk konfirmasi, lalu Masuk.",true);setAuthMode("login");}
        // if session exists, onAuthStateChange handles it
      }else{
        const {error}=await sb.auth.signInWithPassword({email,password:pass});
        if(error){authMsg(terjemahError(error.message));}
      }
    }catch(err){authMsg("Terjadi kesalahan. Coba lagi.");}
    btn.disabled=false;btn.textContent=old;
  });
  function terjemahError(m){
    m=(m||"").toLowerCase();
    if(m.includes("invalid login"))return "Email atau password salah.";
    if(m.includes("already registered")||m.includes("already been registered"))return "Email sudah terdaftar. Coba Masuk.";
    if(m.includes("confirm"))return "Email belum dikonfirmasi. Cek inbox kamu.";
    if(m.includes("password"))return "Password tidak sesuai (minimal 6 karakter).";
    return "Gagal: "+m;
  }

  // ---------- theme ----------
  let theme=(function(){try{return localStorage.getItem(LS_THEME)||"";}catch(e){return "";}})();
  function isDark(){
    if(theme==="dark")return true;
    if(theme==="light")return false;
    return matchMedia("(prefers-color-scheme: dark)").matches;
  }
  function applyTheme(){
    if(theme)document.documentElement.setAttribute("data-theme",theme);
    else document.documentElement.removeAttribute("data-theme");
    const i=$("#themeIcon");
    if(i)i.setAttribute("d",isDark()
      ? "M12 3v2M12 19v2M5 5l1.5 1.5M17.5 17.5 19 19M3 12h2M19 12h2M5 19l1.5-1.5M17.5 6.5 19 5M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"
      : "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z");
  }
  $("#themeBtn").onclick=()=>{theme=isDark()?"light":"dark";try{localStorage.setItem(LS_THEME,theme);}catch(e){}applyTheme();};

  // ---------- render ----------
  function render(){
    if(user)$("#emailShow").textContent=user.email||"";
    applyTheme();
    $("#heroGreet").textContent=greeting();
    let total=0,target=0;
    state.pots.forEach(p=>{total+=potBalance(p);target+=p.target||0;});
    $("#grandTotal").textContent=fmt(total);
    $("#potCount").textContent=state.pots.length;
    $("#grandTarget").textContent=fmt(target);
    $("#grandPct").textContent=(target>0?Math.min(100,Math.round(total/target*100)):0)+"%";
    $("#grandBar").style.width=(target>0?Math.min(100,total/target*100):0)+"%";
    $("#grandSub").textContent=state.pots.length?("Terkumpul dari "+state.pots.length+" celengan"):"Belum ada tabungan — tambah satu";

    renderChart();

    const grid=$("#potGrid");grid.innerHTML="";
    if(!state.pots.length){
      grid.innerHTML='<div class="empty"><div class="empty-badge"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></div><b>Belum ada tabungan</b><p>Buat celengan pertamamu — pisahkan tabungan sesuai tujuan biar makin semangat.</p><button class="btn btn-primary" id="emptyAdd">+ Buat tabungan</button></div>';
      const ea=$("#emptyAdd");if(ea)ea.onclick=()=>openPot(null);
      return;
    }
    state.pots.forEach(p=>{
      const bal=potBalance(p);
      const ppct=p.target>0?Math.min(100,bal/p.target*100):0;
      const done=p.target>0&&bal>=p.target;
      const color=p.color||PALETTE[0];
      const el=document.createElement("div");
      el.className="pot";
      el.style.setProperty("--pc",color);
      el.innerHTML=`
        <div class="pot-top">
          <div class="pot-chip">${esc(monogram(p.name))}</div>
          <div style="min-width:0">
            <div class="pot-name">${esc(p.name)}</div>
            <div class="pot-acc">${esc(p.account||"-")}</div>
          </div>
          ${p.target>0?`<span class="pot-pctchip">${Math.round(ppct)}%</span>`:""}
        </div>
        <div>
          <div class="pot-amt tnum">${fmt(bal)}</div>
          <div class="pot-target tnum">${p.target>0?("dari "+fmt(p.target)):"tanpa target"}</div>
        </div>
        <div class="pbar"><span style="width:${ppct}%"></span></div>
        ${done
          ?'<span class="pot-done-tag"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>Tercapai</span>'
          :deadlineInfo(p,bal,done)}
        ${done?"":`<div class="quick">
          <button data-quick="${p.id}" data-amt="50000">+50rb</button>
          <button data-quick="${p.id}" data-amt="100000">+100rb</button>
          <button data-quick="${p.id}" data-amt="200000">+200rb</button>
        </div>`}
        <div class="pot-actions">
          <button class="btn btn-primary btn-sm" data-tx="${p.id}">+ Catat</button>
          <button class="btn btn-ghost btn-sm" data-edit="${p.id}">Edit</button>
        </div>`;
      grid.appendChild(el);
    });
  }

  // instant deposit from quick chips
  function quickAdd(id,amt){
    const p=state.pots.find(x=>x.id===id);if(!p||!amt)return;
    const before=potBalance(p);
    const d=new Date();
    const date=d.toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"})+" "+d.toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"});
    p.tx.push({id:genId(),type:"in",amount:amt,note:"",date,ts:Date.now()});
    const after=potBalance(p);
    save();render();
    const reached=p.target>0&&before<p.target&&after>=p.target;
    if(reached)celebrate(p.name);else toast("Ditabung "+fmt(amt));
    onTx(p,"in",amt,after,reached);
  }

  // ---------- timestamps (untuk grafik) ----------
  function ensureTs(){
    let n=0;state.pots.forEach(p=>p.tx.forEach(t=>{if(!t.ts)n++;}));
    if(!n)return;
    let base=Date.now()-n*60000;
    state.pots.forEach(p=>p.tx.forEach(t=>{if(!t.ts){t.ts=base;base+=60000;}}));
  }

  // ---------- target tanggal + saran nabung ----------
  function deadlineInfo(p,bal,done){
    if(!p.deadline||!p.target||done)return "";
    const remain=p.target-bal;
    if(remain<=0)return "";
    const end=new Date(p.deadline+"T23:59:59");
    if(isNaN(end))return "";
    const dateStr=end.toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"});
    const msLeft=end-new Date();
    if(msLeft<=0)return '<div class="pot-deadline over">Lewat target '+dateStr+' · kurang '+esc(fmt(remain))+'</div>';
    const weeks=Math.max(1,Math.ceil(msLeft/(7*24*3600*1000)));
    const perWeek=Math.ceil(remain/weeks/1000)*1000;
    return '<div class="pot-deadline">Sampai '+dateStr+' · nabung <b>'+esc(fmt(perWeek))+'</b>/minggu</div>';
  }

  // ---------- grafik perkembangan ----------
  function renderChart(){
    const card=$("#chartCard"),box=$("#chart");
    let evs=[];
    state.pots.forEach(p=>p.tx.forEach(t=>{if(t.ts)evs.push({ts:t.ts,d:(t.type==="in"?t.amount:-t.amount)});}));
    evs.sort((a,b)=>a.ts-b.ts);
    if(evs.length<2){card.hidden=true;box.innerHTML="";return;}
    card.hidden=false;
    let cum=0;const pts=evs.map(e=>({ts:e.ts,v:(cum+=e.d)}));
    $("#chartNow").textContent=fmt(pts[pts.length-1].v);
    const W=320,H=130,pL=6,pR=6,pT=12,pB=22,base=(H-pB).toFixed(1);
    const minT=pts[0].ts,maxT=pts[pts.length-1].ts;
    const maxV=Math.max.apply(null,pts.map(p=>p.v).concat(1));
    const X=t=>pL+(maxT===minT?0.5:(t-minT)/(maxT-minT))*(W-pL-pR);
    const Y=v=>pT+(1-(maxV?Math.max(0,v)/maxV:0))*(H-pT-pB);
    const line="M"+X(pts[0].ts).toFixed(1)+" "+Y(pts[0].v).toFixed(1)
      +pts.slice(1).map(p=>" L"+X(p.ts).toFixed(1)+" "+Y(p.v).toFixed(1)).join("");
    const area="M"+X(pts[0].ts).toFixed(1)+" "+base
      +pts.map(p=>" L"+X(p.ts).toFixed(1)+" "+Y(p.v).toFixed(1)).join("")
      +" L"+X(maxT).toFixed(1)+" "+base+" Z";
    const fmtD=ts=>new Date(ts).toLocaleDateString("id-ID",{day:"numeric",month:"short"});
    box.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Grafik perkembangan tabungan">'
      +'<path class="chart-area" d="'+area+'"/>'
      +'<path class="chart-line" d="'+line+'"/>'
      +'<circle class="chart-dot" r="3.4" cx="'+X(maxT).toFixed(1)+'" cy="'+Y(pts[pts.length-1].v).toFixed(1)+'"/>'
      +'<text class="chart-lbl" x="'+pL+'" y="'+(H-6)+'">'+fmtD(minT)+'</text>'
      +'<text class="chart-lbl" x="'+(W-pR)+'" y="'+(H-6)+'" text-anchor="end">'+fmtD(maxT)+'</text>'
      +'</svg>';
  }

  // ---------- animasi target tercapai ----------
  let celT;
  function celebrate(name){
    $("#celMsg").textContent='Tabungan "'+name+'" sudah penuh. Selamat!';
    const c=$("#celebrate");c.hidden=false;
    confettiBurst();
    clearTimeout(celT);celT=setTimeout(()=>{c.hidden=true;},2800);
  }
  function confettiBurst(){
    const cv=$("#confetti");if(!cv)return;
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const ctx=cv.getContext("2d");
    const dpr=Math.min(2,window.devicePixelRatio||1);
    cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    cv.classList.add("on");
    const colors=["#8b5cf6","#ec4899","#22c55e","#f59e0b","#3b82f6","#ef4444"];
    const parts=[];
    for(let i=0;i<150;i++){
      parts.push({x:innerWidth/2+(Math.random()-0.5)*140,y:innerHeight*0.33,
        vx:(Math.random()-0.5)*9,vy:Math.random()*-9-4,g:0.22+Math.random()*0.12,
        s:5+Math.random()*6,rot:Math.random()*6.28,vr:(Math.random()-0.5)*0.4,
        c:colors[i%colors.length]});
    }
    let start=null;
    function frame(ts){
      if(start==null)start=ts;const el=ts-start;
      ctx.clearRect(0,0,innerWidth,innerHeight);
      let alive=false;
      parts.forEach(p=>{
        p.vy+=p.g;p.x+=p.vx;p.y+=p.vy;p.rot+=p.vr;p.vx*=0.995;
        if(p.y<innerHeight+30)alive=true;
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);
        ctx.globalAlpha=Math.max(0,1-el/2600);
        ctx.fillStyle=p.c;ctx.fillRect(-p.s/2,-p.s/2,p.s,p.s*0.6);
        ctx.restore();
      });
      if(alive&&el<2600)requestAnimationFrame(frame);
      else{ctx.clearRect(0,0,innerWidth,innerHeight);cv.classList.remove("on");}
    }
    requestAnimationFrame(frame);
  }

  // ---------- modal infra ----------
  const open=id=>$("#"+id).classList.add("open");
  const close=id=>$("#"+id).classList.remove("open");
  $$("[data-close]").forEach(b=>b.onclick=()=>b.closest(".scrim").classList.remove("open"));
  $$(".scrim").forEach(s=>s.addEventListener("click",e=>{if(e.target===s)s.classList.remove("open");}));
  addEventListener("keydown",e=>{if(e.key==="Escape")$$(".scrim.open").forEach(s=>s.classList.remove("open"));});

  // ---------- pot modal ----------
  let editId=null,potColor=PALETTE[0];
  function renderSwatches(sel){
    potColor=sel;
    $("#fColor").innerHTML=PALETTE.map(c=>`<button type="button" data-c="${c}" aria-pressed="${c===sel}" style="background:${c}" aria-label="warna"></button>`).join("");
  }
  $("#fColor").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;renderSwatches(b.dataset.c);});
  function openPot(id){
    editId=id||null;
    const p=id?state.pots.find(x=>x.id===id):null;
    $("#potTitle").textContent=p?"Edit tabungan":"Tabungan baru";
    $("#fName").value=p?p.name:"";
    $("#fTarget").value=p&&p.target?p.target.toLocaleString("id-ID"):"";
    $("#fAccount").value=p?p.account:"GoPay";
    $("#fDeadline").value=p&&p.deadline?p.deadline:"";
    renderSwatches((p&&p.color)||PALETTE[state.pots.length%PALETTE.length]);
    $("#delZone").innerHTML=id?'<button class="btn btn-danger btn-sm" id="delPot" style="width:100%;justify-content:center;margin-bottom:10px">Hapus tabungan ini</button>':"";
    if(id)$("#delPot").onclick=()=>askDelete(id);
    open("potScrim");
    setTimeout(()=>$("#fName").focus(),120);
  }
  function askDelete(id){
    $("#delZone").innerHTML='<div class="del-confirm">Yakin hapus tabungan ini beserta semua catatannya? Tidak bisa dibatalkan.<div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-ghost btn-sm" id="delNo" style="flex:1;justify-content:center">Batal</button><button class="btn btn-danger btn-sm" id="delYes" style="flex:1;justify-content:center">Ya, hapus</button></div></div>';
    $("#delNo").onclick=()=>openPot(id);
    $("#delYes").onclick=()=>{state.pots=state.pots.filter(x=>x.id!==id);save();render();close("potScrim");toast("Tabungan dihapus");};
  }
  $("#addPotBtn").onclick=()=>openPot(null);
  $("#savePot").onclick=()=>{
    const name=$("#fName").value.trim();
    if(!name){toast("Isi dulu nabung buat apa");$("#fName").focus();return;}
    const target=digits($("#fTarget").value);
    const account=$("#fAccount").value;
    const deadline=$("#fDeadline").value||"";
    if(editId){
      const p=state.pots.find(x=>x.id===editId);
      p.name=name;p.target=target;p.account=account;p.deadline=deadline;p.color=potColor;
    }else{
      state.pots.push({id:genId(),name,target,account,deadline,color:potColor,tx:[]});
    }
    save();render();close("potScrim");toast(editId?"Tersimpan":"Tabungan ditambahkan");
  };

  // ---------- tx modal ----------
  let txPotId=null,txType="in";
  function openTx(id){
    txPotId=id;txType="in";
    const p=state.pots.find(x=>x.id===id);
    $("#txTitle").textContent=p.name;
    $("#txDesc").textContent="Saldo sekarang "+fmt(potBalance(p))+" di "+p.account;
    $("#fAmount").value="";$("#fNote").value="";
    $$("#txSeg button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.type==="in"));
    renderTxList(p);
    open("txScrim");
    setTimeout(()=>$("#fAmount").focus(),120);
  }
  $$("#txSeg button").forEach(b=>b.onclick=()=>{txType=b.dataset.type;$$("#txSeg button").forEach(x=>x.setAttribute("aria-pressed",x===b));});
  function renderTxList(p){
    const l=$("#txList");
    if(!p.tx.length){l.innerHTML='<div class="tx-empty">Belum ada catatan</div>';return;}
    l.innerHTML=p.tx.slice().reverse().map(t=>`
      <div class="tx">
        <div class="tx-ic ${t.type==="in"?"in":"out"}">${t.type==="in"?"+":"\u2212"}</div>
        <div class="tx-main"><b>${t.note?esc(t.note):(t.type==="in"?"Nabung":"Ambil")}</b><span>${esc(t.date)}</span></div>
        <div class="tx-amt ${t.type==="in"?"in":"out"}">${t.type==="in"?"+":"\u2212"}${fmt(t.amount)}</div>
      </div>`).join("");
  }
  $("#saveTx").onclick=()=>{
    const amt=digits($("#fAmount").value);
    if(!amt){toast("Isi jumlahnya dulu");$("#fAmount").focus();return;}
    const p=state.pots.find(x=>x.id===txPotId);
    const before=potBalance(p);
    const d=new Date();
    const date=d.toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"})+" "+d.toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"});
    p.tx.push({id:genId(),type:txType,amount:amt,note:$("#fNote").value.trim(),date,ts:Date.now()});
    const after=potBalance(p);
    save();render();renderTxList(p);
    $("#txDesc").textContent="Saldo sekarang "+fmt(after)+" di "+p.account;
    $("#fAmount").value="";$("#fNote").value="";
    const reached=p.target>0&&before<p.target&&after>=p.target;
    if(reached){close("txScrim");celebrate(p.name);}
    else{toast(txType==="in"?"Berhasil ditabung":"Dicatat keluar");}
    onTx(p,txType,amt,after,reached);
  };

  // ---------- settings ----------
  $("#settingsBtn").onclick=()=>{$("#fEmail").value=user?user.email:"";$("#fProfileName").value=state.profileName||"";refreshNotifBtn();open("setScrim");};
  function refreshNotifBtn(){
    const b=$("#notifBtn");if(!b)return;
    const on=notifSupported()&&Notification.permission==="granted"&&notifOn;
    b.textContent=on?"Notifikasi aktif ✓ — ketuk untuk matikan":"Aktifkan notifikasi";
    b.classList.toggle("btn-primary",on);b.classList.toggle("btn-ghost",!on);
  }
  $("#notifBtn").onclick=async()=>{
    const on=notifSupported()&&Notification.permission==="granted"&&notifOn;
    if(on){disableNotif();toast("Notifikasi dimatikan");}
    else{const ok=await enableNotif();if(ok){pushNotif("Notifikasi aktif","Kamu akan dikabari saat menabung, menarik, & target tercapai.");}}
    refreshNotifBtn();
  };
  $("#fProfileName").addEventListener("input",()=>{state.profileName=$("#fProfileName").value.trim();$("#heroGreet").textContent=greeting();save();});
  $("#logoutBtn").onclick=async()=>{await sb.auth.signOut();close("setScrim");};
  $("#wipeBtn").onclick=()=>{
    const b=$("#wipeBtn");
    if(b.dataset.sure){
      state={pots:[],profileName:state.profileName||""};save();render();close("setScrim");toast("Semua data dihapus");
      delete b.dataset.sure;b.textContent="Hapus semua data";
    }else{
      b.dataset.sure="1";b.textContent="Ketuk lagi untuk yakin";
      setTimeout(()=>{if(b){delete b.dataset.sure;b.textContent="Hapus semua data";}},3000);
    }
  };

  // ---------- grid delegation ----------
  $("#potGrid").addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.quick)quickAdd(b.dataset.quick,digits(b.dataset.amt));
    else if(b.dataset.tx)openTx(b.dataset.tx);
    else if(b.dataset.edit)openPot(b.dataset.edit);
  });

  // ---------- toast ----------
  let toastT;
  function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("show"),2200);}

  // ---------- live format ----------
  liveFormat($("#fTarget"));liveFormat($("#fAmount"));
  setAuthMode("login");
  applyTheme();

  // ---------- auth boot ----------
  sb.auth.onAuthStateChange((event,session)=>{
    user=session?session.user:null;
    if(user){showApp();loadData();}
    else{state={pots:[]};$$(".scrim.open").forEach(s=>s.classList.remove("open"));showAuth();$("#authPass").value="";}
  });
  (async()=>{
    const {data}=await sb.auth.getSession();
    user=data.session?data.session.user:null;
    if(user){showApp();loadData();}else{showAuth();}
  })();
})();
