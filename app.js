"use strict";
(function(){
  const LS_KEY="tabunganku_v1";

  // ---------- state ----------
  let state=load();
  function blank(){return {email:"",pin:"",theme:"",pots:[]};}
  function load(){
    try{const r=localStorage.getItem(LS_KEY);if(r){const s=JSON.parse(r);s.pots=s.pots||[];return s;}}catch(e){}
    return blank();
  }
  function save(){
    try{localStorage.setItem(LS_KEY,JSON.stringify(state));}catch(e){}
    if(self.claude&&self.claude.hot&&self.claude.hot.snapshot)self.claude.hot.snapshot(()=>state);
  }
  const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  const $=s=>document.querySelector(s);
  const $$=s=>document.querySelectorAll(s);

  // ---------- helpers ----------
  const fmt=n=>"Rp"+Math.round(n||0).toLocaleString("id-ID");
  const digits=s=>parseInt(String(s).replace(/[^\d]/g,""),10)||0;
  const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const monogram=n=>(String(n||"?").trim()[0]||"?").toUpperCase();
  function liveFormat(el){
    el.addEventListener("input",()=>{const v=digits(el.value);el.value=v?v.toLocaleString("id-ID"):"";});
  }
  const potBalance=p=>p.tx.reduce((a,t)=>a+(t.type==="in"?t.amount:-t.amount),0);

  // ---------- render ----------
  function render(){
    $("#emailShow").textContent=state.email?state.email:"belum diatur";
    $("#themeIcon").setAttribute("d",isDark()
      ? "M12 3v2M12 19v2M5 5l1.5 1.5M17.5 17.5 19 19M3 12h2M19 12h2M5 19l1.5-1.5M17.5 6.5 19 5M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"
      : "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z");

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

  // ---------- theme ----------
  function isDark(){
    if(state.theme==="dark")return true;
    if(state.theme==="light")return false;
    return matchMedia("(prefers-color-scheme: dark)").matches;
  }
  function applyTheme(){
    if(state.theme)document.documentElement.setAttribute("data-theme",state.theme);
    else document.documentElement.removeAttribute("data-theme");
  }
  $("#themeBtn").onclick=()=>{state.theme=isDark()?"light":"dark";applyTheme();save();render();};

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
      state.pots.push({id:uid(),name,target,account,tx:[]});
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
    p.tx.push({id:uid(),type:txType,amount:amt,note:$("#fNote").value.trim(),date});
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
  $("#settingsBtn").onclick=()=>{
    $("#fEmail").value=state.email||"";
    $("#fPin").value=state.pin||"";
    open("setScrim");
  };
  $("#fPin").addEventListener("input",e=>{e.target.value=e.target.value.replace(/[^\d]/g,"").slice(0,4);});
  $("#saveSet").onclick=()=>{
    state.email=$("#fEmail").value.trim();
    const pin=$("#fPin").value.trim();
    state.pin=(pin.length===4)?pin:"";
    save();render();close("setScrim");toast("Pengaturan tersimpan");
  };
  $("#wipeBtn").onclick=()=>{
    const b=$("#wipeBtn");
    if(b.dataset.sure){
      state=blank();save();applyTheme();render();close("setScrim");toast("Semua data dihapus");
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

  // ---------- lock ----------
  let entry="";
  function buildPad(){
    const pad=$("#pad");pad.innerHTML="";
    [1,2,3,4,5,6,7,8,9].forEach(n=>addKey(n));
    addKey("",true);addKey(0);addKey("\u232B");
    function addKey(n,blank){
      const b=document.createElement("button");
      if(blank){b.className="blank";}else{b.textContent=n;b.onclick=()=>press(n);}
      pad.appendChild(b);
    }
  }
  function press(n){
    if(n==="\u232B")entry=entry.slice(0,-1);
    else if(entry.length<4)entry+=n;
    updateDots();
    if(entry.length===4)setTimeout(checkPin,120);
  }
  function updateDots(err){
    $("#pinDots").classList.toggle("err",!!err);
    $$("#pinDots i").forEach((d,i)=>d.classList.toggle("on",i<entry.length));
  }
  function checkPin(){
    if(entry===state.pin){$("#lock").classList.remove("open");entry="";}
    else{updateDots(true);$("#lockMsg").textContent="PIN salah, coba lagi.";setTimeout(()=>{entry="";updateDots();},400);}
  }
  function maybeLock(){
    if(state.pin&&state.pin.length===4){
      buildPad();entry="";updateDots();
      $("#lockTitle").textContent="Masukkan PIN";
      $("#lockMsg").textContent="Tabunganmu dikunci. Ketik PIN 4 angka.";
      $("#lock").classList.add("open");
    }
  }
  addEventListener("keydown",e=>{
    if(!$("#lock").classList.contains("open"))return;
    if(/^\d$/.test(e.key))press(+e.key);
    else if(e.key==="Backspace")press("\u232B");
  });

  // ---------- toast ----------
  let toastT;
  function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("show"),2000);}

  // ---------- live format ----------
  liveFormat($("#fTarget"));liveFormat($("#fAmount"));

  // ---------- boot ----------
  function start(data){
    if(data&&data.pots)state=data;
    applyTheme();render();maybeLock();
  }
  if(self.claude&&self.claude.hot&&self.claude.hot.ready){
    self.claude.hot.ready(d=>start(d&&d.pots?d:state));
  }else{start(state);}
})();
