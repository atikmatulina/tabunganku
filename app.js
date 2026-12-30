"use strict";
(function(){
  // ---------- Supabase ----------
  const SB_URL = "https://jjjqgdgxhgenbkyzapow.supabase.co";
  const SB_KEY = "sb_publishable_ZiP48LgXwu-qWhPKuLFOfg_K8Bt6t78";
  const sb = window.supabase.createClient(SB_URL, SB_KEY);
  // Tangkap info tautan email SEBELUM Supabase membersihkan alamat (untuk pesan ramah bila kedaluwarsa)
  const emailLinkError = /[#&](error|error_code|error_description)=/.test(location.hash||"");

  const LS_THEME = "tabunganku_theme";
  const LS_LANG = "tabunganku_lang";
  const cacheKey = uid => "tabunganku_cache_" + uid;

  // ---------- state ----------
  let state = { pots: [], profileName: "", updatedAt: 0, deleted:{pots:{},tx:{}} };
  let user = null;
  let saveTimer = null;
  let cloudLoaded = false;   // true hanya setelah berhasil ambil data cloud
  let retryTimer = null;
  let dirty = false;         // ada perubahan lokal yang belum tersimpan ke cloud

  const $=s=>document.querySelector(s);
  const $$=s=>document.querySelectorAll(s);

  // ---------- i18n (Bahasa Indonesia / English) ----------
  let lang=(function(){try{return localStorage.getItem(LS_LANG)||((navigator.language||"").toLowerCase().indexOf("id")===0?"id":((navigator.language||"").toLowerCase().indexOf("en")===0?"en":"id"));}catch(e){return "id";}})();
  const T={
    id:{
      login_tab:"Masuk", signup_tab:"Daftar",
      lbl_email:"Email", lbl_password:"Kata sandi", show:"Lihat", hide:"Sembunyikan",
      forgot:"Lupa kata sandi?",
      auth_sub_recovery:"Buat kata sandi baru untuk akunmu.",
      auth_submit_recovery:"Simpan kata sandi baru",
      auth_hint_recovery:"Minimal 6 karakter",
      auth_pass_changed:"Kata sandi berhasil diganti",
      auth_pass_changed_login:"Kata sandi diganti. Silakan masuk.",
      auth_foot:"Data kamu bersifat privat dan hanya bisa diakses lewat akun ini.",
      theme_toggle:"Ganti tema", settings:"Pengaturan",
      total_all:"Total semua tabungan",
      stat_pots:"celengan", stat_target:"total target", stat_achieved:"tercapai",
      chart_title:"Perkembangan tabungan",
      my_savings:"Celenganku", add_saving:"+ Tambah tabungan",
      pot_desc:"Nabung buat apa? Isi tujuan dan targetmu.",
      lbl_goal:"Nabung buat apa", ph_goal:"cth. Liburan ke Bali",
      lbl_target:"Target (Rp)", lbl_account:"Simpan di",
      lbl_deadline:"Target tanggal (opsional)", lbl_color:"Warna",
      cancel:"Batal", save:"Simpan",
      tx_in:"Nabung", tx_out:"Ambil",
      lbl_amount:"Jumlah (Rp)", lbl_note:"Catatan (opsional)", ph_note:"cth. gaji bulan ini",
      settings_desc:"Akun & data kamu.",
      lbl_nickname:"Nama panggilan", ph_nickname:"Masukkan namamu",
      lbl_email_acc:"Email akun", lbl_notif:"Notifikasi pop-up", lbl_email_tx:"Email transaksi",
      logout:"Keluar", cel_title:"Target tercapai!",
      tx_title_default:"Catat uang", pot_title_new:"Tabungan baru",
      pot_title_manage:"Kelola tabungan", pot_title_edit:"Edit tabungan",
      greet_morning:"Selamat pagi", greet_noon:"Selamat siang", greet_evening:"Selamat sore", greet_night:"Selamat malam",
      sub_empty:"Belum ada tabungan — tambah satu",
      sub_toward:x=>"Kurang "+x+" menuju semua target",
      sub_track:"Catat tabunganmu biar makin teratur",
      sub_all_done:"Semua target tercapai",
      bank_note:"Label e-wallet/bank hanya penanda tempat uangmu — aplikasi ini tidak terhubung ke saldo asli, semua jumlah dicatat manual.",
      empty_title:"Belum ada tabungan",
      empty_body:"Buat celengan pertamamu — pisahkan tabungan sesuai tujuan biar makin semangat.",
      empty_btn:"+ Buat tabungan",
      from_target:x=>"dari "+x, no_target:"tanpa target", done_tag:"Tercapai",
      q50:"+50rb", q100:"+100rb", q200:"+200rb",
      act_record:"+ Catat", act_edit:"Edit", act_manage:"Kelola",
      sec_progress:"Belum tercapai", sec_done:"Sudah tercapai",
      dl_over:(date,remain)=>"Lewat target "+date+" · kurang "+remain,
      dl_week:(date,per)=>"Sampai "+date+" · nabung <b>"+per+"</b>/minggu",
      withdraw_money:"Ambil uang", del_pot:"Hapus tabungan ini",
      del_confirm:"Yakin hapus tabungan ini beserta semua catatannya? Tidak bisa dibatalkan.",
      del_yes:"Ya, hapus", pot_deleted:"Tabungan dihapus",
      pot_closed:n=>"Target \""+n+"\" tercapai — uang diambil, tabungan ditutup 🎉",
      err_name:"Isi dulu nabung buat apa",
      err_date_past:"Tanggal target sudah lewat — pilih hari ini atau nanti",
      toast_saved:"Tersimpan", toast_pot_added:"Tabungan ditambahkan",
      tx_desc_done:x=>"Saldo "+x+" — tabungan sudah tercapai, jadi hanya bisa diambil.",
      tx_desc:(x,acc)=>"Saldo sekarang "+x+" di "+acc,
      tx_empty:"Belum ada catatan", tx_del:"Catatan dihapus",
      err_amount:"Isi jumlahnya dulu",
      err_over:x=>"Jumlah melebihi saldo ("+x+")",
      err_del_negative:"Tidak bisa dihapus — saldo jadi minus. Hapus penarikannya dulu.",
      toast_in:"Berhasil ditabung", toast_out:"Dicatat keluar",
      toast_quick:x=>"Ditabung "+x, undo:"Urungkan", toast_undone:"Dibatalkan",
      cel_msg:name=>'Tabungan "'+name+'" sudah penuh. Selamat!',
      notif_unsupported:"Browser ini tidak mendukung notifikasi",
      notif_blocked:"Notifikasi diblokir — aktifkan lewat pengaturan browser",
      notif_on_title:"Notifikasi aktif",
      notif_on_body:"Kamu akan dikabari saat menabung, menarik, & target tercapai.",
      notif_off:"Notifikasi dimatikan",
      notif_btn_on:"Notifikasi aktif ✓ — ketuk untuk matikan", notif_btn_off:"Aktifkan notifikasi",
      email_btn_on:"Email transaksi aktif ✓ — ketuk untuk matikan", email_btn_off:"Aktifkan email transaksi",
      email_on:"Email transaksi dinyalakan", email_off:"Email transaksi dimatikan",
      wipe_btn:"Hapus semua data", wipe_confirm:"Ketuk lagi untuk yakin", wipe_done:"Semua data dihapus",
      offline:"Offline — perubahan disimpan sementara di perangkat ini",
      load_fail:"Gagal memuat data — mencoba lagi",
      save_fail:"Gagal menyimpan ke cloud — mencoba lagi",
      auth_sub_login:"Masuk ke akunmu untuk melanjutkan.",
      auth_sub_signup:"Buat akun baru untuk mulai menabung.",
      auth_submit_login:"Masuk", auth_submit_signup:"Buat akun",
      ph_email:"Masukkan email",
      ph_pass_login:"Masukkan kata sandi", ph_pass_signup:"Buat kata sandi (minimal 6 karakter)",
      auth_hint:"Setelah mendaftar, kami akan mengirim email konfirmasi. Silakan buka email tersebut, lalu masuk kembali.",
      auth_please_fill:"Mohon isi email dan kata sandi.",
      auth_pass_min:"Kata sandi minimal 6 karakter.",
      auth_wait:"Mohon tunggu...",
      auth_created:"Akun berhasil dibuat. Silakan periksa emailmu untuk konfirmasi, lalu masuk.",
      auth_error:"Terjadi kesalahan. Silakan coba lagi.",
      auth_fill_email_first:"Isi email dulu, lalu klik 'Lupa kata sandi'.",
      auth_reset_sent:"Link atur ulang kata sandi sudah dikirim ke emailmu.",
      auth_reset_fail:"Gagal mengirim link. Silakan coba lagi.",
      auth_link_error:"Tautan email sudah tidak berlaku (mungkin kedaluwarsa). Silakan masuk, atau minta tautan baru.",
      err_invalid_login:"Email atau kata sandi salah.",
      err_already:"Email sudah terdaftar. Coba Masuk.",
      err_confirm:"Email belum dikonfirmasi. Periksa kotak masukmu.",
      err_rate:"Terlalu sering. Tunggu sebentar lalu coba lagi.",
      err_pass:"Kata sandi tidak sesuai (minimal 6 karakter).",
      err_generic:m=>"Gagal: "+m,
      email_subj_in:x=>"Kamu menabung "+x, email_subj_out:x=>"Penarikan "+x, email_subj_goal:"🎉 Target tabungan tercapai!",
      email_msg_in:(x,pot,bal)=>"Kamu menabung "+x+" ke \""+pot+"\". Saldo sekarang "+bal+".",
      email_msg_out:(x,pot,bal)=>"Kamu menarik "+x+" dari \""+pot+"\". Saldo sekarang "+bal+".",
      email_msg_goal:(pot,target,bal)=>"Selamat! Tabungan \""+pot+"\" sudah mencapai target "+target+". Saldo "+bal+".",
      notif_goal_title:"🎉 Target tercapai!",
      notif_goal_body:(name,after)=>"Tabungan \""+name+"\" sudah penuh ("+after+"). Selamat!",
      notif_in_title:"Berhasil menabung",
      notif_in_body:(amt,name,after)=>"+"+amt+" ke \""+name+"\" · saldo "+after,
      notif_out_title:"Penarikan dicatat",
      notif_out_body:(amt,name,after)=>"−"+amt+" dari \""+name+"\" · saldo "+after
    },
    en:{
      login_tab:"Sign in", signup_tab:"Sign up",
      lbl_email:"Email", lbl_password:"Password", show:"Show", hide:"Hide",
      forgot:"Forgot password?",
      auth_sub_recovery:"Create a new password for your account.",
      auth_submit_recovery:"Save new password",
      auth_hint_recovery:"At least 6 characters",
      auth_pass_changed:"Password changed",
      auth_pass_changed_login:"Password changed. Please sign in.",
      auth_foot:"Your data is private and only accessible from this account.",
      theme_toggle:"Toggle theme", settings:"Settings",
      total_all:"Total savings",
      stat_pots:"savings", stat_target:"total goal", stat_achieved:"reached",
      chart_title:"Savings progress",
      my_savings:"My savings", add_saving:"+ Add savings",
      pot_desc:"Saving for what? Enter your goal and target.",
      lbl_goal:"Saving for", ph_goal:"e.g. Trip to Bali",
      lbl_target:"Target (Rp)", lbl_account:"Kept in",
      lbl_deadline:"Target date (optional)", lbl_color:"Color",
      cancel:"Cancel", save:"Save",
      tx_in:"Deposit", tx_out:"Withdraw",
      lbl_amount:"Amount (Rp)", lbl_note:"Note (optional)", ph_note:"e.g. this month's salary",
      settings_desc:"Your account & data.",
      lbl_nickname:"Nickname", ph_nickname:"Enter your name",
      lbl_email_acc:"Account email", lbl_notif:"Pop-up notifications", lbl_email_tx:"Transaction emails",
      logout:"Sign out", cel_title:"Goal reached!",
      tx_title_default:"Record money", pot_title_new:"New savings",
      pot_title_manage:"Manage savings", pot_title_edit:"Edit savings",
      greet_morning:"Good morning", greet_noon:"Good afternoon", greet_evening:"Good evening", greet_night:"Good evening",
      sub_empty:"No savings yet — add one",
      sub_toward:x=>x+" to go to reach all goals",
      sub_track:"Track your savings to stay organized",
      sub_all_done:"All goals reached",
      bank_note:"The e-wallet/bank label only marks where your money is — this app isn't connected to real balances; all amounts are entered manually.",
      empty_title:"No savings yet",
      empty_body:"Create your first savings — separate them by goal to stay motivated.",
      empty_btn:"+ Create savings",
      from_target:x=>"of "+x, no_target:"no target", done_tag:"Reached",
      q50:"+50k", q100:"+100k", q200:"+200k",
      act_record:"+ Record", act_edit:"Edit", act_manage:"Manage",
      sec_progress:"In progress", sec_done:"Reached",
      dl_over:(date,remain)=>"Past "+date+" · "+remain+" short",
      dl_week:(date,per)=>"By "+date+" · save <b>"+per+"</b>/week",
      withdraw_money:"Withdraw", del_pot:"Delete this savings",
      del_confirm:"Delete this savings and all its records? This can't be undone.",
      del_yes:"Yes, delete", pot_deleted:"Savings deleted",
      pot_closed:n=>"Goal \""+n+"\" reached — money withdrawn, savings closed 🎉",
      err_name:"Enter what you're saving for",
      err_date_past:"Target date has passed — pick today or later",
      toast_saved:"Saved", toast_pot_added:"Savings added",
      tx_desc_done:x=>"Balance "+x+" — goal reached, so you can only withdraw.",
      tx_desc:(x,acc)=>"Current balance "+x+" in "+acc,
      tx_empty:"No records yet", tx_del:"Record deleted",
      err_amount:"Enter the amount first",
      err_over:x=>"Amount exceeds balance ("+x+")",
      err_del_negative:"Can't delete — balance would go negative. Remove the withdrawal first.",
      toast_in:"Deposited", toast_out:"Withdrawal recorded",
      toast_quick:x=>"Deposited "+x, undo:"Undo", toast_undone:"Undone",
      cel_msg:name=>'"'+name+'" is complete. Congrats!',
      notif_unsupported:"This browser doesn't support notifications",
      notif_blocked:"Notifications blocked — enable them in browser settings",
      notif_on_title:"Notifications on",
      notif_on_body:"You'll be notified on deposits, withdrawals, and when a goal is reached.",
      notif_off:"Notifications off",
      notif_btn_on:"Notifications on ✓ — tap to turn off", notif_btn_off:"Enable notifications",
      email_btn_on:"Transaction emails on ✓ — tap to turn off", email_btn_off:"Enable transaction emails",
      email_on:"Transaction emails enabled", email_off:"Transaction emails disabled",
      wipe_btn:"Delete all data", wipe_confirm:"Tap again to confirm", wipe_done:"All data deleted",
      offline:"Offline — changes saved temporarily on this device",
      load_fail:"Failed to load data — retrying",
      save_fail:"Failed to save to cloud — retrying",
      auth_sub_login:"Sign in to your account to continue.",
      auth_sub_signup:"Create an account to start saving.",
      auth_submit_login:"Sign in", auth_submit_signup:"Create account",
      ph_email:"Enter your email",
      ph_pass_login:"Enter your password", ph_pass_signup:"Create a password (min. 6 characters)",
      auth_hint:"After signing up, we'll send a confirmation email. Please open it, then sign in.",
      auth_please_fill:"Please enter your email and password.",
      auth_pass_min:"Password must be at least 6 characters.",
      auth_wait:"Please wait...",
      auth_created:"Account created. Please check your email to confirm, then sign in.",
      auth_error:"Something went wrong. Please try again.",
      auth_fill_email_first:"Enter your email first, then click 'Forgot password'.",
      auth_reset_sent:"A password reset link has been sent to your email.",
      auth_reset_fail:"Failed to send the link. Please try again.",
      auth_link_error:"This email link is no longer valid (it may have expired). Please sign in, or request a new one.",
      err_invalid_login:"Incorrect email or password.",
      err_already:"Email already registered. Try signing in.",
      err_confirm:"Email not confirmed yet. Check your inbox.",
      err_rate:"Too many attempts. Wait a moment and try again.",
      err_pass:"Invalid password (min. 6 characters).",
      err_generic:m=>"Failed: "+m,
      email_subj_in:x=>"You deposited "+x, email_subj_out:x=>"Withdrawal "+x, email_subj_goal:"🎉 Savings goal reached!",
      email_msg_in:(x,pot,bal)=>"You deposited "+x+" to \""+pot+"\". Current balance "+bal+".",
      email_msg_out:(x,pot,bal)=>"You withdrew "+x+" from \""+pot+"\". Current balance "+bal+".",
      email_msg_goal:(pot,target,bal)=>"Congrats! \""+pot+"\" reached its target "+target+". Balance "+bal+".",
      notif_goal_title:"🎉 Goal reached!",
      notif_goal_body:(name,after)=>"\""+name+"\" is complete ("+after+"). Congrats!",
      notif_in_title:"Deposit successful",
      notif_in_body:(amt,name,after)=>"+"+amt+" to \""+name+"\" · balance "+after,
      notif_out_title:"Withdrawal recorded",
      notif_out_body:(amt,name,after)=>"−"+amt+" from \""+name+"\" · balance "+after
    }
  };
  function t(k){const d=T[lang]||T.id;let v=(k in d)?d[k]:T.id[k];return v==null?k:v;}
  function tf(k){const v=t(k);return typeof v==="function"?v.apply(null,Array.prototype.slice.call(arguments,1)):v;}
  function dloc(){return lang==="en"?"en-US":"id-ID";}
  function applyLang(){
    document.documentElement.lang=lang;
    $$("[data-i18n]").forEach(el=>{const v=t(el.getAttribute("data-i18n"));if(typeof v==="string")el.textContent=v;});
    $$("[data-i18n-ph]").forEach(el=>{const v=t(el.getAttribute("data-i18n-ph"));if(typeof v==="string")el.setAttribute("placeholder",v);});
    $$("[data-i18n-title]").forEach(el=>{const v=t(el.getAttribute("data-i18n-title"));if(typeof v==="string"){el.title=v;el.setAttribute("aria-label",v);}});
    $$(".js-lang").forEach(b=>{b.textContent=(lang==="id"?"EN":"ID");b.setAttribute("aria-label",lang==="id"?"Switch to English":"Ganti ke Bahasa Indonesia");});
    const tp=$("#togglePw");if(tp){const inp=$("#authPass");tp.textContent=(inp&&inp.type!=="password")?t("hide"):t("show");}
    setAuthMode(authMode);
    const wb=$("#wipeBtn");if(wb&&!wb.dataset.sure)wb.textContent=t("wipe_btn");
    if(user)render();
  }
  function setLang(l){lang=l;try{localStorage.setItem(LS_LANG,l);}catch(e){}applyLang();}

  // ---------- helpers ----------
  const fmt=n=>"Rp"+Math.round(n||0).toLocaleString("id-ID");
  // "1.000.000,00" -> 1000000 (buang pemisah ribuan & abaikan desimal setelah koma)
  // Ambil hanya angka — tahan banting ke format ribuan Indonesia (1.000.000) maupun Inggris (1,000,000)
  const digits=s=>parseInt(String(s==null?"":s).replace(/[^\d]/g,""),10)||0;
  const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const monogram=n=>(String(n||"?").trim()[0]||"?").toUpperCase();
  const genId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  function liveFormat(el){el.addEventListener("input",()=>{const v=digits(el.value);el.value=v?v.toLocaleString("id-ID"):"";});}
  const potBalance=p=>(p.tx||[]).reduce((a,t)=>a+(t.type==="in"?t.amount:-t.amount),0);
  const PALETTE=["#db2777","#f59e0b","#14b8a6","#8b5cf6","#06b6d4","#10b981","#f43f5e","#2563eb"];
  function todayStr(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
  function greeting(){
    const h=new Date().getHours();
    let key;
    if(lang==="en")key=(h<5?"night":h<12?"morning":h<18?"noon":h<22?"evening":"night");
    else key=(h<4?"night":h<11?"morning":h<15?"noon":h<18?"evening":"night");
    const nm=(state.profileName||"").trim();
    return t("greet_"+key)+(nm?", "+nm:"");
  }
  function emptyState(){return {pots:[],profileName:"",updatedAt:0,deleted:{pots:{},tx:{}}};}
  function normalize(o){
    o=o||{};
    const del=(o.deleted&&typeof o.deleted==="object")?o.deleted:{};
    return {
      pots:(o.pots||[]).map(p=>Object.assign({tx:[]},p,{tx:(p.tx||[]).slice()})),
      profileName:o.profileName||"",
      updatedAt:o.updatedAt||0,
      deleted:{pots:Object.assign({},del.pots||{}),tx:Object.assign({},del.tx||{})}
    };
  }
  // Gabungkan dua versi data TANPA menghilangkan apa pun: satukan celengan (per id)
  // & transaksi (per id). Penghapusan dicatat sebagai "tombstone" agar tak muncul lagi.
  function mergeStates(a,b){
    a=normalize(a);b=normalize(b);
    const delPots=Object.assign({},a.deleted.pots,b.deleted.pots);
    const delTx=Object.assign({},a.deleted.tx,b.deleted.tx);
    const bNewer=(b.updatedAt||0)>=(a.updatedAt||0);
    const meta=bNewer?b:a, other=bNewer?a:b;
    const otherById={};other.pots.forEach(p=>{otherById[p.id]=p;});
    const out=[],seen={};
    function mergePot(primary,secondary){
      const seenTx={},list=[];
      const add=x=>{if(x&&x.id&&!seenTx[x.id]&&!delTx[x.id]){seenTx[x.id]=1;list.push(x);}};
      (primary.tx||[]).forEach(add);if(secondary)(secondary.tx||[]).forEach(add);
      list.sort((x,y)=>(x.ts||0)-(y.ts||0));
      return Object.assign({},primary,{tx:list});
    }
    meta.pots.forEach(p=>{if(delPots[p.id]||seen[p.id])return;out.push(mergePot(p,otherById[p.id]));seen[p.id]=1;});
    other.pots.forEach(p=>{if(delPots[p.id]||seen[p.id])return;out.push(mergePot(p,null));seen[p.id]=1;});
    return {pots:out,profileName:meta.profileName||other.profileName||"",updatedAt:Math.max(a.updatedAt||0,b.updatedAt||0),deleted:{pots:delPots,tx:delTx}};
  }

  // ---------- notifikasi (pop-up browser) ----------
  const LS_NOTIF="tabunganku_notif";
  let notifOn=(function(){try{return localStorage.getItem(LS_NOTIF)==="1";}catch(e){return false;}})();
  const notifSupported=()=>("Notification" in window);
  function pushNotif(title,body){
    if(!notifSupported()||Notification.permission!=="granted")return;
    var opts={body:body,tag:"tabunganku",icon:"icon-192.png",badge:"icon-192.png"};
    if("serviceWorker" in navigator){
      navigator.serviceWorker.ready.then(function(reg){reg.showNotification(title,opts);})
        .catch(function(){try{new Notification(title,opts);}catch(e){}});
    }else{
      try{new Notification(title,opts);}catch(e){}
    }
  }
  // Minta izin notifikasi sekali, saat ada klik asli (syarat browser). Kalau diizinkan, pop-up jalan otomatis.
  function maybeAskNotif(){
    if(notifSupported()&&Notification.permission==="default"){
      try{Notification.requestPermission().catch(function(){});}catch(e){}
    }
  }
  if("serviceWorker" in navigator){try{navigator.serviceWorker.register("sw.js").catch(function(){});}catch(e){}}

  // ---------- email (EmailJS) ----------
  const EMAIL={publicKey:"gE3X44CgiaArpuWm4",serviceId:"service_1dbm1f7",templateId:"template_nhlt53h"};
  const emailConfigured=()=>!!(EMAIL.publicKey&&EMAIL.serviceId&&EMAIL.templateId);
  const LS_EMAIL="tabunganku_email";
  let emailOn=(function(){try{return localStorage.getItem(LS_EMAIL)!=="0";}catch(e){return true;}})(); // default nyala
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
    if(!emailOn||!emailConfigured()||!user||!user.email)return;
    const subject=kind==="in"?tf("email_subj_in",v.amount)
      :kind==="out"?tf("email_subj_out",v.amount)
      :t("email_subj_goal");
    const message=kind==="in"?tf("email_msg_in",v.amount,v.pot,v.balance)
      :kind==="out"?tf("email_msg_out",v.amount,v.pot,v.balance)
      :tf("email_msg_goal",v.pot,v.target,v.balance);
    try{
      await loadEmailjs();
      await window.emailjs.send(EMAIL.serviceId,EMAIL.templateId,{
        to_email:user.email,subject,message,from_name:"Tabunganku",
        pot:v.pot,amount:v.amount,balance:v.balance||"",target:v.target||""
      });
    }catch(e){console.warn("email gagal",e);}
  }
  // Gabungkan beberapa transaksi beruntun jadi 1 email (biar 3 klik tidak jadi 3 email)
  const mailQ={};
  function queueMail(kind,v){
    if(!emailOn||!emailConfigured()||!user||!user.email)return;
    if(kind==="goal"){sendMail("goal",v);return;}
    const key=kind+"|"+v.pot;
    const prev=mailQ[key];
    const amtNum=(prev?prev.amtNum:0)+(v.amtNum||0);
    if(prev&&prev.t)clearTimeout(prev.t);
    const rec={amtNum:amtNum,v:v,t:null};
    rec.t=setTimeout(()=>{delete mailQ[key];sendMail(kind,Object.assign({},rec.v,{amount:fmt(rec.amtNum)}));},6000);
    mailQ[key]=rec;
  }
  function cancelQueuedMail(pot,kind){const key=kind+"|"+pot;if(mailQ[key]){clearTimeout(mailQ[key].t);delete mailQ[key];}}

  // satu transaksi → kabari lewat notifikasi + email
  function onTx(p,type,amt,after,reached){
    if(reached){
      pushNotif(t("notif_goal_title"),tf("notif_goal_body",p.name,fmt(after)));
      queueMail("goal",{pot:p.name,amount:fmt(amt),balance:fmt(after),target:fmt(p.target)});
    }else if(type==="in"){
      pushNotif(t("notif_in_title"),tf("notif_in_body",fmt(amt),p.name,fmt(after)));
      queueMail("in",{pot:p.name,amtNum:amt,amount:fmt(amt),balance:fmt(after)});
    }else{
      pushNotif(t("notif_out_title"),tf("notif_out_body",fmt(amt),p.name,fmt(after)));
      queueMail("out",{pot:p.name,amtNum:amt,amount:fmt(amt),balance:fmt(after)});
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
  function scheduleRetryLoad(){
    clearTimeout(retryTimer);
    retryTimer=setTimeout(()=>{if(user&&!cloudLoaded)loadData();},5000);
  }
  async function loadData(){
    const c=cacheRead();
    if(c&&c.pots){state=normalize(c);ensureTs();render();}
    try{
      const {data,error}=await sb.from("savings").select("data,updated_at").eq("user_id",user.id).maybeSingle();
      if(error){console.warn(error);cloudLoaded=false;toast(t("offline"));scheduleRetryLoad();return;}
      const raw=data&&data.data?data.data:null;
      const cloudUpd=raw&&raw.updatedAt?raw.updatedAt:(data&&data.updated_at?Date.parse(data.updated_at):0);
      const cloudState=raw?normalize(Object.assign({},raw,{updatedAt:cloudUpd})):emptyState();
      const before=JSON.stringify([cloudState.pots,cloudState.profileName,cloudState.deleted]);
      // Gabungkan cloud dengan data yang SEDANG tampil (menangkap perubahan saat memuat)
      state=mergeStates(cloudState,state);
      cloudLoaded=true;ensureTs();cacheWrite();render();
      const after=JSON.stringify([state.pots,state.profileName,state.deleted]);
      // Kalau hasil gabungan beda dari cloud (atau ada perubahan lokal), dorong balik
      if(dirty||after!==before){state.updatedAt=Date.now();cacheWrite();saveNow();}
    }catch(e){console.warn(e);cloudLoaded=false;toast(t("load_fail"));scheduleRetryLoad();}
  }
  function touch(){state.updatedAt=Date.now();}
  function scheduleSave(){
    cacheWrite();
    clearTimeout(saveTimer);
    saveTimer=setTimeout(saveNow,700);
  }
  async function saveNow(){
    if(!user)return;
    if(!cloudLoaded)return; // jangan menimpa cloud sebelum berhasil memuatnya (cegah data tertimpa)
    try{
      const {error}=await sb.from("savings").upsert({
        user_id:user.id,
        data:{pots:state.pots,profileName:state.profileName||"",updatedAt:state.updatedAt,deleted:state.deleted},
        updated_at:new Date(state.updatedAt||Date.now()).toISOString()
      });
      if(error){console.warn(error);toast(t("save_fail"));clearTimeout(saveTimer);saveTimer=setTimeout(saveNow,4000);}
      else{dirty=false;}
    }catch(e){console.warn(e);clearTimeout(saveTimer);saveTimer=setTimeout(saveNow,4000);}
  }
  function flushSave(){if(!dirty)return Promise.resolve();if(saveTimer){clearTimeout(saveTimer);saveTimer=null;}return saveNow();}
  // Simpan catatan terakhir sebelum tab ditutup/disembunyikan
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")flushSave();});
  addEventListener("pagehide",()=>{flushSave();});
  // called by every mutation
  function save(){dirty=true;touch();scheduleSave();}

  // ---------- auth UI ----------
  let authMode="login";
  let recovering=false; // true saat buka tautan "lupa kata sandi" (atur sandi baru)
  function showAuth(){$("#app").hidden=true;$("#auth").hidden=false;}
  function showApp(){$("#auth").hidden=true;$("#app").hidden=false;}
  function setAuthMode(m){
    authMode=m;
    const login=m==="login";
    const recovery=m==="recovery";
    const seg=$("#authSeg");if(seg)seg.style.display=recovery?"none":"";
    $$("#authSeg button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.mode===m));
    $("#authSub").textContent=recovery?t("auth_sub_recovery"):login?t("auth_sub_login"):t("auth_sub_signup");
    $("#authSubmit").textContent=recovery?t("auth_submit_recovery"):login?t("auth_submit_login"):t("auth_submit_signup");
    const emailFld=$("#authEmail").closest(".fld");if(emailFld)emailFld.style.display=recovery?"none":"";
    const pass=$("#authPass");
    pass.setAttribute("autocomplete",login?"current-password":"new-password");
    pass.placeholder=recovery?t("ph_pass_signup"):login?t("ph_pass_login"):t("ph_pass_signup");
    const hint=$("#authHint");
    if(hint){
      if(recovery){hint.hidden=false;hint.textContent=t("auth_hint_recovery");}
      else{hint.hidden=login;if(!login)hint.textContent=t("auth_hint");}
    }
    const fp=$("#forgotRow");if(fp)fp.style.display=login?"block":"none";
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
    if(authMode==="recovery"){
      const np=$("#authPass").value;
      if(np.length<6){authMsg(t("auth_pass_min"));return;}
      const rb=$("#authSubmit");rb.disabled=true;rb.textContent=t("auth_wait");
      try{
        const {error}=await sb.auth.updateUser({password:np});
        if(error){authMsg(terjemahError(error.message));}
        else{
          recovering=false;$("#authPass").value="";
          if(user){toast(t("auth_pass_changed"));showApp();loadData();}
          else{setAuthMode("login");authMsg(t("auth_pass_changed_login"),true);}
        }
      }catch(err){authMsg(t("auth_error"));}
      rb.disabled=false;rb.textContent=t("auth_submit_recovery");
      return;
    }
    const email=$("#authEmail").value.trim();
    const pass=$("#authPass").value;
    if(!email||!pass){authMsg(t("auth_please_fill"));return;}
    if(pass.length<6){authMsg(t("auth_pass_min"));return;}
    const btn=$("#authSubmit");btn.disabled=true;btn.textContent=t("auth_wait");
    try{
      if(authMode==="signup"){
        const {data,error}=await sb.auth.signUp({email,password:pass,options:{emailRedirectTo:location.origin+location.pathname}});
        if(error){authMsg(terjemahError(error.message));}
        else if(!data.session){setAuthMode("login");authMsg(t("auth_created"),true);}
        // kalau sesi langsung ada, onAuthStateChange yang menangani
      }else{
        const {error}=await sb.auth.signInWithPassword({email,password:pass});
        if(error){authMsg(terjemahError(error.message));}
      }
    }catch(err){authMsg(t("auth_error"));}
    btn.disabled=false;btn.textContent=(authMode==="login"?t("auth_submit_login"):t("auth_submit_signup"));
  });
  // Lihat/sembunyikan password
  const tpw=$("#togglePw");
  if(tpw)tpw.onclick=()=>{const inp=$("#authPass");const show=inp.type==="password";inp.type=show?"text":"password";tpw.setAttribute("aria-pressed",show?"true":"false");tpw.textContent=show?t("hide"):t("show");inp.focus();};
  // Lupa password
  const fpw=$("#forgotPw");
  if(fpw)fpw.onclick=async()=>{
    const email=$("#authEmail").value.trim();
    if(!email){authMsg(t("auth_fill_email_first"));$("#authEmail").focus();return;}
    try{
      const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
      if(error)authMsg(terjemahError(error.message));
      else authMsg(t("auth_reset_sent"),true);
    }catch(e){authMsg(t("auth_reset_fail"));}
  };
  function terjemahError(m){
    m=(m||"").toLowerCase();
    if(m.includes("invalid login"))return t("err_invalid_login");
    if(m.includes("already registered")||m.includes("already been registered"))return t("err_already");
    if(m.includes("confirm"))return t("err_confirm");
    if(m.includes("rate")||m.includes("seconds"))return t("err_rate");
    if(m.includes("password"))return t("err_pass");
    return tf("err_generic",m);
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
    let total=0,targetTotal=0,toward=0;
    state.pots.forEach(p=>{
      const b=potBalance(p);total+=b;
      if(p.target>0){targetTotal+=p.target;toward+=Math.min(Math.max(b,0),p.target);}
    });
    $("#grandTotal").textContent=fmt(total);
    $("#potCount").textContent=state.pots.length;
    $("#grandTarget").textContent=fmt(targetTotal);
    const remainAll=Math.max(0,targetTotal-toward);
    $("#grandPct").textContent=(targetTotal>0?Math.floor(toward/targetTotal*100):0)+"%";
    $("#grandBar").style.width=(targetTotal>0?Math.min(100,toward/targetTotal*100):0)+"%";
    $("#grandSub").textContent=!state.pots.length?t("sub_empty")
      :targetTotal>0?(remainAll>0?tf("sub_toward",fmt(remainAll)):t("sub_all_done"))
      :t("sub_track");

    renderChart();

    const grid=$("#potGrid");grid.innerHTML="";
    if(!state.pots.length){
      grid.innerHTML='<div class="empty"><div class="empty-badge"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></div><b>'+esc(t("empty_title"))+'</b><p>'+esc(t("empty_body"))+'</p><button class="btn btn-primary" id="emptyAdd">'+esc(t("empty_btn"))+'</button></div>';
      const ea=$("#emptyAdd");if(ea)ea.onclick=()=>openPot(null);
      return;
    }
    const isDone=p=>p.target>0&&potBalance(p)>=p.target;
    function potCardEl(p){
      const bal=potBalance(p);
      const hasTarget=p.target>0;
      const ppct=hasTarget?Math.min(100,Math.max(0,bal)/p.target*100):0;
      const done=hasTarget&&bal>=p.target;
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
          ${hasTarget?`<span class="pot-pctchip">${Math.floor(ppct)}%</span>`:""}
        </div>
        <div>
          <div class="pot-amt tnum">${fmt(bal)}</div>
          <div class="pot-target tnum">${hasTarget?esc(tf("from_target",fmt(p.target))):esc(t("no_target"))}</div>
        </div>
        ${hasTarget?`<div class="pbar"><span style="width:${ppct}%"></span></div>`:""}
        ${done
          ?'<span class="pot-done-tag"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>'+esc(t("done_tag"))+'</span>'
          :deadlineInfo(p,bal,done)}
        ${done?"":`<div class="quick">
          <button data-quick="${p.id}" data-amt="50000">${esc(t("q50"))}</button>
          <button data-quick="${p.id}" data-amt="100000">${esc(t("q100"))}</button>
          <button data-quick="${p.id}" data-amt="200000">${esc(t("q200"))}</button>
        </div>`}
        ${done
          ?`<div class="pot-actions"><button class="btn btn-ghost btn-sm" data-edit="${p.id}" style="width:100%;justify-content:center">${esc(t("act_manage"))}</button></div>`
          :`<div class="pot-actions">
          <button class="btn btn-ghost btn-sm" data-tx="${p.id}">${esc(t("act_record"))}</button>
          <button class="btn btn-ghost btn-sm" data-edit="${p.id}">${esc(t("act_edit"))}</button>
        </div>`}`;
      return el;
    }
    function sectionHead(label,n){
      const h=document.createElement("div");
      h.className="pot-section";
      h.innerHTML=`<span>${esc(label)}</span><span class="pot-section-n">${n}</span>`;
      return h;
    }
    const proses=state.pots.filter(p=>!isDone(p));
    const selesai=state.pots.filter(isDone);
    if(proses.length&&selesai.length)grid.appendChild(sectionHead(t("sec_progress"),proses.length));
    proses.forEach(p=>grid.appendChild(potCardEl(p)));
    if(selesai.length){
      grid.appendChild(sectionHead(t("sec_done"),selesai.length));
      selesai.forEach(p=>grid.appendChild(potCardEl(p)));
    }
  }

  // instant deposit from quick chips (dengan Urungkan)
  function quickAdd(id,amt){
    const p=state.pots.find(x=>x.id===id);if(!p||!amt)return;
    const before=potBalance(p);
    const d=new Date();
    const date=d.toLocaleDateString(dloc(),{day:"numeric",month:"short",year:"numeric"})+" "+d.toLocaleTimeString(dloc(),{hour:"2-digit",minute:"2-digit"});
    const tx={id:genId(),type:"in",amount:amt,note:"",date,ts:Date.now()};
    p.tx.push(tx);
    const after=potBalance(p);
    save();render();
    const reached=p.target>0&&before<p.target&&after>=p.target;
    if(reached)celebrate(p.name);
    else toast(tf("toast_quick",fmt(amt)),t("undo"),()=>undoTx(id,tx.id));
    onTx(p,"in",amt,after,reached);
  }
  function undoTx(potId,txId){
    const p=state.pots.find(x=>x.id===potId);if(!p)return;
    p.tx=p.tx.filter(t=>t.id!==txId);
    state.deleted.tx[txId]=Date.now();
    cancelQueuedMail(p.name,"in");
    save();render();toast(t("toast_undone"));
  }

  // ---------- timestamps (untuk grafik) ----------
  function ensureTs(){
    let n=0;state.pots.forEach(p=>(p.tx||[]).forEach(t=>{if(!t.ts)n++;}));
    if(!n)return;
    let base=Date.now()-n*60000;
    state.pots.forEach(p=>(p.tx||[]).forEach(t=>{if(!t.ts){t.ts=base;base+=60000;}}));
  }

  // ---------- target tanggal + saran nabung ----------
  function deadlineInfo(p,bal,done){
    if(!p.deadline||!p.target||done)return "";
    const remain=p.target-bal;
    if(remain<=0)return "";
    const end=new Date(p.deadline+"T23:59:59");
    if(isNaN(end))return "";
    const dateStr=end.toLocaleDateString(dloc(),{day:"numeric",month:"short",year:"numeric"});
    const msLeft=end-new Date();
    if(msLeft<=0)return '<div class="pot-deadline over">'+tf("dl_over",esc(dateStr),esc(fmt(remain)))+'</div>';
    const weeks=Math.max(1,Math.ceil(msLeft/(7*24*3600*1000)));
    const perWeek=Math.ceil(remain/weeks/1000)*1000;
    return '<div class="pot-deadline">'+tf("dl_week",esc(dateStr),esc(fmt(perWeek)))+'</div>';
  }

  // ---------- grafik perkembangan ----------
  function renderChart(){
    const card=$("#chartCard"),box=$("#chart");
    let evs=[];
    state.pots.forEach(p=>(p.tx||[]).forEach(t=>{if(t.ts)evs.push({ts:t.ts,d:(t.type==="in"?t.amount:-t.amount)});}));
    evs.sort((a,b)=>a.ts-b.ts);
    if(evs.length<2){card.hidden=true;box.innerHTML="";return;}
    card.hidden=false;
    let cum=0;const pts=evs.map(e=>({ts:e.ts,v:(cum+=e.d)}));
    // Lebar mengikuti kontainer biar grafik terisi penuh (tak ada ruang kosong di laptop/HP)
    const H=182,W=Math.max(280,Math.round(box.clientWidth||340));
    const pL=10,pR=12,pT=26,pB=24,base=(H-pB).toFixed(1);
    const minT=pts[0].ts,maxT=pts[pts.length-1].ts;
    const maxV=Math.max.apply(null,pts.map(p=>p.v).concat(1));
    const curV=pts[pts.length-1].v;
    const X=t=>pL+(maxT===minT?0.5:(t-minT)/(maxT-minT))*(W-pL-pR);
    const Y=v=>pT+(1-(maxV?Math.max(0,v)/maxV:0))*(H-pT-pB);
    const line="M"+X(pts[0].ts).toFixed(1)+" "+Y(pts[0].v).toFixed(1)
      +pts.slice(1).map(p=>" L"+X(p.ts).toFixed(1)+" "+Y(p.v).toFixed(1)).join("");
    const area="M"+X(pts[0].ts).toFixed(1)+" "+base
      +pts.map(p=>" L"+X(p.ts).toFixed(1)+" "+Y(p.v).toFixed(1)).join("")
      +" L"+X(maxT).toFixed(1)+" "+base+" Z";
    const fmtD=ts=>new Date(ts).toLocaleDateString(dloc(),{day:"numeric",month:"short"});
    const topY=pT,dotX=X(maxT).toFixed(1),dotY=Y(curV).toFixed(1);
    box.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" role="img" aria-label="'+esc(t("chart_title"))+'">'
      +'<line class="chart-grid" x1="'+pL+'" y1="'+topY+'" x2="'+(W-pR)+'" y2="'+topY+'"/>'
      +'<line class="chart-grid" x1="'+pL+'" y1="'+base+'" x2="'+(W-pR)+'" y2="'+base+'"/>'
      +'<path class="chart-area" d="'+area+'"/>'
      +'<path class="chart-line" vector-effect="non-scaling-stroke" d="'+line+'"/>'
      +'<circle class="chart-dot" r="3.6" cx="'+dotX+'" cy="'+dotY+'"/>'
      +'<text class="chart-lbl" x="'+pL+'" y="'+(topY-9)+'">'+esc(fmt(maxV))+'</text>'
      +'<text class="chart-val" x="'+(W-pR)+'" y="'+Math.max(14,(+dotY-10)).toFixed(0)+'" text-anchor="end">'+esc(fmt(curV))+'</text>'
      +'<text class="chart-lbl" x="'+pL+'" y="'+(H-7)+'">'+fmtD(minT)+'</text>'
      +'<text class="chart-lbl" x="'+(W-pR)+'" y="'+(H-7)+'" text-anchor="end">'+fmtD(maxT)+'</text>'
      +'</svg>';
  }
  let chartRT;addEventListener("resize",()=>{clearTimeout(chartRT);chartRT=setTimeout(()=>{if(user&&!$("#app").hidden)renderChart();},200);});

  // ---------- animasi target tercapai ----------
  let celT;
  function celebrate(name){
    $("#celMsg").textContent=tf("cel_msg",name);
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

  // ---------- modal infra + jebakan fokus (aksesibilitas keyboard) ----------
  let lastFocus=null;
  function open(id){lastFocus=document.activeElement;$("#"+id).classList.add("open");}
  function close(id){$("#"+id).classList.remove("open");if(lastFocus&&lastFocus.focus){try{lastFocus.focus();}catch(e){}}}
  $$("[data-close]").forEach(b=>b.onclick=()=>close(b.closest(".scrim").id));
  $$(".scrim").forEach(s=>s.addEventListener("click",e=>{if(e.target===s)close(s.id);}));
  addEventListener("keydown",e=>{
    const openScrim=document.querySelector(".scrim.open");
    if(!openScrim)return;
    if(e.key==="Escape"){close(openScrim.id);return;}
    if(e.key==="Tab"){
      const f=openScrim.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])');
      const list=Array.prototype.filter.call(f,el=>!el.disabled&&el.offsetParent!==null);
      if(!list.length)return;
      const first=list[0],last=list[list.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
  });

  // ---------- error inline di dekat kolom ----------
  function fieldErr(sel,msg){
    const inp=$(sel);if(!inp)return;
    const host=inp.closest(".fld")||inp.parentNode;
    let e=host.querySelector(".fld-err");
    if(!msg){if(e)e.remove();return;}
    if(!e){e=document.createElement("div");e.className="fld-err";host.appendChild(e);}
    e.textContent=msg;inp.focus();
  }

  // ---------- pot modal ----------
  let editId=null,editOrigDeadline="",potColor=PALETTE[0];
  function renderSwatches(sel){
    potColor=sel;
    $("#fColor").innerHTML=PALETTE.map(c=>`<button type="button" data-c="${c}" aria-pressed="${c===sel}" style="background:${c}" aria-label="warna"></button>`).join("");
  }
  $("#fColor").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;renderSwatches(b.dataset.c);});
  function openPot(id){
    editId=id||null;
    const p=id?state.pots.find(x=>x.id===id):null;
    $("#potTitle").textContent=p?(p.target>0&&potBalance(p)>=p.target?t("pot_title_manage"):t("pot_title_edit")):t("pot_title_new");
    $("#fName").value=p?p.name:"";
    $("#fTarget").value=p&&p.target?p.target.toLocaleString("id-ID"):"";
    $("#fAccount").value=p?p.account:"GoPay";
    $("#fDeadline").min=todayStr();
    $("#fDeadline").value=p&&p.deadline?p.deadline:"";
    editOrigDeadline=p?(p.deadline||""):"";
    renderSwatches((p&&p.color)||PALETTE[state.pots.length%PALETTE.length]);
    fieldErr("#fName","");fieldErr("#fTarget","");fieldErr("#fDeadline","");
    $("#delZone").innerHTML=id?((potBalance(p)>0?'<button class="btn btn-ghost btn-sm" id="withdrawPot" style="width:100%;justify-content:center;margin-bottom:10px">'+esc(t("withdraw_money"))+'</button>':"")+'<button class="btn btn-danger btn-sm" id="delPot" style="width:100%;justify-content:center;margin-bottom:10px">'+esc(t("del_pot"))+'</button>'):"";
    if(id){$("#delPot").onclick=()=>askDelete(id);const w=$("#withdrawPot");if(w)w.onclick=()=>{close("potScrim");openTx(id,"out");};}
    open("potScrim");
    setTimeout(()=>$("#fName").focus(),120);
  }
  function askDelete(id){
    $("#delZone").innerHTML='<div class="del-confirm">'+esc(t("del_confirm"))+'<div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-ghost btn-sm" id="delNo" style="flex:1;justify-content:center">'+esc(t("cancel"))+'</button><button class="btn btn-danger btn-sm" id="delYes" style="flex:1;justify-content:center">'+esc(t("del_yes"))+'</button></div></div>';
    $("#delNo").onclick=()=>openPot(id);
    $("#delYes").onclick=()=>{state.deleted.pots[id]=Date.now();state.pots=state.pots.filter(x=>x.id!==id);save();render();close("potScrim");toast(t("pot_deleted"));};
  }
  $("#addPotBtn").onclick=()=>openPot(null);
  function doSavePot(){
    const name=$("#fName").value.trim();
    if(!name){fieldErr("#fName",t("err_name"));return;}
    const target=digits($("#fTarget").value);
    const account=$("#fAccount").value;
    const deadline=$("#fDeadline").value||"";
    if(deadline&&deadline<todayStr()&&deadline!==editOrigDeadline){fieldErr("#fDeadline",t("err_date_past"));return;}
    if(editId){
      const p=state.pots.find(x=>x.id===editId);
      p.name=name;p.target=target;p.account=account;p.deadline=deadline;p.color=potColor;
    }else{
      state.pots.push({id:genId(),name,target,account,deadline,color:potColor,tx:[]});
    }
    save();render();close("potScrim");toast(editId?t("toast_saved"):t("toast_pot_added"));
  }
  $("#savePot").onclick=doSavePot;
  ["#fName","#fTarget"].forEach(sel=>$(sel).addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();doSavePot();}}));

  // ---------- tx modal ----------
  let txPotId=null,txType="in";
  function openTx(id,mode){
    txPotId=id;
    const p=state.pots.find(x=>x.id===id);
    const doneNow=p.target>0&&potBalance(p)>=p.target;
    const lockOut=doneNow; // hanya kunci "ambil saja" kalau tabungan memang sudah tercapai
    txType=(mode==="out"||lockOut)?"out":"in";
    $("#txTitle").textContent=p.name;
    $("#txDesc").textContent=lockOut?tf("tx_desc_done",fmt(potBalance(p))):tf("tx_desc",fmt(potBalance(p)),p.account);
    $("#fAmount").value=lockOut?potBalance(p).toLocaleString(dloc()):"";$("#fNote").value="";
    fieldErr("#fAmount","");
    $$("#txSeg button").forEach(b=>{b.setAttribute("aria-pressed",b.dataset.type===txType);b.style.display=(lockOut&&b.dataset.type==="in")?"none":"";});
    renderTxList(p);
    open("txScrim");
    setTimeout(()=>$("#fAmount").focus(),120);
  }
  $$("#txSeg button").forEach(b=>b.onclick=()=>{txType=b.dataset.type;$$("#txSeg button").forEach(x=>x.setAttribute("aria-pressed",x===b));fieldErr("#fAmount","");});
  function renderTxList(p){
    const l=$("#txList");
    if(!p.tx.length){l.innerHTML='<div class="tx-empty">'+esc(t("tx_empty"))+'</div>';return;}
    l.innerHTML=p.tx.slice().reverse().map(tx=>`
      <div class="tx">
        <div class="tx-ic ${tx.type==="in"?"in":"out"}">${tx.type==="in"?"+":"\u2212"}</div>
        <div class="tx-main"><b>${tx.note?esc(tx.note):(tx.type==="in"?esc(t("tx_in")):esc(t("tx_out")))}</b><span>${esc(tx.date)}</span></div>
        <div class="tx-amt ${tx.type==="in"?"in":"out"}">${tx.type==="in"?"+":"\u2212"}${fmt(tx.amount)}</div>
        <button class="tx-del" data-del="${tx.id}" aria-label="${esc(t("tx_del"))}" title="${esc(t("tx_del"))}">&times;</button>
      </div>`).join("");
  }
  function txDescFor(p){const bal=potBalance(p);return (p.target>0&&bal>=p.target)?tf("tx_desc_done",fmt(bal)):tf("tx_desc",fmt(bal),p.account);}
  $("#txList").addEventListener("click",e=>{
    const b=e.target.closest("[data-del]");if(!b)return;
    const p=state.pots.find(x=>x.id===txPotId);if(!p)return;
    const idx=p.tx.findIndex(t=>t.id===b.dataset.del);if(idx<0)return;
    const removed=p.tx[idx];
    const balAfter=potBalance(p)-(removed.type==="in"?removed.amount:-removed.amount);
    if(balAfter<0){toast(t("err_del_negative"));return;}
    p.tx.splice(idx,1);
    state.deleted.tx[removed.id]=Date.now();
    save();renderTxList(p);render();
    $("#txDesc").textContent=txDescFor(p);
    toast(t("tx_del"),t("undo"),()=>{
      const pp=state.pots.find(x=>x.id===txPotId);if(!pp)return;
      delete state.deleted.tx[removed.id];
      pp.tx.splice(Math.min(idx,pp.tx.length),0,removed);
      save();renderTxList(pp);render();
      $("#txDesc").textContent=txDescFor(pp);
      toast(t("toast_undone"));
    });
  });
  function doSaveTx(){
    const amt=digits($("#fAmount").value);
    if(!amt){fieldErr("#fAmount",t("err_amount"));return;}
    const p=state.pots.find(x=>x.id===txPotId);
    if(txType==="out"&&amt>potBalance(p)){fieldErr("#fAmount",tf("err_over",fmt(potBalance(p))));return;}
    maybeAskNotif();
    const before=potBalance(p);
    const wasDone=p.target>0&&before>=p.target; // tabungan sudah tercapai sebelum diambil?
    const d=new Date();
    const date=d.toLocaleDateString(dloc(),{day:"numeric",month:"short",year:"numeric"})+" "+d.toLocaleTimeString(dloc(),{hour:"2-digit",minute:"2-digit"});
    p.tx.push({id:genId(),type:txType,amount:amt,note:$("#fNote").value.trim(),date,ts:Date.now()});
    const after=potBalance(p);
    $("#fAmount").value="";$("#fNote").value="";
    // Sudah tercapai lalu uang diambil sampai habis -> tutup (hapus) tabungan, jangan balik ke "Belum tercapai"
    if(txType==="out"&&wasDone&&after<=0){
      const idx=state.pots.findIndex(x=>x.id===p.id);
      state.deleted.pots[p.id]=Date.now();
      state.pots=state.pots.filter(x=>x.id!==p.id);
      save();render();close("txScrim");
      onTx(p,"out",amt,after,false);
      toast(tf("pot_closed",p.name),t("undo"),()=>{
        delete state.deleted.pots[p.id];
        state.pots.splice(Math.min(idx,state.pots.length),0,p);
        save();render();toast(t("toast_undone"));
      });
      return;
    }
    save();render();renderTxList(p);
    $("#txDesc").textContent=txDescFor(p);
    const reached=p.target>0&&before<p.target&&after>=p.target;
    if(reached){close("txScrim");celebrate(p.name);}
    else{toast(txType==="in"?t("toast_in"):t("toast_out"));}
    onTx(p,txType,amt,after,reached);
  }
  $("#saveTx").onclick=doSaveTx;
  ["#fAmount","#fNote"].forEach(sel=>$(sel).addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();doSaveTx();}}));

  // ---------- settings ----------
  $("#settingsBtn").onclick=()=>{$("#fEmail").value=user?user.email:"";$("#fProfileName").value=state.profileName||"";open("setScrim");};
  // Notifikasi pop-up & email transaksi jalan di belakang layar (tanpa tombol di UI).
  $("#fProfileName").addEventListener("input",()=>{state.profileName=$("#fProfileName").value.trim();$("#heroGreet").textContent=greeting();save();});
  $("#logoutBtn").onclick=async()=>{const uid=user&&user.id;await flushSave();await sb.auth.signOut();if(uid){try{localStorage.removeItem(cacheKey(uid));}catch(e){}}close("setScrim");};
  $("#wipeBtn").onclick=()=>{
    const b=$("#wipeBtn");
    if(b.dataset.sure){
      const del=state.deleted;state.pots.forEach(p=>{del.pots[p.id]=Date.now();});
      state={pots:[],profileName:state.profileName||"",updatedAt:Date.now(),deleted:del};save();render();close("setScrim");toast(t("wipe_done"));
      delete b.dataset.sure;b.textContent=t("wipe_btn");
    }else{
      b.dataset.sure="1";b.textContent=t("wipe_confirm");
      setTimeout(()=>{if(b){delete b.dataset.sure;b.textContent=t("wipe_btn");}},3000);
    }
  };

  // ---------- language switch ----------
  $$(".js-lang").forEach(b=>b.onclick=()=>setLang(lang==="id"?"en":"id"));

  // ---------- grid delegation ----------
  $("#potGrid").addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    if(b.dataset.quick)quickAdd(b.dataset.quick,digits(b.dataset.amt));
    else if(b.dataset.tx)openTx(b.dataset.tx);
    else if(b.dataset.edit)openPot(b.dataset.edit);
  });

  // ---------- toast (dengan aksi opsional, mis. Urungkan) ----------
  let toastT;
  function toast(msg,actLabel,actFn){
    const el=$("#toast");el.innerHTML="";
    const s=document.createElement("span");s.textContent=msg;el.appendChild(s);
    if(actLabel&&actFn){
      const b=document.createElement("button");b.className="toast-act";b.type="button";b.textContent=actLabel;
      b.onclick=()=>{el.classList.remove("show");clearTimeout(toastT);try{actFn();}catch(e){}};
      el.appendChild(b);
    }
    el.classList.add("show");clearTimeout(toastT);
    toastT=setTimeout(()=>el.classList.remove("show"),actLabel?4500:2200);
  }

  // ---------- live format ----------
  liveFormat($("#fTarget"));liveFormat($("#fAmount"));
  applyLang();
  applyTheme();

  // ---------- auth boot ----------
  sb.auth.onAuthStateChange((event,session)=>{
    if(event==="PASSWORD_RECOVERY"){
      user=session?session.user:null;recovering=true;
      showAuth();setAuthMode("recovery");return;
    }
    if(event==="USER_UPDATED"){user=session?session.user:null;return;}
    user=session?session.user:null;
    cloudLoaded=false;dirty=false;
    if(user){if(recovering)return;showApp();loadData();}
    else{recovering=false;state=emptyState();$$(".scrim.open").forEach(s=>s.classList.remove("open"));setAuthMode("login");showAuth();$("#authPass").value="";}
  });
  (async()=>{
    const {data}=await sb.auth.getSession();
    user=data.session?data.session.user:null;
    if(user){if(recovering)return;showApp();loadData();}
    else{
      showAuth();
      if(emailLinkError&&!recovering){setAuthMode("login");authMsg(t("auth_link_error"));try{history.replaceState(null,"",location.pathname+location.search);}catch(e){}}
    }
  })();
})();
