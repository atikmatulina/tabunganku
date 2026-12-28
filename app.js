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
    if(c&&c.pots){state=c;render();}
    try{
      const {data,error}=await sb.from("savings").select("data").eq("user_id",user.id).maybeSingle();
      if(error){console.warn(error);toast("Gagal memuat data (cek koneksi/tabel)");return;}
      if(data&&data.data){state={pots:(data.data.pots||[])};}
      else{state={pots:[]};}
      cacheWrite();render();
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
        data:{pots:state.pots},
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
    let total=0,target=0;
    state.pots.forEach(p=>{total+=potBalance(p);target+=p.target||0;});
    $("#grandTotal").textContent=fmt(total);
    $("#potCount").textContent=state.pots.length;
    $("#grandTarget").textContent=fmt(target);
    $("#grandPct").textContent=(target>0?Math.min(100,Math.round(total/target*100)):0)+"%";
    $("#grandBar").style.width=(target>0?Math.min(100,total/target*100):0)+"%";
    $("#grandSub").textContent=state.pots.length?("Terkumpul dari "+state.pots.length+" celengan"):"Belum ada tabungan — tambah satu";

    const grid=$("#potGrid");grid.innerHTML="";
    if(!state.pots.length){
      grid.innerHTML='<div class="empty"><b>Belum ada tabungan</b>Ketuk "+ Tambah tabungan" untuk mulai menabung terpisah per tujuan.</div>';
      return;
    }
    state.pots.forEach(p=>{
      const bal=potBalance(p);
      const ppct=p.target>0?Math.min(100,bal/p.target*100):0;
      const done=p.target>0&&bal>=p.target;
      const el=document.createElement("div");
      el.className="pot";
      el.innerHTML=`
        <div class="pot-head-row">
          <div class="pot-top">
            <div class="pot-mono">${esc(monogram(p.name))}</div>
            <div>
              <div class="pot-name">${esc(p.name)}</div>
              <div class="pot-acc">${esc(p.account||"-")}</div>
            </div>
          </div>
          ${done?'<span class="pot-done">Tercapai</span>':''}
        </div>
        <div>
          <div class="pot-amt tnum">${fmt(bal)}</div>
          <div class="pot-target tnum">${p.target>0?("dari "+fmt(p.target)):"tanpa target"}</div>
        </div>
        <div class="bar"><span style="width:${ppct}%"></span></div>
        <div class="pot-pct">${p.target>0?Math.round(ppct)+"% tercapai":""}</div>
        <div class="pot-actions">
          <button class="btn btn-primary btn-sm" data-tx="${p.id}">+ Catat</button>
          <button class="btn btn-ghost btn-sm" data-qr="${p.id}">QR</button>
          <button class="btn btn-ghost btn-sm" data-edit="${p.id}">Edit</button>
        </div>`;
      grid.appendChild(el);
    });
  }

  // ---------- modal infra ----------
  const open=id=>$("#"+id).classList.add("open");
  const close=id=>$("#"+id).classList.remove("open");
  $$("[data-close]").forEach(b=>b.onclick=()=>b.closest(".scrim").classList.remove("open"));
  $$(".scrim").forEach(s=>s.addEventListener("click",e=>{if(e.target===s)s.classList.remove("open");}));
  addEventListener("keydown",e=>{if(e.key==="Escape")$$(".scrim.open").forEach(s=>s.classList.remove("open"));});

  // ---------- pot modal ----------
  let editId=null;
  function openPot(id){
    editId=id||null;
    const p=id?state.pots.find(x=>x.id===id):null;
    $("#potTitle").textContent=p?"Edit tabungan":"Tabungan baru";
    $("#fName").value=p?p.name:"";
    $("#fTarget").value=p&&p.target?p.target.toLocaleString("id-ID"):"";
    $("#fAccount").value=p?p.account:"GoPay";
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
    if(editId){
      const p=state.pots.find(x=>x.id===editId);
      p.name=name;p.target=target;p.account=account;
    }else{
      state.pots.push({id:genId(),name,target,account,tx:[]});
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
        <div class="tx-ic">${t.type==="in"?"+":"\u2212"}</div>
        <div class="tx-main"><b>${t.note?esc(t.note):(t.type==="in"?"Nabung":"Ambil")}</b><span>${esc(t.date)}</span></div>
        <div class="tx-amt ${t.type==="in"?"in":"out"}">${t.type==="in"?"+":"\u2212"}${fmt(t.amount)}</div>
      </div>`).join("");
  }
  $("#saveTx").onclick=()=>{
    const amt=digits($("#fAmount").value);
    if(!amt){toast("Isi jumlahnya dulu");$("#fAmount").focus();return;}
    const p=state.pots.find(x=>x.id===txPotId);
    const d=new Date();
    const date=d.toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"})+" "+d.toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"});
    p.tx.push({id:genId(),type:txType,amount:amt,note:$("#fNote").value.trim(),date});
    save();render();renderTxList(p);
    $("#txDesc").textContent="Saldo sekarang "+fmt(potBalance(p))+" di "+p.account;
    $("#fAmount").value="";$("#fNote").value="";
    toast(txType==="in"?"Berhasil ditabung":"Dicatat keluar");
  };

  // ---------- QR ----------
  let qrPotId=null,qrMode="info";
  function openQr(id){
    qrPotId=id;qrMode="info";
    $$("#qrSeg button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.mode==="info"));
    $("#qrisInputWrap").hidden=true;
    drawQr();
    open("qrScrim");
  }
  $$("#qrSeg button").forEach(b=>b.onclick=()=>{
    qrMode=b.dataset.mode;$$("#qrSeg button").forEach(x=>x.setAttribute("aria-pressed",x===b));
    $("#qrisInputWrap").hidden=qrMode!=="qris";
    drawQr();
  });
  $("#fQris").addEventListener("input",drawQr);
  function drawQr(){
    const box=$("#qrbox");box.innerHTML="";
    let text="",cap="";
    const p=state.pots.find(x=>x.id===qrPotId);
    if(qrMode==="qris"){
      text=$("#fQris").value.trim();
      cap=text?"QRIS yang kamu tempel":"Tempel kode QRIS di atas untuk menggambarnya";
    }else{
      const bal=p?potBalance(p):0;
      text="TABUNGANKU\nTujuan: "+(p?p.name:"")+"\nDi: "+(p?p.account:"")+"\nTerkumpul: "+fmt(bal)+"\nTarget: "+(p&&p.target?fmt(p.target):"-");
      cap="Info tabungan \""+(p?p.name:"")+"\" — dipindai jadi teks, bukan pembayaran";
    }
    if(text){
      try{new QRCode(box,{text,width:200,height:200,colorDark:"#000000",colorLight:"#ffffff",correctLevel:QRCode.CorrectLevel.M});}
      catch(e){box.innerHTML='<div style="color:#999;padding:30px">Gagal membuat QR</div>';}
    }
    $("#qrCap").textContent=cap;
  }

  // ---------- settings ----------
  $("#settingsBtn").onclick=()=>{$("#fEmail").value=user?user.email:"";open("setScrim");};
  $("#logoutBtn").onclick=async()=>{await sb.auth.signOut();close("setScrim");};
  $("#wipeBtn").onclick=()=>{
    const b=$("#wipeBtn");
    if(b.dataset.sure){
      state={pots:[]};save();render();close("setScrim");toast("Semua data dihapus");
      delete b.dataset.sure;b.textContent="Hapus semua data";
    }else{
      b.dataset.sure="1";b.textContent="Ketuk lagi untuk yakin";
      setTimeout(()=>{if(b){delete b.dataset.sure;b.textContent="Hapus semua data";}},3000);
    }
  };

  // ---------- grid delegation ----------
  $("#potGrid").addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.tx)openTx(b.dataset.tx);
    else if(b.dataset.qr)openQr(b.dataset.qr);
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
