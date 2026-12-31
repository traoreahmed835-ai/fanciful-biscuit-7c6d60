const FR = {
"لوحة التحكم":"Tableau de bord","المدرسة والطلاب":"École et élèves",
"الحضور والغياب":"Présence et absence","القرآن والحفظ":"Coran et mémorisation",
"الرسوم والمدفوعات":"Frais et paiements","التقارير":"Rapports","الإعدادات":"Paramètres",
"تسجيل الخروج":"Déconnexion","تسجيل الدخول":"Connexion","دخول":"Se connecter",
"البريد الإلكتروني":"E-mail","كلمة المرور":"Mot de passe",
"إجمالي الطلاب":"Total des élèves","الطلاب":"Élèves","المعلمون":"Enseignants",
"الفصول":"Classes","الحضور اليوم":"Présence du jour","المدفوعات":"Paiements",
"إضافة طالب":"Ajouter un élève","تسجيل طالب":"Inscrire un élève","طالب جديد":"Nouvel élève",
"الاسم الكامل":"Nom complet","الاسم":"Nom","رقم التسجيل":"Matricule","الفصل":"Classe",
"الحالة":"Statut","إجراءات":"Actions","تعديل":"Modifier","حذف":"Supprimer",
"حفظ":"Enregistrer","إلغاء":"Annuler","بحث":"Rechercher","ابحث":"Rechercher",
"تاريخ الميلاد":"Date de naissance","الجنس":"Sexe","ذكر":"Garçon","أنثى":"Fille",
"ولي الأمر":"Parent / Tuteur","الهاتف":"Téléphone","العنوان":"Adresse",
"تاريخ التسجيل":"Date d'inscription","نشط":"Actif","محوّل":"Transféré","محول":"Transféré",
"حاضر":"Présent","غائب":"Absent","متأخر":"En retard","اليوم":"Aujourd'hui",
"المبلغ":"Montant","التاريخ":"Date","الشهر":"Mois","السنة":"Année",
"مدفوع":"Payé","غير مدفوع":"Non payé","المتبقي":"Reste","الإجمالي":"Total",
"السورة":"Sourate","الآية":"Verset","الحفظ":"Mémorisation","المراجعة":"Révision",
"التقدير":"Appréciation","ممتاز":"Excellent","جيد جدا":"Très bien","جيد":"Bien",
"مرحبا":"Bienvenue","نظام إدارة":"Système de gestion","المدرسة":"École",
"لا توجد بيانات":"Aucune donnée","جاري التحميل":"Chargement","تأكيد":"Confirmer",
"إغلاق":"Fermer","طباعة":"Imprimer","تصدير":"Exporter","إضافة":"Ajouter",
"جديد":"Nouveau","الكل":"Tous","اختر":"Choisir","ملاحظات":"Remarques"
};
const lang = localStorage.getItem("lang") || "ar";
function tr(t){
  let s = t.trim();
  if(FR[s]) return t.replace(s, FR[s]);
  for(const k of Object.keys(FR).sort((a,b)=>b.length-a.length)){
    if(s.includes(k)) s = s.split(k).join(FR[k]);
  }
  return s;
}
function translate(){
  if(lang !== "fr") return;
  document.documentElement.lang = "fr";
  document.documentElement.dir = "ltr";
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; while(n = w.nextNode()){
    if(n.parentElement && n.parentElement.id === "langBtn") continue;
    const v = tr(n.nodeValue);
    if(v !== n.nodeValue) n.nodeValue = v;
  }
  document.querySelectorAll("[placeholder]").forEach(e=>{
    e.placeholder = tr(e.placeholder);
  });
}
window.addEventListener("load", ()=>{
  const b = document.createElement("button");
  b.id = "langBtn";
  b.textContent = lang === "fr" ? "العربية" : "Français";
  b.style.cssText = "position:fixed;bottom:16px;left:16px;z-index:99999;background:#0f766e;color:#fff;border:none;padding:10px 18px;border-radius:999px;font-size:15px;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.3)";
  b.onclick = ()=>{
    localStorage.setItem("lang", lang === "fr" ? "ar" : "fr");
    location.reload();
  };
  document.body.appendChild(b);
  translate();
  let t;
  new MutationObserver(()=>{ clearTimeout(t); t = setTimeout(translate, 300); })
    .observe(document.body, {childList:true, subtree:true});
});
