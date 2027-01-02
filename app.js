import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const $=s=>document.querySelector(s), cfg=window.APP_CONFIG||{};
const configured=Boolean(cfg.supabaseUrl&&cfg.supabaseAnonKey);
const db=configured?createClient(cfg.supabaseUrl,cfg.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
let user=null,profile=null,page='dashboard',cache={students:[],circles:[],classes:[]};
const names={dashboard:'لوحة التحكم',school:'المدرسة والطلاب',attendance:'الحضور والغياب',quran:'تحفيظ القرآن',points:'النقاط والسلوك',circles:'الحلقات والمعلمون',finance:'الإدارة المالية',salaries:'الرواتب والإيصالات',reports:'التقارير والطباعة',users:'المستخدمون والصلاحيات',settings:'إعدادات النظام'};
const surahs=['الفاتحة','البقرة','آل عمران','النساء','المائدة','الأنعام','الأعراف','الأنفال','التوبة','يونس','هود','يوسف','الرعد','إبراهيم','الحجر','النحل','الإسراء','الكهف','مريم','طه','الأنبياء','الحج','المؤمنون','النور','الفرقان','الشعراء','النمل','القصص','العنكبوت','الروم','لقمان','السجدة','الأحزاب','سبأ','فاطر','يس','الصافات','ص','الزمر','غافر','فصلت','الشورى','الزخرف','الدخان','الجاثية','الأحقاف','محمد','الفتح','الحجرات','ق','الذاريات','الطور','النجم','القمر','الرحمن','الواقعة','الحديد','المجادلة','الحشر','الممتحنة','الصف','الجمعة','المنافقون','التغابن','الطلاق','التحريم','الملك','القلم','الحاقة','المعارج','نوح','الجن','المزمل','المدثر','القيامة','الإنسان','المرسلات','النبأ','النازعات','عبس','التكوير','الانفطار','المطففين','الانشقاق','البروج','الطارق','الأعلى','الغاشية','الفجر','البلد','الشمس','الليل','الضحى','الشرح','التين','العلق','القدر','البينة','الزلزلة','العاديات','القارعة','التكاثر','العصر','الهمزة','الفيل','قريش','الماعون','الكوثر','الكافرون','النصر','المسد','الإخلاص','الفلق','الناس'];
const roleNames={director:'المدير',teacher:'المعلم / المحفظ',accountant:'المحاسب'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>new Date().toISOString().slice(0,10), money=n=>new Intl.NumberFormat('fr-FR').format(Number(n||0))+' FCFA';
const matricule=x=>x.matricule||x.student_code||'—';
function notify(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3200)}
function setConn(ok,msg){$('#connectionDot').classList.toggle('online',ok);$('#connectionText').textContent=msg}
function can(...roles){return roles.includes(profile?.role)}
function loginView(msg=''){ $('#appView').classList.add('hidden');$('#loginView').classList.remove('hidden');$('#loginMessage').textContent=msg; }
async function getProfile(u){const {data,error}=await db.from('profiles').select('id,full_name,role,active').eq('id',u.id).single();if(error)throw error;if(!data.active)throw Error('الحساب غير مفعل. راجع المدير.');return data}
function appView(){ $('#loginView').classList.add('hidden');$('#appView').classList.remove('hidden');$('#roleLabel').textContent=roleNames[profile.role]||'مستخدم';$('#todayLabel').textContent=new Intl.DateTimeFormat('ar',{dateStyle:'full'}).format(new Date());document.querySelectorAll('[data-roles]').forEach(e=>e.classList.toggle('hidden',!e.dataset.roles.split(',').includes(profile.role)));go('dashboard'); }
$('#loginForm').addEventListener('submit',async e=>{e.preventDefault();if(!db){$('#loginMessage').textContent='لم يتم إعداد Supabase بعد. أكمل config.js ثم أعد تحميل الصفحة.';return}const b=e.submitter;b.disabled=true;b.textContent='جارٍ التحقق...';try{let username=$('#email').value.trim().toLowerCase();const email=username.includes('@')?username:username+'@madjmou.com';const {data,error}=await db.auth.signInWithPassword({email,password:$('#password').value});if(error)throw Error('اسم المستخدم أو كلمة المرور غير صحيحة');user=data.user;profile=await getProfile(user);setConn(true,'متصل بقاعدة البيانات');appView()}catch(err){$('#loginMessage').textContent=err.message||'تعذر تسجيل الدخول';if(db)await db.auth.signOut()}finally{b.disabled=false;b.textContent='دخول إلى النظام'}});
$('#logoutBtn').addEventListener('click',async()=>{if(db)await db.auth.signOut();user=null;profile=null;loginView()});$('#menuToggle').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));
$('#mainNav').addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b){go(b.dataset.page);$('#sidebar').classList.remove('open')}});
$('#pageContent').addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b)go(b.dataset.page);const a=e.target.closest('[data-action]');if(a)action(a.dataset.action,a.dataset.id)});
function go(p){page=p;$('#pageTitle').textContent=names[p]||'النظام';document.querySelectorAll('.nav-item').forEach(n=>n.classList.toggle('active',n.dataset.page===p));render().catch(err=>notify(err.message))}
async function rows(table,cols='*',limit=100){const {data,error}=await db.from(table).select(cols).order('created_at',{ascending:false}).limit(limit);if(error)throw error;return data||[]}
function heading(title,desc,btn=''){return `<div class="page-intro"><p class="eyebrow">إدارة المركز</p><h1>${title}</h1><p class="muted">${desc}</p>${btn}</div>`}
function btn(label,action,cls='primary'){return `<button class="btn ${cls}" data-action="${action}">${label}</button>`}
function table(headers,body){return `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${body||`<tr><td colspan="${headers.length}" class="empty-cell">لا توجد بيانات مسجلة.</td></tr>`}</tbody></table></div>`}
function modal(title,fields,submit='save-record'){return `<div class="modal-backdrop" id="modal"><form class="modal-card" id="recordForm"><div class="modal-head"><h2>${title}</h2><button type="button" class="icon-btn" data-action="close-modal">×</button></div><div class="form-grid">${fields}</div><div class="modal-actions"><button type="button" class="btn secondary" data-action="close-modal">إلغاء</button><button class="btn primary" type="submit">حفظ البيانات</button></div><p id="modalError" class="form-message"></p></form></div>`}
function field(label,name,type='text',required=false,opts=null){let input=opts?`<select name="${name}" ${required?'required':''}>${opts.map(o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select>`:`<input name="${name}" type="${type}" ${required?'required':''}>`;return `<label>${label}${input}</label>`}
async function render(){const c=$('#pageContent');if(!db){c.innerHTML=heading(names[page],'يجب ربط قاعدة البيانات السحابية أولاً.')+`<article class="panel empty-panel"><h2>الإعداد السحابي غير مكتمل</h2><p>أدخل Project URL و anon public key في config.js، ثم نفّذ schema.sql في Supabase.</p></article>`;return}
if(page==='dashboard'){const [s,cir,pay]=await Promise.all([rows('students','id,section,status',500),rows('circles','id,active',300),can('director','accountant')?rows('payments','amount_paid',500):Promise.resolve([])]);const school=s.filter(x=>x.section==='school'&&x.status==='active').length,quran=s.filter(x=>x.section==='quran'&&x.status==='active').length; c.innerHTML=`<section class="welcome-row"><div><p class="eyebrow">مرحباً ${esc(profile.full_name)}</p><h1>إدارة مركز مجمع الخير</h1><p class="muted">منصة موحدة للتعليم الأساسي وتحفيظ القرآن.</p></div><div class="welcome-seal">۞<small>العلم<br>والقرآن</small></div></section><section class="stat-grid">${stat('♙','طلاب المدرسة',school)}${stat('۞','طلاب التحفيظ',quran)}${stat('◉','الحلقات النشطة',cir.filter(x=>x.active).length)}${stat('₣','إجمالي الدفعات المسجلة',money(pay.reduce((a,x)=>a+Number(x.amount_paid),0)))}</section><section class="panel"><h3>الوصول السريع</h3><div class="quick-grid">${quick('♙','تسجيل طالب','school')}${quick('✓','الحضور','attendance')}${quick('۞','متابعة الحفظ','quran')}${quick('★','النقاط والسلوك','points')}${quick('₣','المالية','finance')}</div></section>`;return}
if(page==='school'){const data=await rows('students','*,classes(name),circles(name)',500);cache.students=data;c.innerHTML=heading(names[page],'تسجيل طلاب المدرسة والتحفيظ، والبحث بالاسم أو matricule أو الهاتف.',btn('＋ تسجيل طالب','new-student'))+`<div class="toolbar"><input id="searchBox" placeholder="ابحث بالاسم أو matricule أو الهاتف..."><select id="sectionFilter"><option value="">كل الأقسام</option><option value="school">المدرسة</option><option value="quran">التحفيظ</option></select></div>`+table(['matricule','اسم الطالب','القسم','ولي الأمر','الهاتف','QR ولي الأمر','الحالة','إجراء'],data.map(x=>`<tr><td>${esc(matricule(x))}</td><td>${esc(x.full_name)}</td><td>${x.section==='school'?'المدرسة':'التحفيظ'}</td><td>${esc(x.guardian_name||'—')}</td><td>${esc(x.guardian_phone||'—')}</td><td>${x.qr_token?`<button class="text-btn" data-action="show-qr" data-id="${x.id}">عرض QR</button>`:'—'}</td><td>${esc(x.status)}</td><td><button class="text-btn" data-action="edit-student" data-id="${x.id}">تعديل</button> <button class="text-btn" data-action="delete-student" data-id="${x.id}">حذف</button>${can('director')?` <button class="text-btn danger" data-action="delete-student" data-id="${x.id}">حذف</button>`:''}</td></tr>`).join(''));$('#searchBox').addEventListener('input',filterStudents);$('#sectionFilter').addEventListener('change',filterStudents);return}
if(page==='points'){const [students,pts]=await Promise.all([db.from('students').select('id,full_name,matricule,student_code').eq('status','active').limit(500),rows('student_points','*,students(full_name,matricule)',500)]);if(students.error)throw students.error;cache.pointStudents=students.data;const totals={};pts.forEach(x=>totals[x.student_id]=(totals[x.student_id]||0)+Number(x.points||0));c.innerHTML=heading(names[page],'نقاط السلوك والحفظ والاجتهاد. النقاط الموجبة مكافأة، والسالبة خصم.',btn('＋ إضافة نقاط','new-points'))+`<section class="panel"><h3>مجموع نقاط كل طالب</h3></section>`+table(['matricule','الطالب','مجموع النقاط'],students.data.map(x=>`<tr><td>${esc(matricule(x))}</td><td>${esc(x.full_name)}</td><td><b>${totals[x.id]||0}</b></td></tr>`).join(''))+`<section class="panel"><h3>سجل النقاط</h3></section>`+table(['التاريخ','الطالب','النقاط','السبب'],pts.map(x=>`<tr><td>${esc(x.point_date||x.created_at?.slice(0,10)||'—')}</td><td>${esc(x.students?.full_name)}</td><td>${Number(x.points)>0?'+':''}${esc(x.points)}</td><td>${esc(x.reason||'—')}</td></tr>`).join(''));return}
if(page==='circles'){const [cir,staff]=await Promise.all([rows('circles'),db.from('profiles').select('id,full_name').eq('active',true)]);if(staff.error)throw staff.error;c.innerHTML=heading(names[page],'إدارة الحلقات والغرف والمعلمين.',btn('＋ إضافة حلقة','new-circle'))+table(['اسم الحلقة','المعلم','الغرفة','الجدول','الحالة'],cir.map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(staff.data.find(y=>y.id===x.teacher_id)?.full_name||'—')}</td><td>${esc(x.room_name||'—')}</td><td>${esc(x.schedule||'—')}</td><td>${x.active?'نشطة':'متوقفة'}</td></tr>`).join(''));cache.staff=staff.data;return}
if(page==='attendance'){const [students,att]=await Promise.all([db.from('students').select('id,full_name,section').eq('status','active').limit(500),rows('attendance','*,students(full_name)',300)]);if(students.error)throw students.error;cache.students=students.data;c.innerHTML=heading(names[page],'تسجيل الحضور والغياب والتأخر والإذن.',btn('＋ تسجيل حضور','new-attendance'))+table(['التاريخ','الطالب','الحالة','ملاحظة'],att.map(x=>`<tr><td>${esc(x.attendance_date)}</td><td>${esc(x.students?.full_name)}</td><td>${statusAr(x.status)}</td><td>${esc(x.note||'—')}</td></tr>`).join(''));return}
if(page==='quran'){const [students,prog]=await Promise.all([db.from('students').select('id,full_name').eq('section','quran').eq('status','active').limit(500),rows('quran_progress','*,students(full_name)',300)]);if(students.error)throw students.error;cache.quranStudents=students.data;c.innerHTML=heading(names[page],'تسجيل الحفظ الجديد والمراجعة مع السورة والآيات والنتيجة.',btn('＋ تسجيل متابعة','new-quran'))+table(['التاريخ','الطالب','السورة','من آية','إلى آية','النوع','النتيجة'],prog.map(x=>`<tr><td>${esc(x.session_date)}</td><td>${esc(x.students?.full_name)}</td><td>${surahs[x.surah_number-1]}</td><td>${x.from_ayah}</td><td>${x.to_ayah}</td><td>${x.progress_type==='revision'?'مراجعة':'حفظ جديد'}</td><td>${resultAr(x.result)}</td></tr>`).join(''));return}
if(page==='finance'){if(!can('director','accountant')){c.innerHTML=heading(names[page],'هذا القسم مخصص للمدير والمحاسب.')+`<article class="panel empty-panel">ليس لديك صلاحية الاطلاع على البيانات المالية.</article>`;return}const [p,students,exp]=await Promise.all([rows('payments','*,students(full_name)',500),db.from('students').select('id,full_name').eq('status','active').limit(500),rows('expenses','*',500).catch(()=>[])]);if(students.error)throw students.error;cache.payStudents=students.data;const income=p.reduce((a,x)=>a+Number(x.amount_paid),0),spent=exp.reduce((a,x)=>a+Number(x.amount||0),0);c.innerHTML=heading(names[page],'الرسوم الشهرية ورسوم التسجيل والمصروفات.',btn('＋ تسجيل دفعة','new-payment')+' '+btn('＋ تسجيل مصروف','new-expense','secondary'))+`<div class="stat-grid">${stat('₣','إجمالي المقبوضات',money(income))}${stat('₣','إجمالي المصروفات',money(spent))}${stat('₣','الباقي',money(income-spent))}</div><section class="panel"><h3>المدفوعات</h3></section>`+table(['الإيصال','التاريخ','الطالب','النوع','الشهر','المستحق','المدفوع','المتبقي'],p.map(x=>`<tr><td>${esc(x.receipt_number)}</td><td>${esc(x.paid_at||'—')}</td><td>${esc(x.students?.full_name)}</td><td>${x.payment_type==='registration'?'رسوم التسجيل':'الرسوم الشهرية'}</td><td>${esc(x.billing_month)}</td><td>${money(x.amount_due)}</td><td>${money(x.amount_paid)}</td><td>${money(Math.max(0,x.amount_due-x.amount_paid))}</td></tr>`).join(''))+`<section class="panel"><h3>المصروفات</h3></section>`+table(['التاريخ','المصروف','الصنف','المبلغ','ملاحظة'],exp.map(x=>`<tr><td>${esc(x.expense_date||x.created_at?.slice(0,10)||'—')}</td><td>${esc(x.title||x.description||'—')}</td><td>${esc(x.category||'—')}</td><td>${money(x.amount)}</td><td>${esc(x.note||'—')}</td></tr>`).join(''));return}
if(page==='salaries'){if(!can('director','accountant')){c.innerHTML=heading(names[page],'هذا القسم مخصص للمدير والمحاسب.')+`<article class="panel empty-panel">ليس لديك صلاحية الاطلاع على الرواتب.</article>`;return}const [p,staff]=await Promise.all([rows('salary_payments','*,profiles(full_name)',300),db.from('profiles').select('id,full_name').eq('active',true)]);if(staff.error)throw staff.error;cache.staff=staff.data;c.innerHTML=heading(names[page],'تسجيل تسليم الرواتب وإيصالاتها.',btn('＋ تسجيل راتب','new-salary'))+table(['الإيصال','الموظف','الشهر','المبلغ','تاريخ التسليم'],p.map(x=>`<tr><td>${esc(x.receipt_number)}</td><td>${esc(x.profiles?.full_name)}</td><td>${esc(x.salary_month)}</td><td>${money(x.amount)}</td><td>${esc(x.paid_at||'—')}</td></tr>`).join(''));return}
if(page==='reports'){c.innerHTML=heading(names[page],'تصدير السجلات المسموح لك بالاطلاع عليها وطباعتها.')+`<article class="panel"><h3>تصدير بيانات الطلاب</h3><p class="muted">ينشئ ملف CSV يمكن فتحه في Excel.</p>${btn('تصدير الطلاب CSV','export-students')}</article>`;return}
if(page==='users'){c.innerHTML=heading(names[page],'إنشاء الحسابات يتم من Supabase Authentication ثم يضاف ملف المستخدم إلى profiles.','')+`<article class="panel"><h3>إدارة حسابات المستخدمين</h3><p>اسم المستخدم يكون مثل director، ويُنشأ في Supabase Auth بالصورة director@madjmou.com، ثم يُضاف سجله في profiles بمعرّف Auth UID وحدد دوره: director أو teacher أو accountant.</p></article>`;return}
if(page==='settings'){c.innerHTML=heading(names[page],'بيانات المركز وإعدادات الاتصال والنسخ الاحتياطي.')+`<article class="panel"><h3>معلومات المركز</h3><p>مركز مجمع الخير لتحفيظ القرآن والتعليم الأساسي</p><p>ملكا / دكار / السنغال</p><p>تأسيس وتطوير البرنامج: سيد الرجال</p><hr><h3>حالة الاتصال</h3><p>${configured?'بيانات Supabase مدخلة في config.js':'لم يتم إدخال بيانات Supabase بعد.'}</p></article>`;return}
}
function stat(i,l,v){return `<article class="stat-card"><div class="stat-icon">${i}</div><div><p>${l}</p><strong>${v}</strong></div></article>`}function quick(i,l,p){return `<button class="quick-link" data-page="${p}"><span>${i}</span><b>${l}</b><small>فتح القسم ←</small></button>`}
function statusAr(s){return ({present:'حاضر',absent:'غائب',late:'متأخر',excused:'بعذر'})[s]||s}function resultAr(s){return ({memorized:'حفظ',not_memorized:'لم يحفظ',needs_revision:'يحتاج مراجعة'})[s]||s}
function filterStudents(){const q=$('#searchBox').value.toLowerCase(),sec=$('#sectionFilter').value;document.querySelectorAll('#pageContent tbody tr').forEach((tr,i)=>{const x=cache.students[i];if(!x)return;tr.hidden=!(x.full_name.toLowerCase().includes(q)||String(matricule(x)).toLowerCase().includes(q)||(x.guardian_phone||'').includes(q))||Boolean(sec&&x.section!==sec)})}
function action(a,id){if(a==='close-modal'){$('#modal')?.remove();return}if(a==='new-student')return studentModal();if(a==='edit-student')return studentModal(cache.students.find(x=>x.id===id));if(a==='delete-student')return deleteStudent(id);if(a==='show-qr')return showQr(cache.students.find(x=>x.id===id));if(a==='new-points')return pointsModal();if(a==='new-expense')return expenseModal();if(a==='new-circle')return circleModal();if(a==='new-attendance')return attendanceModal();if(a==='new-quran')return quranModal();if(a==='new-payment')return paymentModal();if(a==='new-salary')return salaryModal();if(a==='export-students')return exportStudents()}
function mountModal(title,fields,handler){$('#modal')?.remove();$('#pageContent').insertAdjacentHTML('beforeend',modal(title,fields));$('#recordForm').addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;try{await handler(Object.fromEntries(new FormData(e.currentTarget)));$('#modal').remove();notify('تم الحفظ بنجاح');await render()}catch(err){$('#modalError').textContent=err.message||'تعذر الحفظ';b.disabled=false}})}
function showQrOld(x){if(!x)return;const link=location.origin+location.pathname+'?parent='+encodeURIComponent(x.qr_token);$('#modal')?.remove();$('#pageContent').insertAdjacentHTML('beforeend',`<div class="modal-backdrop" id="modal"><div class="modal-card"><div class="modal-head"><h2>QR ولي أمر ${esc(x.full_name)}</h2><button type="button" class="icon-btn" data-action="close-modal">×</button></div><p>matricule: <b>${esc(matricule(x))}</b></p><p style="text-align:center"><img alt="QR" width="220" height="220" src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(link)}"></p><p class="muted" style="word-break:break-all">${esc(link)}</p><div class="modal-actions"><button type="button" class="btn primary" onclick="window.print()">طباعة</button><button type="button" class="btn secondary" data-action="close-modal">إغلاق</button></div></div></div>`)}
function pointsModal(){const s=cache.pointStudents||[];const f=field('الطالب','student_id','',true,s.map(x=>[x.id,matricule(x)+' - '+x.full_name]))+field('النقاط: موجب للمكافأة وسالب للخصم','points','number',true)+field('السبب','reason','text',true)+field('التاريخ','point_date','date',true);mountModal('إضافة نقاط أو خصمها',f,async v=>{v.points=+v.points;v.recorded_by=user.id;const {error}=await db.from('student_points').insert(v);if(error)throw error})}
function expenseModal(){const f=field('اسم المصروف','title','text',true)+field('الصنف','category','',true,[['electricity','الكهرباء'],['water','الماء'],['food','الطعام'],['transport','النقل'],['maintenance','الصيانة'],['supplies','الأدوات'],['other','أخرى']])+field('المبلغ','amount','number',true)+field('التاريخ','expense_date','date',true)+field('ملاحظة','note');mountModal('تسجيل مصروف',f,async v=>{v.amount=+v.amount;v.recorded_by=user.id;const {error}=await db.from('expenses').insert(v);if(error)throw error})}
function studentModalOld(x={}){const f=field('الاسم الكامل','full_name','text',true)+field('رقم الطالب','student_code')+field('القسم','section','',true,[['school','المدرسة'],['quran','التحفيظ']])+field('الجنس','gender','',false,[['male','ذكر'],['female','أنثى']])+field('اسم ولي الأمر','guardian_name')+field('هاتف ولي الأمر','guardian_phone','tel')+field('تاريخ الميلاد','date_of_birth','date')+field('تاريخ التسجيل','enrollment_date','date')+field('الحالة','status','',true,[['active','نشط'],['inactive','غير نشط'],['transferred','منقول']])+`<label class="wide">ملاحظات<textarea name="notes"></textarea></label>`;mountModal(x.id?'تعديل بيانات الطالب':'تسجيل طالب جديد',f,async v=>{v.created_by=user.id;if(!v.student_code)v.student_code=null;if(!v.date_of_birth)v.date_of_birth=null;if(!v.enrollment_date)v.enrollment_date=today();const q=x.id?db.from('students').update(v).eq('id',x.id):db.from('students').insert(v);const {error}=await q;if(error)throw error})}
function circleModal(){const staff=cache.staff||[];const f=field('اسم الحلقة','name','text',true)+field('المعلم','teacher_id','',false,[['','غير محدد'],...staff.map(x=>[x.id,x.full_name])])+field('الغرفة','room_name')+field('الجدول','schedule')+field('الحالة','active','',true,[['true','نشطة'],['false','متوقفة']]);mountModal('إضافة حلقة',f,async v=>{v.active=v.active==='true';const {error}=await db.from('circles').insert(v);if(error)throw error})}
function attendanceModal(){const s=cache.students||[];const f=field('الطالب','student_id','',true,s.map(x=>[x.id,x.full_name]))+field('التاريخ','attendance_date','date',true)+field('الحالة','status','',true,[['present','حاضر'],['absent','غائب'],['late','متأخر'],['excused','بعذر']])+field('ملاحظة','note');mountModal('تسجيل الحضور',f,async v=>{v.recorded_by=user.id;const {error}=await db.from('attendance').upsert(v,{onConflict:'student_id,attendance_date'});if(error)throw error})}
function quranModal(){const s=cache.quranStudents||[];const f=field('طالب التحفيظ','student_id','',true,s.map(x=>[x.id,x.full_name]))+field('السورة','surah_number','',true,surahs.map((x,i)=>[String(i+1),`${i+1}. ${x}`]))+field('من آية','from_ayah','number',true)+field('إلى آية','to_ayah','number',true)+field('النوع','progress_type','',true,[['new_memorization','حفظ جديد'],['revision','مراجعة']])+field('النتيجة','result','',true,[['memorized','حفظ'],['not_memorized','لم يحفظ'],['needs_revision','يحتاج مراجعة']])+field('التاريخ','session_date','date',true)+`<label class="wide">ملاحظة المعلم<textarea name="teacher_note"></textarea></label>`;mountModal('متابعة الحفظ والمراجعة',f,async v=>{v.surah_number=+v.surah_number;v.from_ayah=+v.from_ayah;v.to_ayah=+v.to_ayah;v.recorded_by=user.id;if(v.to_ayah<v.from_ayah)throw Error('رقم الآية الأخيرة يجب ألا يقل عن الأولى');const {error}=await db.from('quran_progress').insert(v);if(error)throw error})}
function paymentModalOld(){const s=cache.payStudents||[];const f=field('الطالب','student_id','',true,s.map(x=>[x.id,x.full_name]))+field('نوع الدفعة','payment_type','',true,[['monthly','الرسوم الشهرية'],['registration','رسوم التسجيل']])+field('الشهر المستحق','billing_month','date',true)+field('المبلغ المستحق','amount_due','number',true)+field('المبلغ المدفوع','amount_paid','number',true)+field('تاريخ الدفع','paid_at','date',true)+field('رقم الإيصال','receipt_number','text',true)+field('ملاحظة','note');mountModal('تسجيل دفعة مالية',f,async v=>{v.amount_due=+v.amount_due;v.amount_paid=+v.amount_paid;v.received_by=user.id;if(v.amount_paid>v.amount_due)throw Error('المبلغ المدفوع لا يمكن أن يتجاوز المستحق في هذه الدفعة');const {error}=await db.from('payments').insert(v);if(error)throw error})}
function salaryModal(){const staff=cache.staff||[];const f=field('الموظف','staff_id','',true,staff.map(x=>[x.id,x.full_name]))+field('الشهر','salary_month','date',true)+field('المبلغ','amount','number',true)+field('تاريخ التسليم','paid_at','date',true)+field('رقم الإيصال','receipt_number','text',true)+field('ملاحظة','note');mountModal('تسجيل تسليم راتب',f,async v=>{v.amount=+v.amount;v.paid_by=user.id;const {error}=await db.from('salary_payments').insert(v);if(error)throw error})}
async function deleteStudent(id){if(!confirm('هل أنت متأكد من حذف سجل الطالب؟'))return;const {error}=await db.from('students').delete().eq('id',id);if(error)notify(error.message);else{notify('تم حذف الطالب');render()}}
function exportStudents(){const data=cache.students||[];const csv=['matricule,الاسم,القسم,ولي الأمر,الهاتف,الحالة',...data.map(x=>[matricule(x),x.full_name,x.section,x.guardian_name,x.guardian_phone,x.status].map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(','))].join('\n');const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='students.csv';a.click();URL.revokeObjectURL(url)}
if(configured){setConn(false,'جارٍ التحقق من الاتصال...');db.auth.getSession().then(async({data,error})=>{if(error)throw error;if(data.session){user=data.session.user;try{profile=await getProfile(user);setConn(true,'متصل بقاعدة البيانات');appView()}catch(e){await db.auth.signOut();loginView(e.message)}}else setConn(false,'بانتظار تسجيل الدخول')}).catch(e=>setConn(false,e.message));db.auth.onAuthStateChange(()=>{});}else setConn(false,'بانتظار إعداد Supabase');
$('#todayLabel').textContent=new Intl.DateTimeFormat('ar',{dateStyle:'full'}).format(new Date());
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./service-worker.js').catch(()=>{});
// ===== إصلاح 1: نافذة الطالب =====
function fld(label,name,val='',type='text',req=false){
 return `<label>${label}<input name="${name}" type="${type}" value="${esc(val??'')}" ${req?'required':''}></label>`;
}
function sel(label,name,val,opts){
 return `<label>${label}<select name="${name}">${opts.map(o=>`<option value="${esc(o[0])}" ${String(val??'')===String(o[0])?'selected':''}>${esc(o[1])}</option>`).join('')}</select></label>`;
}
async function studentModal(x={}){
 const [cl,ci]=await Promise.all([
  db.from('classes').select('id,name'),
  db.from('circles').select('id,name')]);
 const f=
  fld('الاسم','first_name',x.first_name||'', 'text',true)+
  fld('اللقب','last_name',x.last_name||'')+
  sel('القسم','section',x.section||'school',[['school','المدرسة'],['quran','التحفيظ']])+
  sel('الجنس','gender',x.gender||'male',[['male','ذكر'],['female','أنثى']])+
  sel('الفصل','class_id',x.class_id||'',[['','بدون فصل'],...(cl.data||[]).map(c=>[c.id,c.name])])+
  sel('الحلقة','circle_id',x.circle_id||'',[['','بدون حلقة'],...(ci.data||[]).map(c=>[c.id,c.name])])+
  fld('اسم ولي الأمر','guardian_name',x.guardian_name)+
  fld('هاتف ولي الأمر','guardian_phone',x.guardian_phone,'tel')+
  fld('تاريخ الميلاد','date_of_birth',x.date_of_birth,'date')+
  fld('تاريخ التسجيل','enrollment_date',x.enrollment_date||today(),'date')+
  fld('رسوم التسجيل FCFA','registration_fee',x.registration_fee||0,'number')+
  fld('الرسوم الشهرية FCFA','monthly_fee',x.monthly_fee||0,'number')+
  sel('دفع رسوم التسجيل؟','registration_fee_paid',x.registration_fee_paid?'true':'false',[['false','لا، لم يدفع'],['true','نعم، دفع']])+
  sel('الحالة','status',x.status||'active',[['active','نشط'],['inactive','غير نشط'],['transferred','منقول']])+
  `<label class="wide">ملاحظات<textarea name="notes">${esc(x.notes||'')}</textarea></label>`+
  (x.id?`<p class="muted wide">matricule: <b>${esc(matricule(x))}</b> — يتولد تلقائيًا ولا يُعدَّل</p>`:'');
 mountModal(x.id?'تعديل بيانات الطالب':'تسجيل طالب جديد',f,async v=>{
  v.full_name=trimName(v.first_name,v.last_name);
  v.registration_fee=+v.registration_fee||0;
  v.monthly_fee=+v.monthly_fee||0;
  v.registration_fee_paid=v.registration_fee_paid==='true';
  v.class_id=v.class_id||null; v.circle_id=v.circle_id||null;
  v.date_of_birth=v.date_of_birth||null;
  v.enrollment_date=v.enrollment_date||today();
  if(!x.id)v.created_by=user.id;
  const q=x.id?db.from('students').update(v).eq('id',x.id)
              :db.from('students').insert(v);
  const {error}=await q; if(error)throw error;
 });
}
function trimName(a,b){return ((a||'')+' '+(b||'')).trim()}
// ===== إصلاح 2: نافذة الدفع والوصل =====
async function paymentModal(){
 const {data:s,error}=await db.from('students')
  .select('id,full_name,matricule,student_code,registration_fee,monthly_fee,registration_fee_paid')
  .eq('status','active').limit(500);
 if(error){notify(error.message);return}
 cache.payStudents=s;
 const month=today().slice(0,8)+'01';
 const f=
  sel('الطالب','student_id','',s.map(x=>[x.id,matricule(x)+' - '+x.full_name]))+
  sel('نوع الدفعة','payment_type','monthly',[['monthly','الرسوم الشهرية'],['registration','رسوم التسجيل']])+
  fld('الشهر المستحق','billing_month',month,'date',true)+
  fld('المبلغ المستحق FCFA','amount_due',0,'number',true)+
  fld('المبلغ المدفوع FCFA','amount_paid',0,'number',true)+
  fld('تاريخ الدفع','paid_at',today(),'date',true)+
  fld('ملاحظة','note');
 mountModal('تسجيل دفعة مالية',f,async v=>{
  v.amount_due=+v.amount_due; v.amount_paid=+v.amount_paid;
  v.received_by=user.id;
  v.receipt_number='REC-'+Date.now().toString().slice(-8);
  if(v.amount_paid<=0)throw Error('أدخل المبلغ المدفوع');
  const {error}=await db.from('payments').insert(v);
  if(error)throw error;
  const st=s.find(x=>x.id===v.student_id);
  if(v.payment_type==='registration'&&v.amount_paid>=v.amount_due){
   await db.from('students').update({registration_fee_paid:true}).eq('id',v.student_id);
  }
  setTimeout(()=>showReceipt(v,st),600);
 });
 const form=$('#recordForm');
 const fill=()=>{
  const st=s.find(x=>x.id===form.student_id.value);
  if(!st)return;
  const due=form.payment_type.value==='registration'
    ? Number(st.registration_fee||0)
    : Number(st.monthly_fee||0);
  form.amount_due.value=due;
  form.amount_paid.value=due;
 };
 form.student_id.addEventListener('change',fill);
 form.payment_type.addEventListener('change',fill);
 fill();
}
function showReceipt(v,st){
 $('#modal')?.remove();
 const rest=Math.max(0,v.amount_due-v.amount_paid);
 $('#pageContent').insertAdjacentHTML('beforeend',
 `<div class="modal-backdrop" id="modal"><div class="modal-card">
  <div class="modal-head"><h2>وصل دفع</h2>
  <button type="button" class="icon-btn" data-action="close-modal">×</button></div>
  <p style="text-align:center"><b>مركز مجمع الخير</b><br>
  لتحفيظ القرآن والتعليم الأساسي<br>ملكا / دكار / السنغال</p><hr>
  <p>رقم الإيصال: <b>${esc(v.receipt_number)}</b><br>
  التاريخ: ${esc(v.paid_at)}<br>
  الطالب: <b>${esc(st?.full_name||'')}</b><br>
  matricule: <b>${esc(st?matricule(st):'')}</b><br>
  النوع: ${v.payment_type==='registration'?'رسوم التسجيل':'الرسوم الشهرية'}<br>
  الشهر: ${esc(v.billing_month)}<br>
  المستحق: ${money(v.amount_due)}<br>
  المدفوع: <b>${money(v.amount_paid)}</b><br>
  المتبقي: ${money(rest)}</p><hr>
  <p class="muted">جزاكم الله خيرًا</p>
  <div class="modal-actions">
  <button type="button" class="btn primary" onclick="window.print()">طباعة الوصل</button>
  <button type="button" class="btn secondary" data-action="close-modal">إغلاق</button>
  </div></div></div>`);
}
// ===== إصلاح 3: بطاقة الطالب والإعدادات =====
function showQr(x){
 if(!x)return;
 const link=location.origin+location.pathname+'?parent='+encodeURIComponent(x.qr_token);
 $('#modal')?.remove();
 $('#pageContent').insertAdjacentHTML('beforeend',
 `<div class="modal-backdrop" id="modal"><div class="modal-card">
  <div class="modal-head"><h2>بطاقة الطالب</h2>
  <button type="button" class="icon-btn" data-action="close-modal">×</button></div>
  <p style="text-align:center"><b>مركز مجمع الخير</b><br>
  لتحفيظ القرآن والتعليم الأساسي</p><hr>
  <p>الاسم: <b>${esc(x.full_name)}</b><br>
  matricule: <b>${esc(matricule(x))}</b><br>
  القسم: ${x.section==='school'?'المدرسة':'التحفيظ'}<br>
  ولي الأمر: ${esc(x.guardian_name||'—')}<br>
  الهاتف: ${esc(x.guardian_phone||'—')}<br>
  رسوم التسجيل: ${x.registration_fee_paid?'مدفوعة ✓':'غير مدفوعة'}<br>
  الرسوم الشهرية: ${money(x.monthly_fee)}</p>
  <p style="text-align:center">
  <img alt="QR" width="200" height="200"
   src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(link)}">
  </p>
  <div class="modal-actions">
  <button type="button" class="btn primary" onclick="window.print()">طباعة البطاقة</button>
  <button type="button" class="btn secondary" data-action="close-modal">إغلاق</button>
  </div></div></div>`);
}
const _renderOld=render;
render=async function(){
 if(page!=='settings')return _renderOld();
 const c=$('#pageContent');
 const {data:s}=await db.from('app_settings').select('*').eq('id',1).single();
 const v=s||{};
 c.innerHTML=heading('إعدادات النظام','بيانات المؤسسة التي تظهر في الوصل والبطاقة والشهادة.')
 +`<article class="panel"><form id="settingsForm"><div class="form-grid">
 ${fld('اسم المؤسسة','school_name',v.school_name||'مركز مجمع الخير')}
 ${fld('الهاتف','phone',v.phone)}
 ${fld('العنوان','address',v.address||'ملكا / دكار / السنغال')}
 ${fld('رابط الشعار','logo_url',v.logo_url)}
 ${fld('رسوم التسجيل الافتراضية FCFA','default_registration_fee',v.default_registration_fee||0,'number')}
 ${fld('الرسوم الشهرية الافتراضية FCFA','default_monthly_fee',v.default_monthly_fee||0,'number')}
 </div><div class="modal-actions">
 <button class="btn primary" type="submit">حفظ الإعدادات</button></div>
 <p id="settingsMsg" class="form-message"></p></form></article>`;
 $('#settingsForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const o=Object.fromEntries(new FormData(e.currentTarget));
  o.default_registration_fee=+o.default_registration_fee||0;
  o.default_monthly_fee=+o.default_monthly_fee||0;
  const {error}=await db.from('app_settings').update(o).eq('id',1);
  $('#settingsMsg').textContent=error?error.message:'تم حفظ الإعدادات بنجاح ✓';
 });
};
// ===== إصلاح 4: الإشعارات والشهادات =====
const _renderOld2=render;
render=async function(){
 if(page!=='reports')return _renderOld2();
 const c=$('#pageContent');
 const [st,nt,ct]=await Promise.all([
  db.from('students').select('id,full_name,matricule,student_code').eq('status','active').limit(500),
  rows('notifications','*',100).catch(()=>[]),
  rows('certificates','*,students(full_name,matricule)',100).catch(()=>[])]);
 const students=st.data||[]; cache.students=students;
 const opts=students.map(x=>`<option value="${x.id}">${esc(matricule(x))} - ${esc(x.full_name)}</option>`).join('');
 c.innerHTML=heading('التقارير والطباعة','الشهادات والإشعارات وتصدير البيانات.')
 +`<article class="panel"><h3>إصدار شهادة</h3>
   <form id="certForm"><div class="form-grid">
   <label>الطالب<select name="student_id">${opts}</select></label>
   ${fld('عنوان الشهادة','title','شهادة تقدير','text',true)}
   <label class="wide">نص الشهادة<textarea name="body">نشهد بأن الطالب قد أتم بنجاح...</textarea></label>
   </div><div class="modal-actions">
   <button class="btn primary" type="submit">إصدار وطباعة</button></div></form></article>`
 +`<article class="panel"><h3>إرسال إشعار</h3>
   <form id="notifForm"><div class="form-grid">
   ${fld('عنوان الإشعار','title','','text',true)}
   ${sel('إلى من؟','target_role','all',[['all','الجميع'],['teacher','المعلمون'],['accountant','المحاسب'],['director','المدير']])}
   <label class="wide">نص الإشعار<textarea name="body"></textarea></label>
   </div><div class="modal-actions">
   <button class="btn primary" type="submit">إرسال الإشعار</button></div></form></article>`
 +`<section class="panel"><h3>آخر الإشعارات</h3></section>`
 +table(['التاريخ','العنوان','النص','إلى'],nt.map(x=>`<tr><td>${esc(x.created_at?.slice(0,10))}</td><td>${esc(x.title)}</td><td>${esc(x.body||'')}</td><td>${esc(x.target_role||'')}</td></tr>`).join(''))
 +`<section class="panel"><h3>الشهادات الصادرة</h3></section>`
 +table(['التاريخ','الطالب','العنوان'],ct.map(x=>`<tr><td>${esc(x.issued_at)}</td><td>${esc(x.students?.full_name||'')}</td><td>${esc(x.title)}</td></tr>`).join(''))
 +`<article class="panel"><h3>تصدير بيانات الطلاب</h3>
   <p class="muted">ملف CSV يفتح في Excel.</p>
   ${btn('تصدير الطلاب CSV','export-students')}</article>`;
 $('#certForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const o=Object.fromEntries(new FormData(e.currentTarget));
  const {error}=await db.from('certificates').insert(o);
  if(error){notify(error.message);return}
  const s=students.find(x=>x.id===o.student_id);
  $('#modal')?.remove();
  $('#pageContent').insertAdjacentHTML('beforeend',
  `<div class="modal-backdrop" id="modal"><div class="modal-card">
   <div class="modal-head"><h2>${esc(o.title)}</h2>
   <button type="button" class="icon-btn" data-action="close-modal">×</button></div>
   <p style="text-align:center"><b>مركز مجمع الخير</b><br>
   لتحفيظ القرآن والتعليم الأساسي<br>ملكا / دكار / السنغال</p><hr>
   <p style="text-align:center">تُمنح هذه الشهادة إلى<br>
   <b style="font-size:22px">${esc(s?.full_name||'')}</b><br>
   matricule: ${esc(s?matricule(s):'')}<br><br>${esc(o.body)}<br><br>
   التاريخ: ${today()}</p>
   <div class="modal-actions">
   <button type="button" class="btn primary" onclick="window.print()">طباعة الشهادة</button>
   <button type="button" class="btn secondary" data-action="close-modal">إغلاق</button>
   </div></div></div>`);
 });
 $('#notifForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const o=Object.fromEntries(new FormData(e.currentTarget));
  const {error}=await db.from('notifications').insert(o);
  if(error){notify(error.message);return}
  notify('تم إرسال الإشعار ✓'); render();
 });
};
// ===== وصل دفع: بطاقة عاجية ذهبية + QR =====
showReceipt=function(v,st){
 $('#modal')?.remove();
 const rest=Math.max(0,v.amount_due-v.amount_paid);
 const typeAr=v.payment_type==='registration'?'رسوم التسجيل':'الرسوم الشهرية';
 const typeFr=v.payment_type==='registration'?"Frais d'inscription":'Frais mensuels';
 const qrText='CENTRE MADJMOU AL-KHAIR\nRecu: '+v.receipt_number+
  '\nEleve: '+(st?.full_name||'')+'\nMatricule: '+(st?matricule(st):'')+
  '\nMontant paye: '+v.amount_paid+' FCFA\nReste: '+rest+' FCFA\nDate: '+v.paid_at;
 const row=(ar,fr,val)=>`<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px dotted #c9a227">
  <span dir="rtl" style="text-align:right"><b>${ar}:</b> ${val}</span>
  <span dir="ltr" style="text-align:left;color:#555">${fr}</span></div>`;
 $('#pageContent').insertAdjacentHTML('beforeend',
 `<div class="modal-backdrop" id="modal"><div class="modal-card" style="max-width:640px">
  <div class="modal-head"><h2>وصل دفع</h2>
  <button type="button" class="icon-btn" data-action="close-modal">×</button></div>
  <div style="background:#fffdf3;border:3px double #c9a227;border-radius:14px;padding:22px 26px;color:#1c3a2a">
   <p style="text-align:center;margin:0">
    <b style="font-size:24px;color:#14532d">مركز مجمع الخير</b><br>
    <span style="font-size:17px">لتحفيظ القرآن الكريم والتعليم الأساسي</span><br>
    <span dir="ltr" style="color:#8a6d1a;letter-spacing:1px">CENTRE MADJMOU AL-KHAIR · MALIKA - DAKAR</span></p>
   <h3 style="text-align:center;color:#14532d;font-size:26px;margin:14px 0 2px">وصل دفع</h3>
   <p dir="ltr" style="text-align:center;color:#8a6d1a;margin:0 0 12px;letter-spacing:2px">REÇU DE PAIEMENT</p>
   ${row('رقم الوصل','N° du reçu','<b>'+esc(v.receipt_number)+'</b>')}
   ${row('التاريخ','Date',esc(v.paid_at))}
   ${row('الطالب','Élève','<b style="font-size:19px">'+esc(st?.full_name||'')+'</b>')}
   ${row('رقم الطالب','Matricule','<b>'+esc(st?matricule(st):'')+'</b>')}
   ${row('النوع','Type',typeAr+' · '+typeFr)}
   ${row('الشهر','Mois',esc(v.billing_month))}
   ${row('المستحق','Montant dû',money(v.amount_due))}
   <div style="text-align:center;margin:14px 0;padding:10px;background:#f3ead0;border:1px solid #c9a227;border-radius:10px">
    <span dir="rtl" style="font-size:18px">المبلغ المدفوع</span>
    <span dir="ltr" style="color:#555"> · Montant payé</span><br>
    <b style="font-size:34px;color:#14532d">${money(v.amount_paid)}</b></div>
   ${row('المتبقي','Reste','<b>'+money(rest)+'</b>')}
   <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:16px;text-align:center">
    <div>المحاسب<br><span dir="ltr" style="color:#555">LE COMPTABLE</span><br><br>...............</div>
    <img alt="QR" width="110" height="110"
     src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&color=14532d&data=${encodeURIComponent(qrText)}">
    <div>مدير المركز<br><span dir="ltr" style="color:#555">LE DIRECTEUR</span><br><br>...............</div>
   </div>
   <p style="text-align:center;margin:14px -26px -22px;padding:8px;background:#14532d;color:#f3ead0;border-radius:0 0 11px 11px">
    جزاكم الله خيراً · Qu'Allah vous récompense</p>
  </div>
  <div class="modal-actions">
  <button type="button" class="btn primary" onclick="window.print()">طباعة الوصل</button>
  <button type="button" class="btn secondary" data-action="close-modal">إغلاق</button>
  </div></div></div>`);
}
// ===== حذف الطالب مع سجلاته =====
deleteStudent=async function(id){
 if(!confirm('سيُحذف الطالب وكل دفعاته وسجلاته نهائياً. هل أنت متأكد؟'))return;
 for(const t of ['payments','attendance','quran_progress','student_points','certificates']){
  await db.from(t).delete().eq('student_id',id);
 }
 const {error}=await db.from('students').delete().eq('id',id);
 if(error)notify(error.message);
 else{notify('تم حذف الطالب ✓');render()}
};
// ===== العربية / Français =====
const FR={
'مركز مجمع الخير':'Centre Madjmou Al-Khair',
'لتحفيظ القرآن الكريم والتعليم الأساسي':'Mémorisation du Coran et enseignement de base',
'لتحفيظ القرآن والتعليم الأساسي':'Mémorisation du Coran et enseignement de base',
'ملكا / دكار / السنغال':'Malika / Dakar / Sénégal',
'لوحة التحكم':'Tableau de bord','المدرسة والطلاب':'École et élèves',
'الحضور والغياب':'Présence et absence','تحفيظ القرآن':'Mémorisation du Coran',
'النقاط والسلوك':'Points et comportement','الحلقات والمعلمون':'Cercles et enseignants',
'الإدارة المالية':'Gestion financière','الرواتب والإيصالات':'Salaires et reçus',
'التقارير والطباعة':'Rapports et impression','المستخدمون والصلاحيات':'Utilisateurs et rôles',
'إعدادات النظام':'Paramètres du système','إدارة المركز':'Gestion du centre',
'مرحباً':'Bienvenue','إدارة مركز مجمع الخير':'Gestion du Centre Madjmou Al-Khair',
'منصة موحدة للتعليم الأساسي وتحفيظ القرآن.':'Plateforme unifiée pour l\'enseignement de base et la mémorisation du Coran.',
'العلم':'Savoir','والقرآن':'et Coran','طلاب المدرسة':'Élèves de l\'école',
'طلاب التحفيظ':'Élèves de mémorisation','الحلقات النشطة':'Cercles actifs',
'إجمالي الدفعات المسجلة':'Total des paiements enregistrés','الوصول السريع':'Accès rapide',
'تسجيل طالب':'Inscrire un élève','الحضور':'Présence','متابعة الحفظ':'Suivi de mémorisation',
'النقاط':'Points','المالية':'Finances','فتح القسم':'Ouvrir',
'تسجيل طلاب المدرسة والتحفيظ، والبحث بالاسم أو matricule أو الهاتف.':'Inscription des élèves, recherche par nom, matricule ou téléphone.',
'＋ تسجيل طالب':'+ Inscrire un élève','ابحث بالاسم أو matricule أو الهاتف...':'Rechercher par nom, matricule ou téléphone...',
'كل الأقسام':'Toutes les sections','المدرسة':'École','التحفيظ':'Mémorisation',
'اسم الطالب':'Nom de l\'élève','القسم':'Section','ولي الأمر':'Parent / Tuteur',
'الهاتف':'Téléphone','QR ولي الأمر':'QR du parent','الحالة':'Statut','إجراء':'Action',
'عرض QR':'Voir QR','تعديل':'Modifier','حذف':'Supprimer','نشط':'Actif','غير نشط':'Inactif',
'منقول':'Transféré','لا توجد بيانات مسجلة.':'Aucune donnée enregistrée.',
'الرسوم الشهرية ورسوم التسجيل والمصروفات.':'Frais mensuels, frais d\'inscription et dépenses.',
'＋ تسجيل دفعة':'+ Enregistrer un paiement','＋ تسجيل مصروف':'+ Enregistrer une dépense',
'إجمالي المقبوضات':'Total des recettes','إجمالي المصروفات':'Total des dépenses','الباقي':'Solde',
'المدفوعات':'Paiements','المصروفات':'Dépenses','الإيصال':'Reçu','التاريخ':'Date',
'الطالب':'Élève','النوع':'Type','الشهر':'Mois','المستحق':'Montant dû','المدفوع':'Payé',
'المتبقي':'Reste','رسوم التسجيل':'Frais d\'inscription','الرسوم الشهرية':'Frais mensuels',
'المصروف':'Dépense','الصنف':'Catégorie','المبلغ':'Montant','ملاحظة':'Note',
'تسجيل دفعة مالية':'Enregistrer un paiement','نوع الدفعة':'Type de paiement',
'الشهر المستحق':'Mois concerné','المبلغ المستحق FCFA':'Montant dû FCFA',
'المبلغ المدفوع FCFA':'Montant payé FCFA','تاريخ الدفع':'Date de paiement',
'حفظ البيانات':'Enregistrer','إلغاء':'Annuler','تم الحفظ بنجاح':'Enregistré avec succès ✓',
'تم الحفظ بنجاح ✓':'Enregistré avec succès ✓','وصل دفع':'Reçu de paiement',
'رقم الوصل':'N° du reçu','رقم الإيصال':'N° du reçu','رقم الطالب':'Matricule',
'المبلغ المدفوع':'Montant payé','المحاسب':'Le comptable','مدير المركز':'Le directeur',
'جزاكم الله خيراً':"Qu'Allah vous récompense",'جزاكم الله خيرًا':"Qu'Allah vous récompense",
'طباعة الوصل':'Imprimer le reçu','إغلاق':'Fermer','بطاقة الطالب':'Carte de l\'élève',
'الاسم':'Nom','اللقب':'Nom de famille','الجنس':'Sexe','ذكر':'Garçon','أنثى':'Fille',
'الفصل':'Classe','الحلقة':'Cercle','بدون فصل':'Sans classe','بدون حلقة':'Sans cercle',
'اسم ولي الأمر':'Nom du parent','هاتف ولي الأمر':'Téléphone du parent',
'تاريخ الميلاد':'Date de naissance','تاريخ التسجيل':'Date d\'inscription',
'رسوم التسجيل FCFA':'Frais d\'inscription FCFA','الرسوم الشهرية FCFA':'Frais mensuels FCFA',
'دفع رسوم التسجيل؟':'Frais d\'inscription payés ?','لا، لم يدفع':'Non, pas encore',
'نعم، دفع':'Oui, payé','ملاحظات':'Notes','تسجيل طالب جديد':'Nouvel élève',
'تعديل بيانات الطالب':'Modifier l\'élève','يتولد تلقائيًا ولا يُعدَّل':'généré automatiquement, non modifiable',
'مدفوعة ✓':'Payés ✓','غير مدفوعة':'Non payés','طباعة البطاقة':'Imprimer la carte',
'تسجيل الحضور والغياب والتأخر والإذن.':'Enregistrement des présences, absences, retards et excuses.',
'＋ تسجيل حضور':'+ Enregistrer la présence','حاضر':'Présent','غائب':'Absent',
'متأخر':'En retard','بعذر':'Excusé','تسجيل الحضور':'Enregistrer la présence',
'تسجيل الحفظ الجديد والمراجعة مع السورة والآيات والنتيجة.':'Nouvelle mémorisation et révision, sourate, versets et résultat.',
'＋ تسجيل متابعة':'+ Nouveau suivi','السورة':'Sourate','من آية':'Du verset','إلى آية':'Au verset',
'النتيجة':'Résultat','مراجعة':'Révision','حفظ جديد':'Nouvelle mémorisation',
'حفظ':'Mémorisé','لم يحفظ':'Non mémorisé','يحتاج مراجعة':'À réviser',
'طالب التحفيظ':'Élève de mémorisation','متابعة الحفظ والمراجعة':'Suivi de mémorisation et révision',
'ملاحظة المعلم':'Note de l\'enseignant','نقاط السلوك والحفظ والاجتهاد. النقاط الموجبة مكافأة، والسالبة خصم.':'Points de comportement, mémorisation et effort. Positif = récompense, négatif = retrait.',
'＋ إضافة نقاط':'+ Ajouter des points','مجموع نقاط كل طالب':'Total des points par élève',
'مجموع النقاط':'Total des points','سجل النقاط':'Historique des points','السبب':'Raison',
'النقاط: موجب للمكافأة وسالب للخصم':'Points : positif = récompense, négatif = retrait',
'إضافة نقاط أو خصمها':'Ajouter ou retirer des points',
'إدارة الحلقات والغرف والمعلمين.':'Gestion des cercles, salles et enseignants.',
'＋ إضافة حلقة':'+ Ajouter un cercle','اسم الحلقة':'Nom du cercle','المعلم':'Enseignant',
'الغرفة':'Salle','الجدول':'Horaire','نشطة':'Actif','متوقفة':'Arrêté',
'غير محدد':'Non défini','إضافة حلقة':'Ajouter un cercle',
'تسجيل مصروف':'Enregistrer une dépense','اسم المصروف':'Nom de la dépense',
'الكهرباء':'Électricité','الماء':'Eau','الطعام':'Nourriture','النقل':'Transport',
'الصيانة':'Maintenance','الأدوات':'Fournitures','أخرى':'Autre',
'تسجيل تسليم الرواتب وإيصالاتها.':'Enregistrement des salaires et de leurs reçus.',
'＋ تسجيل راتب':'+ Enregistrer un salaire','الموظف':'Employé','تاريخ التسليم':'Date de remise',
'تسجيل تسليم راتب':'Enregistrer un salaire',
'الشهادات والإشعارات وتصدير البيانات.':'Certificats, notifications et exportation.',
'إصدار شهادة':'Délivrer un certificat','عنوان الشهادة':'Titre du certificat',
'شهادة تقدير':'Certificat de mérite','نص الشهادة':'Texte du certificat',
'إصدار وطباعة':'Délivrer et imprimer','إرسال إشعار':'Envoyer une notification',
'عنوان الإشعار':'Titre de la notification','إلى من؟':'À qui ?','الجميع':'Tout le monde',
'المعلمون':'Enseignants','المدير':'Directeur','نص الإشعار':'Texte de la notification',
'آخر الإشعارات':'Dernières notifications','العنوان':'Titre','النص':'Texte','إلى':'À',
'الشهادات الصادرة':'Certificats délivrés','تصدير بيانات الطلاب':'Exporter les élèves',
'ملف CSV يفتح في Excel.':'Fichier CSV qui s\'ouvre dans Excel.',
'تصدير الطلاب CSV':'Exporter les élèves CSV','طباعة الشهادة':'Imprimer le certificat',
'تُمنح هذه الشهادة إلى':'Ce certificat est décerné à','تم إرسال الإشعار ✓':'Notification envoyée ✓',
'بيانات المؤسسة التي تظهر في الوصل والبطاقة والشهادة.':'Informations de l\'établissement affichées sur le reçu, la carte et le certificat.',
'اسم المؤسسة':'Nom de l\'établissement','العنوان':'Adresse','رابط الشعار':'Lien du logo',
'رسوم التسجيل الافتراضية FCFA':'Frais d\'inscription par défaut FCFA',
'الرسوم الشهرية الافتراضية FCFA':'Frais mensuels par défaut FCFA',
'حفظ الإعدادات':'Enregistrer les paramètres','تم حفظ الإعدادات بنجاح ✓':'Paramètres enregistrés ✓',
'متصل بقاعدة البيانات':'Connecté à la base de données','بانتظار تسجيل الدخول':'En attente de connexion',
'المعلم / المحفظ':'Enseignant / Mouhaffiz','دخول إلى النظام':'Se connecter',
'اسم المستخدم':'Nom d\'utilisateur','كلمة المرور':'Mot de passe',
'هذا القسم مخصص للمدير والمحاسب.':'Cette section est réservée au directeur et au comptable.',
'ليس لديك صلاحية الاطلاع على البيانات المالية.':'Vous n\'avez pas accès aux données financières.',
'ليس لديك صلاحية الاطلاع على الرواتب.':'Vous n\'avez pas accès aux salaires.',
'أدخل المبلغ المدفوع':'Entrez le montant payé','تم حذف الطالب ✓':'Élève supprimé ✓',
'تم حذف الطالب':'Élève supprimé'
};
let LANG=localStorage.getItem('lang')||'ar';
const pairs=Object.entries(FR).sort((a,b)=>b[0].length-a[0].length);
function trText(t){if(LANG!=='fr')return t;let s=t;for(const[a,f]of pairs)s=s.split(a).join(f);return s}
function translatePage(){
 document.documentElement.lang=LANG;
 document.documentElement.dir=LANG==='fr'?'ltr':'rtl';
 if(LANG!=='fr')return;
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 const nodes=[];while(w.nextNode())nodes.push(w.currentNode);
 nodes.forEach(n=>{const v=trText(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v});
 document.querySelectorAll('[placeholder]').forEach(e=>e.placeholder=trText(e.placeholder));
 const b=$('#langBtn');if(b)b.textContent='العربية';
}
const langBtn=document.createElement('button');
langBtn.id='langBtn';
langBtn.textContent=LANG==='fr'?'العربية':'Français';
langBtn.style.cssText='position:fixed;top:12px;inset-inline-end:12px;z-index:9999;background:#14532d;color:#f3ead0;border:2px solid #c9a227;border-radius:20px;padding:8px 18px;font-size:16px;cursor:pointer';
langBtn.onclick=()=>{localStorage.setItem('lang',LANG==='fr'?'ar':'fr');location.reload()};
document.body.appendChild(langBtn);
new MutationObserver(()=>{clearTimeout(window._trT);window._trT=setTimeout(translatePage,60)})
 .observe(document.body,{childList:true,subtree:true,characterData:true});
translatePage();
// ===== إلغاء الذاكرة القديمة: شكل واحد ثابت دائماً =====
if('serviceWorker' in navigator){
 navigator.serviceWorker.getRegistrations()
  .then(rs=>rs.forEach(r=>r.unregister()));
}
if(window.caches){
 caches.keys().then(ks=>ks.forEach(k=>caches.delete(k)));
}
// ===== إصلاح تسجيل المصروف =====
expenseModal=function(){
 const f=field('اسم المصروف','title','text',true)
 +field('الصنف','category','',true,[['electricity','الكهرباء'],['water','الماء'],['food','الطعام'],['transport','النقل'],['maintenance','الصيانة'],['supplies','الأدوات'],['other','أخرى']])
 +field('المبلغ','amount','number',true)
 +field('التاريخ','expense_date','date',true)
 +field('ملاحظة','note');
 mountModal('تسجيل مصروف',f,async v=>{
  v.amount=+v.amount;
  const {error}=await db.from('expenses').insert(v);
  if(error)throw error;
 });
};
// ===== ترجمة باقي الكلمات =====
Object.assign(FR,{
'مركز مجمع الخير | نظام الإدارة':'Centre Madjmou Al-Khair | Administration',
'مجمع الخير':'Madjmou Al-Khair',
'نظام الإدارة':'Système d\'administration',
'القائمة الرئيسية':'Menu principal',
'المشرف العام':'Superviseur général',
'تسجيل الخروج':'Se déconnecter',
'خروج':'Déconnexion'
});
if(LANG==='fr'){
 const d=$('#todayLabel');
 if(d)d.textContent=new Intl.DateTimeFormat('fr-FR',{dateStyle:'full'}).format(new Date());
}
translatePage();
// ===== ترجمة الرسوم المالية =====
Object.assign(FR,{
'الوضع المالي — هذا الشهر':'Situation financière — ce mois',
'الوضع المالي':'Situation financière','هذا الشهر':'ce mois',
'المداخيل':'Recettes','المصاريف':'Dépenses','الصافي':'Net',
'مصاريف هذا الشهر حسب الصنف':'Dépenses du mois par catégorie',
'المداخيل والمصاريف — آخر 6 أشهر':'Recettes et dépenses — 6 derniers mois',
'آخر 6 أشهر':'6 derniers mois','مداخيل':'Recettes','مصاريف':'Dépenses',
'يناير':'Janvier','فبراير':'Février','مارس':'Mars','أبريل':'Avril',
'مايو':'Mai','يونيو':'Juin','يوليو':'Juillet','أغسطس':'Août',
'سبتمبر':'Septembre','أكتوبر':'Octobre','نوفمبر':'Novembre','ديسمبر':'Décembre',
'other:':'Autre :','electricity:':'Électricité :','water:':'Eau :',
'food:':'Nourriture :','transport:':'Transport :',
'maintenance:':'Maintenance :','supplies:':'Fournitures :'
});
translatePage();
// ===== زر الوصل بجانب كل دفعة =====
async function addReceiptButtons(){
 const tables=document.querySelectorAll('#pageContent table');
 for(const tb of tables){
  const head=tb.querySelector('thead')?.textContent||'';
  if(!(head.includes('الإيصال')||head.includes('Reçu')))continue;
  if(tb.dataset.receiptBtn)continue;
  tb.dataset.receiptBtn='1';
  const {data}=await db.from('payments')
   .select('*,students(full_name,matricule,student_code)')
   .order('created_at',{ascending:false}).limit(500);
  if(!data)continue;
  tb.querySelector('thead tr').insertAdjacentHTML('beforeend','<th>وصل</th>');
  tb.querySelectorAll('tbody tr').forEach(tr=>{
   const num=tr.cells[0]?.textContent.trim();
   const p=data.find(x=>x.receipt_number===num);
   const td=document.createElement('td');
   if(p){
    const b=document.createElement('button');
    b.className='text-btn';b.textContent='🧾 وصل';
    b.onclick=()=>showReceipt(p,p.students);
    td.appendChild(b);
   }
   tr.appendChild(td);
  });
  translatePage();
 }
}
new MutationObserver(()=>{clearTimeout(window._rbT);
 window._rbT=setTimeout(addReceiptButtons,300)})
 .observe(document.body,{childList:true,subtree:true});
addReceiptButtons();
// ===== نسخة احتياطية لكل البيانات =====
Object.assign(FR,{'💾 نسخة احتياطية':'💾 Sauvegarde',
'جارٍ تجهيز النسخة...':'Préparation de la sauvegarde...',
'تم تحميل النسخة الاحتياطية ✓':'Sauvegarde téléchargée ✓'});
const bkBtn=document.createElement('button');
bkBtn.textContent='💾 نسخة احتياطية';
bkBtn.style.cssText='position:fixed;bottom:14px;inset-inline-start:14px;z-index:9999;background:#fffdf3;color:#14532d;border:2px solid #c9a227;border-radius:20px;padding:8px 16px;font-size:15px;cursor:pointer';
bkBtn.onclick=async()=>{
 notify('جارٍ تجهيز النسخة...');
 const tables=['students','classes','circles','payments','expenses',
 'attendance','quran_progress','student_points','salary_payments',
 'certificates','notifications','app_settings','profiles'];
 const out={date:new Date().toISOString()};
 for(const t of tables){
  const {data,error}=await db.from(t).select('*').limit(2000);
  out[t]=error?[]:data;
 }
 const blob=new Blob([JSON.stringify(out,null,2)],{type:'application/json'});
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);
 a.download='madjmou-backup-'+today()+'.json';
 a.click();URL.revokeObjectURL(a.href);
 notify('تم تحميل النسخة الاحتياطية ✓');
};
document.body.appendChild(bkBtn);
translatePage();
// ===== رسالة الواتساب بلغة الشاشة =====
function fixWaLinks(){
 if(LANG!=='fr')return;
 document.querySelectorAll('a[href*="wa.me"]').forEach(a=>{
  if(a.dataset.fr)return;a.dataset.fr='1';
  const u=new URL(a.href);
  const old=decodeURIComponent(u.searchParams.get('text')||'');
  const name=(old.match(/للطالب (.+?) المتبقي/)||[])[1]||'';
  const rest=(old.match(/المتبقي (\d+)/)||[])[1]||'';
  u.searchParams.set('text',
   'Assalamou alaikoum, rappel du Centre Madjmou Al-Khair : les frais mensuels de l\'élève '
   +name+', reste '+rest+' FCFA. Qu\'Allah vous récompense.');
  a.href=u.toString();
 });
}
new MutationObserver(()=>setTimeout(fixWaLinks,500))
 .observe(document.body,{childList:true,subtree:true});
fixWaLinks();
let addLateList=async()=>{};// ===== تثبيت قائمة المتأخرين =====
setInterval(()=>{
 if(page==='finance'&&!document.querySelector('#latePanel'))
  addLateList();
},2000);
// ===== بند المتأخرين في القائمة الرئيسية =====
Object.assign(FR,{'⏰ المتأخرون عن الدفع':'⏰ En retard de paiement'});
function addLateMenu(){
 if(document.querySelector('#lateMenuBtn'))return;
 const nav=document.querySelector('.sidebar nav')||
  document.querySelector('aside nav')||document.querySelector('nav');
 if(!nav)return;
 const b=document.createElement('button');
 b.id='lateMenuBtn';b.textContent='⏰ المتأخرون عن الدفع';
 b.onclick=()=>{
  const fin=[...document.querySelectorAll('button,a')]
   .find(e=>/Gestion financière|الإدارة المالية/.test(e.textContent));
  if(fin)fin.click();
  setTimeout(()=>{
   addLateList();
   setTimeout(()=>document.querySelector('#latePanel')
    ?.scrollIntoView({behavior:'smooth'}),800);
  },800);
 };
 nav.appendChild(b);
 translatePage();
}
new MutationObserver(()=>setTimeout(addLateMenu,300))
 .observe(document.body,{childList:true,subtree:true});
addLateMenu();
// ===== قائمة المتأخرين - نسخة ثابتة =====
addLateList=async function(){
 const c=document.querySelector('#pageContent');
 if(!c||document.querySelector('#latePanel'))return;
 if(!/Gestion financière|الإدارة المالية/.test(c.textContent))return;
 c.insertAdjacentHTML('beforeend',
  '<section class="panel" id="latePanel"><h3>⏰ المتأخرون عن دفع هذا الشهر</h3><div id="lateBody">...</div></section>');
 translatePage();
 try{
  const month=new Date().toISOString().slice(0,8)+'01';
  const st=await db.from('students').select('*').limit(500);
  const pay=await db.from('payments').select('*')
   .eq('payment_type','monthly').eq('billing_month',month).limit(1000);
  if(st.error)throw st.error;
  if(pay.error)throw pay.error;
  const paid={};
  (pay.data||[]).forEach(p=>paid[p.student_id]=(paid[p.student_id]||0)+Number(p.amount_paid||0));
  const late=(st.data||[]).filter(s=>Number(s.monthly_fee)>0&&(paid[s.id]||0)<Number(s.monthly_fee));
  const body=document.querySelector('#lateBody');
  if(!body)return;
  if(!late.length){body.textContent='كل الطلاب دفعوا هذا الشهر ✓';translatePage();return;}
  body.innerHTML='<div class="table-wrap"><table><thead><tr><th>الطالب</th><th>ولي الأمر</th><th>الهاتف</th><th>المتبقي</th><th>إجراء</th></tr></thead><tbody>'
   +late.map(s=>{
     const rest=Number(s.monthly_fee)-(paid[s.id]||0);
     let phone=String(s.guardian_phone||'').replace(/\D/g,'');
     if(phone.length===9)phone='221'+phone;
     const msg=encodeURIComponent(LANG==='fr'
      ?'Assalamou alaikoum, rappel du Centre Madjmou Al-Khair : les frais mensuels de l\'élève '+s.full_name+', reste '+rest+' FCFA. Qu\'Allah vous récompense.'
      :'السلام عليكم، تذكير من مركز مجمع الخير: الرسوم الشهرية للطالب '+s.full_name+' المتبقي '+rest+' FCFA. جزاكم الله خيراً');
     return '<tr><td>'+esc(s.full_name)+'</td><td>'+esc(s.guardian_name||'—')+'</td><td>'+esc(s.guardian_phone||'—')+'</td><td><b>'+money(rest)+'</b></td><td>'
      +(phone?'<a class="text-btn" target="_blank" href="https://wa.me/'+phone+'?text='+msg+'">💬 تذكير واتساب</a>':'—')+'</td></tr>';
    }).join('')+'</tbody></table></div>';
  translatePage();
 }catch(e){
  const body=document.querySelector('#lateBody');
  if(body)body.textContent='⚠️ '+e.message;
 }
};
setInterval(()=>{if(!document.querySelector('#latePanel'))addLateList()},2000);
addLateList();
// ===== المتأخرون والنسخة الاحتياطية بنفس شكل القائمة =====
function styleMenuButtons(){
 const nav=document.querySelector('.sidebar nav')||
  document.querySelector('aside nav')||document.querySelector('nav');
 if(!nav)return;
 const sample=[...nav.querySelectorAll('button')]
  .find(b=>b.id!=='lateMenuBtn'&&b!==bkBtn);
 if(!sample)return;
 const cls=sample.className.replace(/\bactive\b/g,'').trim();
 const late=document.querySelector('#lateMenuBtn');
 if(late&&late.className!==cls)late.className=cls;
 if(bkBtn.parentElement!==nav)nav.appendChild(bkBtn);
 if(bkBtn.className!==cls)bkBtn.className=cls;
 bkBtn.style.cssText='';
}
new MutationObserver(()=>setTimeout(styleMenuButtons,300))
 .observe(document.body,{childList:true,subtree:true});
setInterval(styleMenuButtons,2000);
styleMenuButtons();
// ===== تنبيهات ذكية في لوحة التحكم =====
Object.assign(FR,{
'🔔 تنبيهات اليوم':'🔔 Alertes du jour',
'متأخر عن دفع هذا الشهر':'en retard de paiement ce mois',
'غائب اليوم':'absent(s) aujourd\'hui',
'مداخيل اليوم':'Recettes du jour'});
async function addAlerts(){
 const c=document.querySelector('#pageContent');
 if(!c||document.querySelector('#alertsPanel'))return;
 if(!/لوحة التحكم|Tableau de bord/.test(c.textContent))return;
 c.insertAdjacentHTML('afterbegin',
  '<section class="panel" id="alertsPanel"><h3>🔔 تنبيهات اليوم</h3><div id="alertsBody">...</div></section>');
 translatePage();
 try{
  const month=new Date().toISOString().slice(0,8)+'01';
  const day=new Date().toISOString().slice(0,10);
  const [st,pay,att,todayPay]=await Promise.all([
   db.from('students').select('id,monthly_fee').limit(500),
   db.from('payments').select('student_id,amount_paid')
    .eq('payment_type','monthly').eq('billing_month',month).limit(1000),
   db.from('attendance').select('id').eq('date',day)
    .eq('status','absent').limit(500),
   db.from('payments').select('amount_paid').eq('payment_date',day).limit(500)]);
  const paid={};
  (pay.data||[]).forEach(p=>paid[p.student_id]=(paid[p.student_id]||0)+Number(p.amount_paid||0));
  const late=(st.data||[]).filter(s=>Number(s.monthly_fee)>0&&(paid[s.id]||0)<Number(s.monthly_fee)).length;
  const absent=(att.data||[]).length;
  const income=(todayPay.data||[]).reduce((a,p)=>a+Number(p.amount_paid||0),0);
  const body=document.querySelector('#alertsBody');
  if(!body)return;
  body.innerHTML=
   '<p>⏰ <b>'+late+'</b> متأخر عن دفع هذا الشهر</p>'+
   '<p>🚫 <b>'+absent+'</b> غائب اليوم</p>'+
   '<p>💰 مداخيل اليوم: <b>'+money(income)+'</b></p>';
  translatePage();
 }catch(e){
  const body=document.querySelector('#alertsBody');
  if(body)body.textContent='⚠️ '+e.message;
 }
}
setInterval(()=>{if(!document.querySelector('#alertsPanel'))addAlerts()},2000);
addAlerts();
// ===== بحث سريع عن طالب =====
Object.assign(FR,{'🔎 ابحث عن طالب بالاسم أو الرقم...':'🔎 Rechercher un élève par nom ou numéro...',
'لا يوجد طالب بهذا الاسم':'Aucun élève avec ce nom'});
function addQuickSearch(){
 if(document.querySelector('#quickSearch'))return;
 const header=document.querySelector('header')||
  document.querySelector('.topbar');
 if(!header)return;
 const wrap=document.createElement('div');
 wrap.style.cssText='position:relative;margin:0 10px';
 wrap.innerHTML='<input id="quickSearch" placeholder="🔎 ابحث عن طالب بالاسم أو الرقم..." '+
  'style="padding:8px 14px;border-radius:20px;border:2px solid #c9a227;min-width:230px">'+
  '<div id="quickResults" style="position:absolute;top:110%;inset-inline-start:0;background:#fff;'+
  'border:1px solid #ddd;border-radius:10px;min-width:280px;z-index:9999;display:none;'+
  'box-shadow:0 8px 24px rgba(0,0,0,.15)"></div>';
 header.appendChild(wrap);
 const input=wrap.querySelector('#quickSearch');
 const box=wrap.querySelector('#quickResults');
 let timer;
 input.oninput=()=>{
  clearTimeout(timer);
  const q=input.value.trim();
  if(q.length<2){box.style.display='none';return;}
  timer=setTimeout(async()=>{
   const {data}=await db.from('students')
    .select('full_name,matricule,student_code,guardian_phone,monthly_fee')
    .or('full_name.ilike.%'+q+'%,matricule.ilike.%'+q+'%,student_code.ilike.%'+q+'%')
    .limit(8);
   box.innerHTML=(data&&data.length)
    ?data.map(s=>'<div style="padding:10px 14px;border-bottom:1px solid #eee">'+
      '<b>'+esc(s.full_name)+'</b> — '+esc(matricule(s))+
      '<br><small>📞 '+esc(s.guardian_phone||'—')+' | 💰 '+money(s.monthly_fee||0)+'</small></div>').join('')
    :'<div style="padding:10px 14px">لا يوجد طالب بهذا الاسم</div>';
   box.style.display='block';
   translatePage();
  },350);
 };
 document.addEventListener('click',e=>{
  if(!wrap.contains(e.target))box.style.display='none';
 });
 translatePage();
}
setInterval(addQuickSearch,2000);
addQuickSearch();
// ===== زر طباعة الصفحة =====
Object.assign(FR,{'🖨️ طباعة الصفحة':'🖨️ Imprimer la page'});
function addPrintMenu(){
 const nav=document.querySelector('.sidebar nav')||
  document.querySelector('aside nav')||document.querySelector('nav');
 if(!nav||document.querySelector('#printMenuBtn'))return;
 const sample=[...nav.querySelectorAll('button')]
  .find(b=>!['lateMenuBtn','printMenuBtn'].includes(b.id)&&b!==bkBtn);
 const b=document.createElement('button');
 b.id='printMenuBtn';
 b.textContent='🖨️ طباعة الصفحة';
 if(sample)b.className=sample.className.replace(/\bactive\b/g,'').trim();
 b.onclick=()=>window.print();
 nav.appendChild(b);
 translatePage();
}
const printStyle=document.createElement('style');
printStyle.textContent='@media print{.sidebar,aside,header,#quickSearch{display:none!important}'+
 'body{background:#fff!important}#pageContent{margin:0!important;width:100%!important}}';
document.head.appendChild(printStyle);
setInterval(addPrintMenu,2000);
addPrintMenu();
// ===== كشف حساب الطالب =====
Object.assign(FR,{'🧾 كشف حساب طالب':'🧾 Relevé d\'un élève',
'اكتب اسم الطالب أو رقمه:':'Nom ou numéro de l\'élève :',
'المجموع المدفوع':'Total payé','إغلاق':'Fermer',
'لا توجد دفعات لهذا الطالب':'Aucun paiement pour cet élève'});
function addStatementMenu(){
 const nav=document.querySelector('.sidebar nav')||
  document.querySelector('aside nav')||document.querySelector('nav');
 if(!nav||document.querySelector('#stmtMenuBtn'))return;
 const sample=[...nav.querySelectorAll('button')]
  .find(b=>!['lateMenuBtn','printMenuBtn','stmtMenuBtn'].includes(b.id)&&b!==bkBtn);
 const b=document.createElement('button');
 b.id='stmtMenuBtn';b.textContent='🧾 كشف حساب طالب';
 if(sample)b.className=sample.className.replace(/\bactive\b/g,'').trim();
 b.onclick=async()=>{
  const q=prompt(LANG==='fr'?'Nom ou numéro de l\'élève :':'اكتب اسم الطالب أو رقمه:');
  if(!q)return;
  const {data:sts}=await db.from('students').select('*')
   .or('full_name.ilike.%'+q+'%,matricule.ilike.%'+q+'%,student_code.ilike.%'+q+'%')
   .limit(1);
  if(!sts||!sts.length){notify('لا يوجد طالب بهذا الاسم');return;}
  const s=sts[0];
  const {data:pays}=await db.from('payments').select('*')
   .eq('student_id',s.id).order('payment_date',{ascending:false}).limit(200);
  const total=(pays||[]).reduce((a,p)=>a+Number(p.amount_paid||0),0);
  const old=document.querySelector('#stmtModal');if(old)old.remove();
  const m=document.createElement('div');m.id='stmtModal';
  m.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:10000;display:flex;align-items:center;justify-content:center';
  m.innerHTML='<div style="background:#fff;border-radius:14px;padding:22px;max-width:560px;width:92%;max-height:85vh;overflow:auto">'+
   '<h3>🧾 '+esc(s.full_name)+' — '+esc(matricule(s))+'</h3>'+
   ((pays&&pays.length)
    ?'<table style="width:100%"><thead><tr><th>التاريخ</th><th>الإيصال</th><th>المبلغ</th></tr></thead><tbody>'+
     pays.map(p=>'<tr><td>'+esc(p.payment_date||'')+'</td><td>'+esc(p.receipt_number||'')+
      '</td><td>'+money(p.amount_paid)+'</td></tr>').join('')+'</tbody></table>'
    :'<p>لا توجد دفعات لهذا الطالب</p>')+
   '<p><b>المجموع المدفوع: '+money(total)+'</b></p>'+
   '<button class="primary-btn" onclick="document.querySelector(\'#stmtModal\').remove()">إغلاق</button></div>';
  document.body.appendChild(m);
  translatePage();
 };
 nav.appendChild(b);
 translatePage();
}
setInterval(addStatementMenu,2000);
addStatementMenu();
// ===== نقل كشف الحساب إلى الأعلى =====
setInterval(()=>{
 const b=document.querySelector('#stmtMenuBtn');
 const header=document.querySelector('header')||
  document.querySelector('.topbar');
 if(!b||!header||b.parentElement===header)return;
 header.appendChild(b);
 b.className='primary-btn';
 b.style.cssText='margin:0 8px;padding:8px 16px;border-radius:20px;cursor:pointer';
},1500);
// ===== إصلاح تكرار زر اللغة + كشف الحساب ظاهر =====
setInterval(()=>{
 const langBtns=[...document.querySelectorAll('button')]
  .filter(b=>/^(Français|العربية)$/.test(b.textContent.trim()));
 langBtns.slice(1).forEach(b=>b.remove());
 if(!document.querySelector('#stmtTopBtn')){
  const b=document.createElement('button');
  b.id='stmtTopBtn';b.textContent='🧾 كشف حساب طالب';
  b.style.cssText='position:fixed;top:64px;inset-inline-start:14px;z-index:9999;'+
   'background:#14532d;color:#fff;border:2px solid #c9a227;border-radius:20px;'+
   'padding:8px 16px;font-size:15px;cursor:pointer';
  b.onclick=()=>{
   const orig=document.querySelector('#stmtMenuBtn');
   if(orig)orig.click();
  };
  document.body.appendChild(b);
  translatePage();
 }
},1500);
// ===== زر اللغة في مكان واحد فقط: الأعلى =====
setInterval(()=>{
 const btns=[...document.querySelectorAll('button,a')]
  .filter(b=>/^(Français|العربية)$/.test(b.textContent.trim()));
 if(btns.length<2)return;
 btns.sort((a,b)=>a.getBoundingClientRect().top-
                   b.getBoundingClientRect().top);
 btns.slice(1).forEach(b=>b.remove());
},800);
// ===== حذف زر اللغة المكرر - تعرف أوسع =====
setInterval(()=>{
 const btns=[...document.querySelectorAll('button,a,[role="button"]')]
  .filter(b=>{
   const t=b.textContent.trim();
   return t.length<25&&(/Français/.test(t)||/^🌐?\s*العربية$/.test(t));
  });
 if(btns.length<2)return;
 btns.sort((a,b)=>a.getBoundingClientRect().top-
                   b.getBoundingClientRect().top);
 btns.slice(1).forEach(b=>b.remove());
},500);
// ===== ترتيب الأزرار العلوية =====
function tidyTop(){
 const stmt=[...document.querySelectorAll('button')]
  .filter(b=>b.textContent.includes('كشف حساب طالب'));
 stmt.forEach(b=>{
  if(!b.closest('nav')&&!b.closest('aside'))b.remove();
 });
 const lb=document.querySelector('#langBtn');
 if(lb)lb.style.cssText='position:fixed;bottom:14px;inset-inline-end:14px;z-index:9999;background:#14532d;color:#f3ead0;border:2px solid #c9a227;border-radius:20px;padding:8px 18px;font-size:16px;cursor:pointer';
 const qs=document.querySelector('#quickSearch');
 if(qs)qs.placeholder=LANG==='fr'
  ?'🔎 Rechercher un élève...'
  :'🔎 ابحث عن طالب بالاسم أو الرقم...';
}
setInterval(tidyTop,1500);
tidyTop();
// ===== حذف زر كشف الحساب نهائياً =====
addStatementMenu=function(){};
function removeStmt(){
 document.querySelectorAll('button').forEach(b=>{
  if(b.textContent.includes('كشف حساب طالب'))b.remove();
 });
}
setInterval(removeStmt,700);
removeStmt();
// ===== كشف الحساب داخل القائمة الرئيسية =====
addStatementMenu=function(){};
function placeStmt(){
 const nav=document.querySelector('.sidebar nav')||
  document.querySelector('aside nav')||document.querySelector('nav');
 if(!nav)return;
 const all=[...document.querySelectorAll('button')]
  .filter(b=>b.textContent.includes('كشف حساب طالب'));
 all.slice(1).forEach(b=>b.remove());
 const b=all[0];
 if(!b)return;
 const sample=[...nav.querySelectorAll('button')]
  .find(x=>x!==b&&x.id!=='lateMenuBtn'&&x.id!=='printMenuBtn');
 if(sample)b.className=sample.className.replace(/\bactive\b/g,'').trim();
 b.removeAttribute('style');
 if(b.parentElement!==nav)nav.appendChild(b);
}
setInterval(placeStmt,1200);
placeStmt();
// ===== إيقاف حذف زر كشف الحساب =====
try{removeStmt=function(){}}catch(e){}
try{pinStmt=function(){}}catch(e){}
try{tidyTop=function(){}}catch(e){}
// ===== إيقاف كل المؤقتات القديمة =====
for(let i=1;i<10000;i++)clearInterval(i);
placeStmt();
// ===== حذف زر اللغة المكرر =====
function dedupeLang(){
 document.querySelectorAll('button').forEach(b=>{
  const t=b.textContent.trim();
  if((t==='Français'||t==='العربية')&&b.id!=='langBtn')b.remove();
 });
 const lb=document.querySelector('#langBtn');
 if(lb)lb.style.cssText='position:fixed;bottom:14px;inset-inline-end:14px;z-index:9999;background:#14532d;color:#f3ead0;border:2px solid #c9a227;border-radius:20px;padding:8px 18px;font-size:16px;cursor:pointer';
}
dedupeLang();
setTimeout(dedupeLang,1000);
setTimeout(dedupeLang,3000);
// ===== تنبيهات اليوم - نسخة مصححة =====
async function addAlerts2(){
 const c=document.querySelector('#pageContent');
 if(!c||page!=='dashboard'||document.querySelector('#alertsPanel'))return;
 c.insertAdjacentHTML('afterbegin',
  '<section class="panel" id="alertsPanel"><h3>🔔 تنبيهات اليوم</h3><div id="alertsBody">...</div></section>');
 translatePage();
 try{
  const month=today().slice(0,8)+'01';
  const [st,pay,att,todayPay]=await Promise.all([
   db.from('students').select('id,monthly_fee').eq('status','active').limit(500),
   db.from('payments').select('student_id,amount_paid')
    .eq('payment_type','monthly').eq('billing_month',month).limit(1000),
   db.from('attendance').select('id').eq('attendance_date',today())
    .eq('status','absent').limit(500),
   db.from('payments').select('amount_paid').eq('paid_at',today()).limit(500)]);
  const paid={};
  (pay.data||[]).forEach(p=>paid[p.student_id]=(paid[p.student_id]||0)+Number(p.amount_paid||0));
  const late=(st.data||[]).filter(s=>Number(s.monthly_fee)>0&&(paid[s.id]||0)<Number(s.monthly_fee)).length;
  const absent=(att.data||[]).length;
  const income=(todayPay.data||[]).reduce((a,p)=>a+Number(p.amount_paid||0),0);
  const body=document.querySelector('#alertsBody');
  if(body)body.innerHTML=
   '<p>⏰ <b>'+late+'</b> متأخر عن دفع هذا الشهر</p>'+
   '<p>🚫 <b>'+absent+'</b> غائب اليوم</p>'+
   '<p>💰 مداخيل اليوم: <b>'+money(income)+'</b></p>';
  translatePage();
 }catch(e){
  const body=document.querySelector('#alertsBody');
  if(body)body.textContent='⚠️ '+e.message;
 }
}
setInterval(addAlerts2,2500);
addAlerts2();
// ===== لوحة الشرف: أفضل الطلاب في النقاط =====
Object.assign(FR,{'🏆 لوحة الشرف':'🏆 Tableau d\'honneur',
'نقطة':'points','لا نقاط مسجلة بعد':'Aucun point enregistré'});
async function addHonor(){
 const c=document.querySelector('#pageContent');
 if(!c||page!=='dashboard'||document.querySelector('#honorPanel'))return;
 c.insertAdjacentHTML('beforeend',
  '<section class="panel" id="honorPanel"><h3>🏆 لوحة الشرف</h3><div id="honorBody">...</div></section>');
 translatePage();
 const {data}=await db.from('student_points')
  .select('student_id,points,students(full_name,matricule)').limit(2000);
 const totals={};
 (data||[]).forEach(p=>{
  const k=p.student_id;
  if(!totals[k])totals[k]={name:p.students?.full_name||'—',
   mat:p.students?.matricule||'',sum:0};
  totals[k].sum+=Number(p.points||0);
 });
 const top=Object.values(totals).sort((a,b)=>b.sum-a.sum).slice(0,5);
 const medals=['🥇','🥈','🥉','4️⃣','5️⃣'];
 const body=document.querySelector('#honorBody');
 if(body)body.innerHTML=top.length
  ?top.map((s,i)=>'<p style="font-size:18px">'+medals[i]+' <b>'+
    esc(s.name)+'</b> ('+esc(s.mat)+') — <b>'+s.sum+'</b> نقطة</p>').join('')
  :'<p>لا نقاط مسجلة بعد</p>';
 translatePage();
}
setInterval(addHonor,2500);
addHonor();
// ===== رسم المداخيل والمصاريف - 6 أشهر =====
Object.assign(FR,{'📊 المداخيل والمصاريف — آخر 6 أشهر':'📊 Recettes et dépenses — 6 derniers mois',
'المداخيل':'Recettes','المصاريف':'Dépenses'});
async function addFinanceChart(){
 const c=document.querySelector('#pageContent');
 if(!c||page!=='finance'||document.querySelector('#chartPanel'))return;
 c.insertAdjacentHTML('beforeend',
  '<section class="panel" id="chartPanel"><h3>📊 المداخيل والمصاريف — آخر 6 أشهر</h3><div id="chartBody">...</div></section>');
 translatePage();
 const [pay,exp]=await Promise.all([
  db.from('payments').select('amount_paid,paid_at').limit(2000),
  db.from('expenses').select('amount,expense_date').limit(2000)]);
 const months=[];
 for(let i=5;i>=0;i--){
  const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);
  months.push(d.toISOString().slice(0,7));
 }
 const inc={},out={};
 (pay.data||[]).forEach(p=>{const m=(p.paid_at||'').slice(0,7);
  inc[m]=(inc[m]||0)+Number(p.amount_paid||0)});
 (exp.data||[]).forEach(p=>{const m=(p.expense_date||'').slice(0,7);
  out[m]=(out[m]||0)+Number(p.amount||0)});
 const max=Math.max(1,...months.map(m=>Math.max(inc[m]||0,out[m]||0)));
 const namesAr=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
 const bar=(v,color)=>'<div style="background:'+color+';height:18px;border-radius:4px;width:'+
  Math.round(v/max*100)+'%;min-width:'+(v?4:0)+'px"></div>';
 const body=document.querySelector('#chartBody');
 if(body)body.innerHTML=months.map(m=>
  '<p style="margin:10px 0 2px"><b>'+namesAr[+m.slice(5,7)-1]+' '+m.slice(0,4)+'</b></p>'+
  '<div style="display:flex;align-items:center;gap:8px">'+bar(inc[m]||0,'#14532d')+
  '<span>'+money(inc[m]||0)+'</span></div>'+
  '<div style="display:flex;align-items:center;gap:8px">'+bar(out[m]||0,'#b91c1c')+
  '<span>'+money(out[m]||0)+'</span></div>').join('')+
  '<p><span style="color:#14532d">■</span> المداخيل &nbsp; <span style="color:#b91c1c">■</span> المصاريف</p>';
 translatePage();
}
setInterval(addFinanceChart,2500);
addFinanceChart();
// ===== زر تثبيت التطبيق على الهاتف =====
Object.assign(FR,{'📲 تثبيت التطبيق':'📲 Installer l\'application'});
let installPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault();installPrompt=e;showInstallBtn();
});
function showInstallBtn(){
 if(document.querySelector('#installBtn'))return;
 const nav=document.querySelector('.sidebar nav')||
  document.querySelector('aside nav')||document.querySelector('nav');
 if(!nav)return;
 const sample=[...nav.querySelectorAll('button')]
  .find(b=>!['lateMenuBtn','printMenuBtn'].includes(b.id));
 const b=document.createElement('button');
 b.id='installBtn';b.textContent='📲 تثبيت التطبيق';
 if(sample)b.className=sample.className.replace(/\bactive\b/g,'').trim();
 b.onclick=async()=>{
  if(!installPrompt){notify('افتح قائمة المتصفح واختر: تثبيت التطبيق');return;}
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt=null;b.remove();
 };
 nav.appendChild(b);
 translatePage();
}
setTimeout(showInstallBtn,2000);
// ===== حضور بمسح QR بالكاميرا =====
Object.assign(FR,{'📷 مسح QR للحضور':'📷 Scanner QR pour la présence',
'وجّه الكاميرا إلى بطاقة الطالب':'Dirigez la caméra vers la carte de l\'élève',
'تم تسجيل حضور':'Présence enregistrée pour',
'الكاميرا غير متاحة في هذا المتصفح':'Caméra non disponible sur ce navigateur'});
async function scanAttendance(){
 if(!('BarcodeDetector' in window)){
  notify('الكاميرا غير متاحة في هذا المتصفح');return;
 }
 $('#modal')?.remove();
 $('#pageContent').insertAdjacentHTML('beforeend',
  '<div class="modal-backdrop" id="modal"><div class="modal-card">'+
  '<div class="modal-head"><h2>📷 مسح QR للحضور</h2>'+
  '<button type="button" class="icon-btn" data-action="close-modal">×</button></div>'+
  '<p>وجّه الكاميرا إلى بطاقة الطالب</p>'+
  '<video id="scanVideo" autoplay playsinline style="width:100%;border-radius:12px"></video>'+
  '</div></div>');
 translatePage();
 let stream;
 try{
  stream=await navigator.mediaDevices.getUserMedia(
   {video:{facingMode:'environment'}});
 }catch(e){notify('الكاميرا غير متاحة في هذا المتصفح');return;}
 const video=document.querySelector('#scanVideo');
 video.srcObject=stream;
 const detector=new BarcodeDetector({formats:['qr_code']});
 const stop=()=>stream.getTracks().forEach(t=>t.stop());
 const timer=setInterval(async()=>{
  if(!document.querySelector('#scanVideo')){clearInterval(timer);stop();return;}
  try{
   const codes=await detector.detect(video);
   if(!codes.length)return;
   clearInterval(timer);stop();
   const raw=codes[0].rawValue||'';
   const token=(raw.match(/parent=([^&]+)/)||[])[1];
   const q=token?decodeURIComponent(token):raw;
   const {data:st}=await db.from('students').select('id,full_name')
    .eq('qr_token',q).single();
   if(!st){notify('⚠️ بطاقة غير معروفة');return;}
   const {error}=await db.from('attendance').upsert(
    {student_id:st.id,attendance_date:today(),status:'present',
     recorded_by:user.id},
    {onConflict:'student_id,attendance_date'});
   $('#modal')?.remove();
   notify(error?error.message:'✓ تم تسجيل حضور '+st.full_name);
   translatePage();render();
  }catch(e){}
 },400);
}
function addScanBtn(){
 const c=document.querySelector('#pageContent');
 if(!c||page!=='attendance'||document.querySelector('#scanBtn'))return;
 const b=document.createElement('button');
 b.id='scanBtn';b.className='btn primary';
 b.textContent='📷 مسح QR للحضور';
 b.style.margin='10px 0';
 b.onclick=scanAttendance;
 c.prepend(b);
 translatePage();
}
setInterval(addScanBtn,2500);
addScanBtn();
// ===== بوابة ولي الأمر عبر QR =====
(async function parentPortal(){
 const token=new URLSearchParams(location.search).get('parent');
 if(!token||!db)return;
 const {data:st}=await db.from('students').select('*')
  .eq('qr_token',token).single();
 document.body.innerHTML='<div style="max-width:640px;margin:20px auto;padding:16px;font-family:sans-serif" dir="rtl">'+
  '<div style="background:#fffdf3;border:3px double #c9a227;border-radius:14px;padding:22px;color:#1c3a2a">'+
  '<p style="text-align:center"><b style="font-size:24px;color:#14532d">مركز مجمع الخير</b><br>'+
  'لتحفيظ القرآن الكريم والتعليم الأساسي<br>'+
  '<span dir="ltr" style="color:#8a6d1a">CENTRE MADJMOU AL-KHAIR · MALIKA - DAKAR</span></p><hr>'+
  (st?'<div id="parentBody">...</div>'
     :'<p style="text-align:center">⚠️ بطاقة غير معروفة</p>')+
  '</div></div>';
 if(!st)return;
 const [pay,att,prog,pts]=await Promise.all([
  db.from('payments').select('*').eq('student_id',st.id)
   .order('paid_at',{ascending:false}).limit(50),
  db.from('attendance').select('*').eq('student_id',st.id)
   .order('attendance_date',{ascending:false}).limit(30),
  db.from('quran_progress').select('*').eq('student_id',st.id)
   .order('session_date',{ascending:false}).limit(10),
  db.from('student_points').select('points').eq('student_id',st.id).limit(500)]);
 const totalPaid=(pay.data||[]).reduce((a,p)=>a+Number(p.amount_paid||0),0);
 const present=(att.data||[]).filter(a=>a.status==='present').length;
 const absent=(att.data||[]).filter(a=>a.status==='absent').length;
 const totalPts=(pts.data||[]).reduce((a,p)=>a+Number(p.points||0),0);
 const last=prog.data&&prog.data[0];
 document.querySelector('#parentBody').innerHTML=
  '<p>الطالب: <b style="font-size:20px">'+esc(st.full_name)+'</b><br>'+
  'matricule: <b>'+esc(matricule(st))+'</b><br>'+
  'القسم: '+(st.section==='school'?'المدرسة':'التحفيظ')+'<br>'+
  'رسوم التسجيل: '+(st.registration_fee_paid?'مدفوعة ✓':'غير مدفوعة')+'<br>'+
  'الرسوم الشهرية: '+money(st.monthly_fee)+'</p><hr>'+
  '<p>💰 مجموع المدفوع: <b>'+money(totalPaid)+'</b><br>'+
  '✓ حاضر: <b>'+present+'</b> &nbsp; 🚫 غائب: <b>'+absent+'</b><br>'+
  '★ النقاط: <b>'+totalPts+'</b></p>'+
  (last?'<p>۞ آخر حفظ: سورة <b>'+surahs[last.surah_number-1]+'</b> من آية '+
   last.from_ayah+' إلى '+last.to_ayah+' ('+resultAr(last.result)+')</p>':'')+
  '<hr><p><b>آخر الدفعات:</b></p>'+
  ((pay.data||[]).slice(0,5).map(p=>'<p>'+esc(p.paid_at)+' — '+
   (p.payment_type==='registration'?'رسوم التسجيل':'الرسوم الشهرية')+
   ': <b>'+money(p.amount_paid)+'</b></p>').join('')||'<p>لا دفعات بعد</p>');
})();
// ===== الوضع الليلي =====
Object.assign(FR,{'🌙 ليلي':'🌙 Nuit','☀️ نهاري':'☀️ Jour'});
const darkStyle=document.createElement('style');
darkStyle.textContent=
 'body.dark{background:#101613!important;color:#e8e3d3!important}'+
 'body.dark .panel,body.dark .stat-card,body.dark .modal-card,'+
 'body.dark .welcome-row{background:#1b2420!important;color:#e8e3d3!important}'+
 'body.dark table,body.dark th,body.dark td{color:#e8e3d3!important;'+
 'border-color:#3a4741!important}'+
 'body.dark input,body.dark select,body.dark textarea'+
 '{background:#24302a!important;color:#e8e3d3!important}'+
 'body.dark .muted{color:#b9b29c!important}';
document.head.appendChild(darkStyle);
function addDarkBtn(){
 if(document.querySelector('#darkBtn'))return;
 const nav=document.querySelector('.sidebar nav')||
  document.querySelector('aside nav')||document.querySelector('nav');
 if(!nav)return;
 const sample=[...nav.querySelectorAll('button')]
  .find(b=>!['lateMenuBtn','printMenuBtn','installBtn'].includes(b.id));
 const b=document.createElement('button');
 b.id='darkBtn';
 const apply=()=>{
  const on=localStorage.getItem('dark')==='1';
  document.body.classList.toggle('dark',on);
  b.textContent=on?'☀️ نهاري':'🌙 ليلي';
 };
 if(sample)b.className=sample.className.replace(/\bactive\b/g,'').trim();
 b.onclick=()=>{
  localStorage.setItem('dark',
   localStorage.getItem('dark')==='1'?'0':'1');
  apply();translatePage();
 };
 nav.appendChild(b);
 apply();translatePage();
}
setInterval(addDarkBtn,2500);
addDarkBtn();
// ===== تصدير المدفوعات Excel =====
Object.assign(FR,{'📥 تصدير المدفوعات Excel':'📥 Exporter les paiements Excel'});
function addExportPay(){
 const c=document.querySelector('#pageContent');
 if(!c||page!=='finance'||document.querySelector('#exportPayBtn'))return;
 const b=document.createElement('button');
 b.id='exportPayBtn';b.className='btn secondary';
 b.textContent='📥 تصدير المدفوعات Excel';
 b.style.margin='10px 0';
 b.onclick=async()=>{
  const {data}=await db.from('payments')
   .select('*,students(full_name,matricule)')
   .order('paid_at',{ascending:false}).limit(2000);
  const rows=[['الإيصال','التاريخ','matricule','الطالب','النوع','الشهر','المستحق','المدفوع','المتبقي'],
   ...(data||[]).map(p=>[p.receipt_number,p.paid_at,
    p.students?.matricule||'',p.students?.full_name||'',
    p.payment_type==='registration'?'رسوم التسجيل':'الرسوم الشهرية',
    p.billing_month,p.amount_due,p.amount_paid,
    Math.max(0,p.amount_due-p.amount_paid)])];
  const csv=rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
  const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='paiements-'+today()+'.csv';
  a.click();URL.revokeObjectURL(a.href);
 };
 c.prepend(b);
 translatePage();
}
setInterval(addExportPay,2500);
addExportPay();
// ===== تقدم الحفظ لكل طالب =====
Object.assign(FR,{'۞ تقدم الحفظ':'۞ Progression de mémorisation',
'آخر سورة':'Dernière sourate','الجلسات':'Séances',
'لا متابعات مسجلة بعد':'Aucun suivi enregistré'});
async function addQuranProgress(){
 const c=document.querySelector('#pageContent');
 if(!c||page!=='quran'||document.querySelector('#progPanel'))return;
 c.insertAdjacentHTML('beforeend',
  '<section class="panel" id="progPanel"><h3>۞ تقدم الحفظ</h3><div id="progBody">...</div></section>');
 translatePage();
 const {data}=await db.from('quran_progress')
  .select('student_id,surah_number,to_ayah,session_date,students(full_name,matricule)')
  .order('session_date',{ascending:true}).limit(3000);
 const by={};
 (data||[]).forEach(p=>{
  if(!by[p.student_id])by[p.student_id]={name:p.students?.full_name||'—',
   mat:p.students?.matricule||'',count:0,last:p};
  by[p.student_id].count++;
  by[p.student_id].last=p;
 });
 const list=Object.values(by).sort((a,b)=>b.count-a.count);
 const body=document.querySelector('#progBody');
 if(body)body.innerHTML=list.length
  ?'<div class="table-wrap"><table><thead><tr><th>الطالب</th><th>آخر سورة</th><th>إلى آية</th><th>الجلسات</th></tr></thead><tbody>'+
   list.map(s=>'<tr><td><b>'+esc(s.name)+'</b> ('+esc(s.mat)+')</td><td>'+
    surahs[s.last.surah_number-1]+'</td><td>'+s.last.to_ayah+
    '</td><td><b>'+s.count+'</b></td></tr>').join('')+'</tbody></table></div>'
  :'<p>لا متابعات مسجلة بعد</p>';
 translatePage();
}
setInterval(addQuranProgress,2500);
addQuranProgress();
// ===== نسبة حضور كل طالب =====
Object.assign(FR,{'✓ نسبة الحضور':'✓ Taux de présence',
'حاضر':'Présent','غائب':'Absent','النسبة':'Taux',
'لا حضور مسجل بعد':'Aucune présence enregistrée'});
async function addAttRate(){
 const c=document.querySelector('#pageContent');
 if(!c||page!=='attendance'||document.querySelector('#ratePanel'))return;
 c.insertAdjacentHTML('beforeend',
  '<section class="panel" id="ratePanel"><h3>✓ نسبة الحضور</h3><div id="rateBody">...</div></section>');
 translatePage();
 const {data}=await db.from('attendance')
  .select('student_id,status,students(full_name,matricule)').limit(5000);
 const by={};
 (data||[]).forEach(a=>{
  if(!by[a.student_id])by[a.student_id]={name:a.students?.full_name||'—',
   mat:a.students?.matricule||'',present:0,absent:0,total:0};
  const s=by[a.student_id];s.total++;
  if(a.status==='present')s.present++;
  if(a.status==='absent')s.absent++;
 });
 const list=Object.values(by).map(s=>({...s,
  rate:s.total?Math.round(s.present/s.total*100):0}))
  .sort((a,b)=>b.rate-a.rate);
 const body=document.querySelector('#rateBody');
 if(body)body.innerHTML=list.length
  ?'<div class="table-wrap"><table><thead><tr><th>الطالب</th><th>حاضر</th><th>غائب</th><th>النسبة</th></tr></thead><tbody>'+
   list.map(s=>'<tr><td><b>'+esc(s.name)+'</b> ('+esc(s.mat)+')</td><td>'+
    s.present+'</td><td>'+s.absent+'</td><td><b style="color:'+
    (s.rate>=80?'#14532d':s.rate>=50?'#b45309':'#b91c1c')+'">'+
    s.rate+'%</b></td></tr>').join('')+'</tbody></table></div>'
  :'<p>لا حضور مسجل بعد</p>';
 translatePage();
}
setInterval(addAttRate,2500);
addAttRate();
// ===== البحث بالصوت =====
Object.assign(FR,{'🎤 تكلم الآن...':'🎤 Parlez maintenant...',
'المتصفح لا يدعم البحث بالصوت':'La recherche vocale n\'est pas prise en charge'});
function addVoiceBtn(){
 const input=document.querySelector('#quickSearch');
 if(!input||document.querySelector('#voiceBtn'))return;
 const b=document.createElement('button');
 b.id='voiceBtn';b.textContent='🎤';
 b.style.cssText='margin-inline-start:6px;background:#fffdf3;border:2px solid #c9a227;border-radius:50%;width:42px;height:42px;font-size:18px;cursor:pointer;vertical-align:middle';
 b.onclick=()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){notify('المتصفح لا يدعم البحث بالصوت');return;}
  const rec=new SR();
  rec.lang=LANG==='fr'?'fr-FR':'ar-SA';
  input.placeholder='🎤 تكلم الآن...';
  translatePage();
  rec.onresult=e=>{
   input.value=e.results[0][0].transcript;
   input.dispatchEvent(new Event('input',{bubbles:true}));
  };
  rec.onend=()=>{
   input.placeholder=LANG==='fr'
    ?'🔎 Rechercher un élève par nom ou numéro...'
    :'🔎 ابحث عن طالب بالاسم أو الرقم...';
  };
  rec.start();
 };
 input.after(b);
}
setInterval(addVoiceBtn,2500);
addVoiceBtn();
// ===== الملخص الصوتي لليوم =====
Object.assign(FR,{'🔊 اسمع ملخص اليوم':'🔊 Écouter le résumé du jour'});
function speak(text){
 const u=new SpeechSynthesisUtterance(text);
 u.lang=LANG==='fr'?'fr-FR':'ar-SA';
 u.rate=0.95;
 speechSynthesis.cancel();
 speechSynthesis.speak(u);
}
function addSpeakBtn(){
 const panel=document.querySelector('#alertsPanel');
 if(!panel||document.querySelector('#speakBtn'))return;
 const b=document.createElement('button');
 b.id='speakBtn';b.className='btn secondary';
 b.textContent='🔊 اسمع ملخص اليوم';
 b.style.marginTop='8px';
 b.onclick=()=>{
  const body=document.querySelector('#alertsBody');
  if(body)speak(body.textContent.replace(/[⏰🚫💰]/g,''));
 };
 panel.appendChild(b);
 translatePage();
}
setInterval(addSpeakBtn,2500);
addSpeakBtn();
// ===== التقرير السنوي الاحترافي للطالب =====
Object.assign(FR,{'🎓 التقرير السنوي':'🎓 Rapport annuel',
'اختر الطالب':'Choisir l\'élève','إصدار التقرير':'Générer le rapport',
'طباعة التقرير':'Imprimer le rapport'});
async function annualReport(){
 const {data:students}=await db.from('students')
  .select('id,full_name,matricule,student_code').eq('status','active').limit(500);
 $('#modal')?.remove();
 $('#pageContent').insertAdjacentHTML('beforeend',
  '<div class="modal-backdrop" id="modal"><div class="modal-card">'+
  '<div class="modal-head"><h2>🎓 التقرير السنوي</h2>'+
  '<button type="button" class="icon-btn" data-action="close-modal">×</button></div>'+
  '<label>اختر الطالب<select id="annualStudent" style="width:100%;padding:10px;margin:8px 0">'+
  (students||[]).map(s=>'<option value="'+s.id+'">'+
   esc(matricule(s))+' - '+esc(s.full_name)+'</option>').join('')+
  '</select></label>'+
  '<div class="modal-actions"><button class="btn primary" id="annualGo">إصدار التقرير</button></div>'+
  '</div></div>');
 translatePage();
 document.querySelector('#annualGo').onclick=async()=>{
  const id=document.querySelector('#annualStudent').value;
  const [st,pay,att,prog,pts]=await Promise.all([
   db.from('students').select('*').eq('id',id).single(),
   db.from('payments').select('amount_paid').eq('student_id',id).limit(500),
   db.from('attendance').select('status').eq('student_id',id).limit(1000),
   db.from('quran_progress').select('*').eq('student_id',id)
    .order('session_date',{ascending:true}).limit(1000),
   db.from('student_points').select('points').eq('student_id',id).limit(1000)]);
  const s=st.data;if(!s)return;
  const totalPaid=(pay.data||[]).reduce((a,p)=>a+Number(p.amount_paid||0),0);
  const present=(att.data||[]).filter(a=>a.status==='present').length;
  const absent=(att.data||[]).filter(a=>a.status==='absent').length;
  const rate=(att.data||[]).length
   ?Math.round(present/att.data.length*100):0;
  const sessions=(prog.data||[]).length;
  const memorized=(prog.data||[]).filter(p=>p.result==='memorized').length;
  const last=prog.data&&prog.data[prog.data.length-1];
  const totalPts=(pts.data||[]).reduce((a,p)=>a+Number(p.points||0),0);
  const grade=rate>=90&&totalPts>=50?'ممتاز 🏆':
   rate>=75?'جيد جداً ⭐':rate>=50?'جيد ✓':'يحتاج متابعة';
  const cell=(icon,label,val)=>'<div style="flex:1;min-width:130px;background:#f3ead0;'+
   'border:1px solid #c9a227;border-radius:10px;padding:12px;text-align:center">'+
   '<div style="font-size:24px">'+icon+'</div><div>'+label+'</div>'+
   '<b style="font-size:20px;color:#14532d">'+val+'</b></div>';
  $('#modal')?.remove();
  $('#pageContent').insertAdjacentHTML('beforeend',
   '<div class="modal-backdrop" id="modal"><div class="modal-card" style="max-width:760px">'+
   '<div class="modal-head"><h2>🎓 التقرير السنوي</h2>'+
   '<button type="button" class="icon-btn" data-action="close-modal">×</button></div>'+
   '<div style="background:#fffdf3;border:3px double #c9a227;border-radius:14px;padding:26px;color:#1c3a2a">'+
   '<p style="text-align:center;margin:0"><b style="font-size:26px;color:#14532d">مركز مجمع الخير</b><br>'+
   'لتحفيظ القرآن الكريم والتعليم الأساسي<br>'+
   '<span dir="ltr" style="color:#8a6d1a;letter-spacing:1px">CENTRE MADJMOU AL-KHAIR · MALIKA - DAKAR</span></p>'+
   '<h3 style="text-align:center;color:#14532d;font-size:28px;margin:16px 0 2px">التقرير السنوي للطالب</h3>'+
   '<p dir="ltr" style="text-align:center;color:#8a6d1a;margin:0 0 14px;letter-spacing:2px">RAPPORT ANNUEL DE L\'ÉLÈVE</p>'+
   '<p style="text-align:center;font-size:22px">الطالب: <b>'+esc(s.full_name)+'</b><br>'+
   '<small>matricule: <b>'+esc(matricule(s))+'</b> · القسم: '+
   (s.section==='school'?'المدرسة':'التحفيظ')+' · السنة: '+new Date().getFullYear()+'</small></p>'+
   '<div style="display:flex;flex-wrap:wrap;gap:10px;margin:16px 0">'+
   cell('✓','نسبة الحضور',rate+'%')+
   cell('🚫','أيام الغياب',absent)+
   cell('۞','جلسات الحفظ',sessions)+
   cell('★','النقاط',totalPts)+
   '</div>'+
   '<p>۞ آخر ما وصل إليه في الحفظ: <b>'+
   (last?('سورة '+surahs[last.surah_number-1]+' إلى الآية '+last.to_ayah):'—')+
   '</b> · جلسات أتقنها: <b>'+memorized+'</b><br>'+
   '💰 مجموع ما دُفع هذه السنة: <b>'+money(totalPaid)+'</b><br>'+
   '📝 رسوم التسجيل: <b>'+(s.registration_fee_paid?'مدفوعة ✓':'غير مدفوعة')+'</b></p>'+
   '<div style="text-align:center;margin:16px 0;padding:12px;background:#14532d;color:#f3ead0;border-radius:10px">'+
   'التقدير العام<br><b style="font-size:30px">'+grade+'</b></div>'+
   '<div style="display:flex;justify-content:space-between;text-align:center;margin-top:20px">'+
   '<div>المعلم<br><span dir="ltr" style="color:#555">L\'ENSEIGNANT</span><br><br>...............</div>'+
   '<div>ولي الأمر<br><span dir="ltr" style="color:#555">LE PARENT</span><br><br>...............</div>'+
   '<div>مدير المركز<br><span dir="ltr" style="color:#555">LE DIRECTEUR</span><br><br>...............</div></div>'+
   '<p style="text-align:center;margin:18px -26px -26px;padding:8px;background:#14532d;color:#f3ead0;border-radius:0 0 11px 11px">'+
   'بارك الله في الطالب وأهله · Qu\'Allah bénisse l\'élève et sa famille</p>'+
   '</div>'+
   '<div class="modal-actions"><button class="btn primary" onclick="window.print()">طباعة التقرير</button>'+
   '<button class="btn secondary" data-action="close-modal">إغلاق</button></div>'+
   '</div></div>');
  translatePage();
 };
}
function addAnnualBtn(){
 if(document.querySelector('#annualBtn'))return;
 const nav=document.querySelector('.sidebar nav')||
  document.querySelector('aside nav')||document.querySelector('nav');
 if(!nav)return;
 const sample=[...nav.querySelectorAll('button')]
  .find(b=>!['lateMenuBtn','printMenuBtn','installBtn','darkBtn'].includes(b.id));
 const b=document.createElement('button');
 b.id='annualBtn';b.textContent='🎓 التقرير السنوي';
 if(sample)b.className=sample.className.replace(/\bactive\b/g,'').trim();
 b.onclick=annualReport;
 nav.appendChild(b);
 translatePage();
}
setInterval(addAnnualBtn,2500);
addAnnualBtn();
// ===== شهادة إتمام الحفظ =====
Object.assign(FR,{'🏅 شهادة إتمام':'🏅 Certificat d\'achèvement',
'ما الذي أتمّه؟':'Qu\'a-t-il achevé ?',
'إصدار الشهادة':'Délivrer le certificat',
'طباعة الشهادة':'Imprimer le certificat'});
async function gradCert(){
 const {data:students}=await db.from('students')
  .select('id,full_name,matricule,student_code').eq('status','active').limit(500);
 $('#modal')?.remove();
 $('#pageContent').insertAdjacentHTML('beforeend',
  '<div class="modal-backdrop" id="modal"><div class="modal-card">'+
  '<div class="modal-head"><h2>🏅 شهادة إتمام</h2>'+
  '<button type="button" class="icon-btn" data-action="close-modal">×</button></div>'+
  '<label>اختر الطالب<select id="certStudent" style="width:100%;padding:10px;margin:8px 0">'+
  (students||[]).map(s=>'<option value="'+s.id+'">'+
   esc(matricule(s))+' - '+esc(s.full_name)+'</option>').join('')+
  '</select></label>'+
  '<label>ما الذي أتمّه؟<input id="certWhat" value="حفظ جزء عمّ" '+
  'style="width:100%;padding:10px;margin:8px 0"></label>'+
  '<div class="modal-actions"><button class="btn primary" id="certGo">إصدار الشهادة</button></div>'+
  '</div></div>');
 translatePage();
 document.querySelector('#certGo').onclick=()=>{
  const sel=document.querySelector('#certStudent');
  const name=sel.options[sel.selectedIndex].textContent.split(' - ').slice(1).join(' - ');
  const mat=sel.options[sel.selectedIndex].textContent.split(' - ')[0];
  const what=document.querySelector('#certWhat').value;
  $('#modal')?.remove();
  $('#pageContent').insertAdjacentHTML('beforeend',
   '<div class="modal-backdrop" id="modal"><div class="modal-card" style="max-width:820px">'+
   '<div class="modal-head"><h2>🏅 شهادة إتمام</h2>'+
   '<button type="button" class="icon-btn" data-action="close-modal">×</button></div>'+
   '<div style="background:#fffdf3;border:4px double #c9a227;border-radius:16px;padding:34px;color:#1c3a2a;text-align:center">'+
   '<div style="font-size:44px">۞</div>'+
   '<p style="margin:0"><b style="font-size:28px;color:#14532d">مركز مجمع الخير</b><br>'+
   'لتحفيظ القرآن الكريم والتعليم الأساسي<br>'+
   '<span dir="ltr" style="color:#8a6d1a;letter-spacing:1px">CENTRE MADJMOU AL-KHAIR · MALIKA - DAKAR</span></p>'+
   '<h3 style="color:#14532d;font-size:36px;margin:20px 0 2px">شهادة إتمام</h3>'+
   '<p dir="ltr" style="color:#8a6d1a;letter-spacing:3px;margin:0">CERTIFICAT D\'ACHÈVEMENT</p>'+
   '<p style="font-size:19px;margin-top:22px">يشهد مركز مجمع الخير بأن الطالب</p>'+
   '<p style="font-size:34px;color:#14532d;margin:6px 0"><b>'+esc(name)+'</b></p>'+
   '<p>matricule: <b>'+esc(mat)+'</b></p>'+
   '<p style="font-size:20px">قد أتمّ بنجاح<br><b style="font-size:26px;color:#8a6d1a">'+esc(what)+'</b></p>'+
   '<p>نسأل الله أن يبارك له فيما حفظ، وأن يجعله من أهل القرآن الذين هم أهل الله وخاصته</p>'+
   '<p>التاريخ: <b>'+today()+'</b></p>'+
   '<div style="display:flex;justify-content:space-between;margin-top:26px">'+
   '<div>المحفّظ<br><span dir="ltr" style="color:#555">LE MOUHAFFIZ</span><br><br>...............</div>'+
   '<div style="font-size:40px">🏅</div>'+
   '<div>مدير المركز<br><span dir="ltr" style="color:#555">LE DIRECTEUR</span><br><br>...............</div></div>'+
   '</div>'+
   '<div class="modal-actions"><button class="btn primary" onclick="window.print()">طباعة الشهادة</button>'+
   '<button class="btn secondary" data-action="close-modal">إغلاق</button></div>'+
   '</div></div>');
  translatePage();
 };
}
function addCertBtn(){
 if(document.querySelector('#certBtn'))return;
 const nav=document.querySelector('.sidebar nav')||
  document.querySelector('aside nav')||document.querySelector('nav');
 if(!nav)return;
 const sample=[...nav.querySelectorAll('button')]
  .find(b=>!['lateMenuBtn','printMenuBtn','installBtn','darkBtn','annualBtn'].includes(b.id));
 const b=document.createElement('button');
 b.id='certBtn';b.textContent='🏅 شهادة إتمام';
 if(sample)b.className=sample.className.replace(/\bactive\b/g,'').trim();
 b.onclick=gradCert;
 nav.appendChild(b);
 translatePage();
}
setInterval(addCertBtn,2500);
addCertBtn();
// ===== عرض المستخدمين والصلاحيات =====
Object.assign(FR,{'👥 الحسابات الموجودة':'👥 Comptes existants',
'الاسم':'Nom','الدور':'Rôle','مدير':'Directeur',
'معلم':'Enseignant','محاسب':'Comptable'});
async function addUsersList(){
 const c=document.querySelector('#pageContent');
 if(!c||page!=='users'||document.querySelector('#usersPanel'))return;
 c.insertAdjacentHTML('beforeend',
  '<section class="panel" id="usersPanel"><h3>👥 الحسابات الموجودة</h3><div id="usersBody">...</div></section>');
 translatePage();
 const {data,error}=await db.from('profiles').select('*').limit(100);
 const body=document.querySelector('#usersBody');
 if(!body)return;
 if(error||!data?.length){
  body.innerHTML='<p>—</p>';return;
 }
 const roleName=r=>r==='director'?'مدير 🏆':
  r==='teacher'?'معلم ۞':r==='accountant'?'محاسب 💰':r;
 body.innerHTML='<div class="table-wrap"><table><thead><tr>'+
  '<th>الاسم</th><th>الدور</th></tr></thead><tbody>'+
  data.map(p=>'<tr><td><b>'+
   esc(p.full_name||p.name||p.username||'—')+'</b></td><td>'+
   roleName(p.role)+'</td></tr>').join('')+
  '</tbody></table></div>';
 translatePage();
}
setInterval(addUsersList,2500);
addUsersList();
// ===== تطوير شكل الشاشة =====
(function upgradeUI(){
 if(document.querySelector('#uiUpgrade'))return;
 const st=document.createElement('style');
 st.id='uiUpgrade';
 st.textContent=`
 @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;800&family=Amiri:wght@700&display=swap');
 body{font-family:'Cairo',sans-serif!important;
  background:linear-gradient(160deg,#f7f1dc,#eef5ee 55%,#f7f1dc)!important}
 h1,h2,h3{font-family:'Amiri','Cairo',serif!important;color:#14532d!important}
 aside,.sidebar{background:linear-gradient(180deg,#0d3b22,#14532d 60%,#1a6b3c)!important;
  box-shadow:4px 0 18px rgba(20,83,45,.35)!important}
 aside button,.sidebar button{border-radius:12px!important;margin:3px 8px!important;
  transition:.25s!important;font-weight:600!important}
 aside button:hover,.sidebar button:hover{background:rgba(201,162,39,.25)!important;
  transform:translateX(-3px)}
 aside button.active,.sidebar button.active{
  background:linear-gradient(90deg,#c9a227,#e6c65c)!important;color:#14532d!important;
  box-shadow:0 4px 12px rgba(201,162,39,.5)!important}
 .panel,.card,.stat-card{background:linear-gradient(180deg,#fffdf3,#fff)!important;
  border:1px solid #e3d5a3!important;border-radius:18px!important;
  box-shadow:0 6px 18px rgba(20,83,45,.10)!important;transition:.25s!important}
 .panel:hover,.card:hover,.stat-card:hover{transform:translateY(-3px);
  box-shadow:0 12px 26px rgba(20,83,45,.16)!important}
 .btn{border-radius:12px!important;font-weight:700!important;transition:.2s!important}
 .btn:hover{transform:translateY(-2px);filter:brightness(1.07)}
 .btn.primary{background:linear-gradient(90deg,#14532d,#1f7a44)!important;
  box-shadow:0 5px 14px rgba(20,83,45,.35)!important}
 input,select,textarea{border-radius:12px!important;border:2px solid #d9c98a!important;
  padding:10px!important;transition:.2s!important}
 input:focus,select:focus,textarea:focus{border-color:#c9a227!important;
  box-shadow:0 0 0 4px rgba(201,162,39,.22)!important;outline:none!important}
 table{border-collapse:separate!important;border-spacing:0!important}
 thead th{background:linear-gradient(90deg,#14532d,#1f7a44)!important;
  color:#f3ead0!important;padding:12px!important}
 tbody tr{transition:.15s}
 tbody tr:nth-child(even){background:#faf5e2!important}
 tbody tr:hover{background:#f0e6c2!important}
 tbody td{padding:10px!important;border-bottom:1px solid #eee3bb!important}
 .modal-card{border-radius:20px!important;border:3px double #c9a227!important;
  box-shadow:0 24px 60px rgba(0,0,0,.35)!important;
  animation:pop .3s ease}
 @keyframes pop{from{opacity:0;transform:scale(.94) translateY(14px)}
  to{opacity:1;transform:none}}
 #pageContent{animation:fadeIn .45s ease}
 @keyframes fadeIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
 ::-webkit-scrollbar{width:9px;height:9px}
 ::-webkit-scrollbar-thumb{background:#c9a227;border-radius:20px}
 ::-webkit-scrollbar-track{background:#f3ead0}
 `;
 document.head.appendChild(st);
})();
// ===== الشريط العلوي: التاريخ الهجري والساعة =====
function addTopBar(){
 const c=document.querySelector('#pageContent');
 if(!c||document.querySelector('#topBar'))return;
 const hijri=new Intl.DateTimeFormat(
  LANG==='fr'?'fr-TN-u-ca-islamic':'ar-SA-u-ca-islamic',
  {day:'numeric',month:'long',year:'numeric'}).format(new Date());
 const bar=document.createElement('div');
 bar.id='topBar';
 bar.style.cssText='display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;background:linear-gradient(90deg,#14532d,#1f7a44);color:#f3ead0;border-radius:16px;padding:12px 18px;margin-bottom:14px;box-shadow:0 6px 18px rgba(20,83,45,.3)';
 bar.innerHTML='<b style="font-size:19px">۞ مركز مجمع الخير</b>'+
  '<span>'+hijri+'</span>'+
  '<b id="liveClock" dir="ltr" style="font-size:19px;color:#e6c65c"></b>';
 c.prepend(bar);
 const tick=()=>{
  const el=document.querySelector('#liveClock');
  if(el)el.textContent=new Date().toLocaleTimeString('fr-FR');
 };
 tick();setInterval(tick,1000);
}
setInterval(addTopBar,2500);
addTopBar();
// ===== إصلاح ألوان البطاقات + إحصائيات احترافية =====
(function fixCards(){
 const st=document.createElement('style');
 st.textContent=`
 .panel,.card,.stat-card{color:#1c3a2a!important}
 .panel *,.card *,.stat-card *{color:inherit}
 .stat-card b,.stat-card strong{color:#14532d!important}
 `;
 document.head.appendChild(st);
})();
Object.assign(FR,{'📊 إحصائيات المركز':'📊 Statistiques du centre',
'كل الطلاب':'Tous les élèves','طلاب التحفيظ':'Élèves du Coran',
'طلاب المدرسة':'Élèves de l\'école','مداخيل الشهر':'Revenus du mois',
'حاضر اليوم':'Présents aujourd\'hui','غائب اليوم':'Absents aujourd\'hui'});
async function addProStats(){
 const c=document.querySelector('#pageContent');
 if(!c||document.querySelector('#proStats'))return;
 if(!['dashboard','home',''].includes(page)&&
  !/وصول سريع|Accès rapide/.test(c.textContent))return;
 const box=document.createElement('section');
 box.id='proStats';
 box.innerHTML='<h3>📊 إحصائيات المركز</h3><div id="proStatsGrid" '+
  'style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px"></div>';
 const top=document.querySelector('#topBar');
 if(top)top.after(box);else c.prepend(box);
 translatePage();
 const monthStart=today().slice(0,8)+'01';
 const [students,pays,att]=await Promise.all([
  db.from('students').select('section').eq('status','active').limit(2000),
  db.from('payments').select('amount_paid')
   .gte('payment_date',monthStart).limit(2000),
  db.from('attendance').select('status')
   .eq('attendance_date',today()).limit(2000)]);
 const all=(students.data||[]).length;
 const quran=(students.data||[]).filter(s=>s.section!=='school').length;
 const school=all-quran;
 const income=(pays.data||[]).reduce((a,p)=>a+Number(p.amount_paid||0),0);
 const present=(att.data||[]).filter(a=>a.status==='present').length;
 const absent=(att.data||[]).filter(a=>a.status==='absent').length;
 const card=(icon,label,val,from,to)=>
  '<div style="background:linear-gradient(140deg,'+from+','+to+');color:#fff;'+
  'border-radius:18px;padding:18px;box-shadow:0 10px 22px rgba(0,0,0,.22);'+
  'transition:.25s" onmouseover="this.style.transform=\'translateY(-4px) scale(1.02)\'" '+
  'onmouseout="this.style.transform=\'none\'">'+
  '<div style="font-size:34px">'+icon+'</div>'+
  '<div style="opacity:.92">'+label+'</div>'+
  '<b style="font-size:30px">'+val+'</b></div>';
 const grid=document.querySelector('#proStatsGrid');
 if(grid)grid.innerHTML=
  card('👥','كل الطلاب',all,'#14532d','#1f7a44')+
  card('۞','طلاب التحفيظ',quran,'#8a6d1a','#c9a227')+
  card('🎒','طلاب المدرسة',school,'#1d4ed8','#38bdf8')+
  card('💰','مداخيل الشهر',money(income),'#7c2d12','#ea580c')+
  card('✓','حاضر اليوم',present,'#065f46','#10b981')+
  card('🚫','غائب اليوم',absent,'#7f1d1d','#ef4444');
 translatePage();
}
setInterval(addProStats,2500);
addProStats();
// ===== إبراز اسم المركز بالذهبي المضيء =====
function highlightCenterName(){
 document.querySelectorAll('h1,h2,h3').forEach(h=>{
  if(/مجمع الخير|MADJMOU|Madjmou/.test(h.textContent)&&
     !h.dataset.gold){
   h.dataset.gold='1';
   h.style.cssText='color:#f5d76e!important;font-size:46px!important;'+
    'font-weight:800!important;line-height:1.5!important;'+
    'text-shadow:0 2px 0 #8a6d1a,0 4px 18px rgba(245,215,110,.55),'+
    '0 0 42px rgba(201,162,39,.45)!important;'+
    'letter-spacing:.5px!important';
   if(!h.textContent.includes('۞'))
    h.textContent='۞ '+h.textContent.trim()+' ۞';
  }
 });
}
setInterval(highlightCenterName,1500);
highlightCenterName();
// ===== زر لغة واحد في الأعلى + ترجمة كاملة =====
Object.assign(FR,{
'إدارة مركز مجمع الخير':'Gestion du Centre Madjmou Al-Khair',
'۞ إدارة مركز مجمع الخير ۞':'۞ Gestion du Centre Madjmou Al-Khair ۞',
'نظام متكامل لإدارة الطلاب والتحفيظ والمدرسة والمدفوعات والحضور.':
 'Système complet pour gérer les élèves, la mémorisation, l\'école, les paiements et la présence.',
'وصول سريع':'Accès rapide',
'اختر قسماً لبدء العمل.':'Choisissez une section pour commencer.',
'الطلاب':'Élèves','إدارة ملفات الطلاب':'Gestion des dossiers des élèves',
'تحفيظ القرآن':'Mémorisation du Coran',
'متابعة الحفظ والمراجعة':'Suivi de la mémorisation et de la révision',
'المدرسة':'École','الأقسام والمواد والدرجات':'Classes, matières et notes',
'المدفوعات':'Paiements','الرسوم والفواتير':'Frais et factures',
'الحضور والغياب':'Présence et absence',
'تسجيل الحضور اليومي':'Enregistrement de la présence quotidienne',
'مركز مجمع الخير':'Centre Madjmou Al-Khair',
'۞ مركز مجمع الخير':'۞ Centre Madjmou Al-Khair',
'السبت':'Samedi','الأحد':'Dimanche','الاثنين':'Lundi',
'الثلاثاء':'Mardi','الأربعاء':'Mercredi','الخميس':'Jeudi','الجمعة':'Vendredi',
'يناير':'janvier','فبراير':'février','مارس':'mars','أبريل':'avril',
'مايو':'mai','يونيو':'juin','يوليو':'juillet','أغسطس':'août',
'سبتمبر':'septembre','أكتوبر':'octobre','نوفمبر':'novembre','ديسمبر':'décembre',
'رجب':'Rajab','شعبان':'Chaabane','رمضان':'Ramadan','شوال':'Chawwal',
'محرم':'Mouharram','صفر':'Safar','ذو القعدة':'Dhou al-qiada',
'ذو الحجة':'Dhou al-hijja','هـ':'H'});
function fixLangBtn(){
 const btns=[...document.querySelectorAll('button')]
  .filter(b=>/^(العربية|Français|FR|AR|🌐)/.test(b.textContent.trim())||
   /Français|العربية/.test(b.textContent)&&b.textContent.length<25);
 if(!btns.length)return;
 const main=btns[0];
 btns.slice(1).forEach(b=>b.style.display='none');
 if(main.dataset.moved)return;
 main.dataset.moved='1';
 main.style.cssText='position:fixed;top:12px;inset-inline-end:14px;z-index:9999;'+
  'background:linear-gradient(90deg,#c9a227,#e6c65c);color:#14532d;'+
  'border:none;border-radius:30px;padding:10px 20px;font-weight:800;'+
  'font-size:16px;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.3)';
 document.body.appendChild(main);
}
setInterval(()=>{fixLangBtn();translatePage();},2000);
fixLangBtn();
// ===== جدول بيانات الميزانية وأكبر المصاريف =====
Object.assign(FR,{'🧾 بيانات الميزانية الشهرية':'🧾 Données du budget mensuel',
'الفرق':'Écart','البند':'Poste','المبلغ':'Montant',
'أكبر 5 مصاريف':'Les 5 principaux postes de dépenses',
'لا مصاريف مسجلة هذا الشهر':'Aucune dépense enregistrée ce mois'});
async function addBudgetData(){
 const panel=document.querySelector('#budgetPanel');
 if(!panel||document.querySelector('#budgetData'))return;
 const box=document.createElement('div');
 box.id='budgetData';
 box.innerHTML='<h4>🧾 بيانات الميزانية الشهرية</h4><div id="budgetDataBody">...</div>';
 panel.appendChild(box);
 translatePage();
 const monthStart=today().slice(0,8)+'01';
 const [students,pays,exps]=await Promise.all([
  db.from('students').select('*').eq('status','active').limit(2000),
  db.from('payments').select('amount_paid')
   .gte('payment_date',monthStart).limit(2000),
  db.from('expenses').select('*')
   .gte('expense_date',monthStart).limit(2000)]);
 const estRev=(students.data||[]).reduce((a,s)=>
  a+Number(s.monthly_fee||s.fee||s.tuition||5000),0);
 const realRev=(pays.data||[]).reduce((a,p)=>a+Number(p.amount_paid||0),0);
 const realExp=(exps.data||[]).reduce((a,e)=>
  a+Number(e.amount||e.amount_paid||0),0);
 const row=(label,est,real)=>'<tr><td><b>'+label+'</b></td><td>'+
  money(est)+'</td><td><b>'+money(real)+'</b></td><td style="color:'+
  (real-est>=0?'#14532d':'#b91c1c')+'"><b>'+
  (real-est>=0?'+':'')+money(real-est)+'</b></td></tr>';
 const byCat={};
 (exps.data||[]).forEach(e=>{
  const k=e.category||e.title||e.description||e.name||'—';
  byCat[k]=(byCat[k]||0)+Number(e.amount||e.amount_paid||0);
 });
 const top5=Object.entries(byCat).sort((a,b)=>b[1]-a[1]).slice(0,5);
 const body=document.querySelector('#budgetDataBody');
 if(body)body.innerHTML=
  '<div class="table-wrap"><table><thead><tr><th>البند</th><th>المتوقع</th>'+
  '<th>الحقيقي</th><th>الفرق</th></tr></thead><tbody>'+
  row('المداخيل',estRev,realRev)+
  row('المصاريف',realExp,realExp)+
  row('الرصيد',estRev-realExp,realRev-realExp)+
  '</tbody></table></div>'+
  '<h4>أكبر 5 مصاريف</h4>'+
  (top5.length
   ?'<div class="table-wrap"><table><thead><tr><th>#</th><th>البند</th><th>المبلغ</th></tr></thead><tbody>'+
    top5.map((t,i)=>'<tr><td>'+(i+1)+'</td><td><b>'+esc(t[0])+
     '</b></td><td>'+money(t[1])+'</td></tr>').join('')+
    '</tbody></table></div>'
   :'<p>لا مصاريف مسجلة هذا الشهر</p>');
 translatePage();
}
setInterval(addBudgetData,2500);
addBudgetData();
// ===== جدول بيانات الميزانية وأكبر المصاريف =====
Object.assign(FR,{'🧾 بيانات الميزانية الشهرية':'🧾 Données du budget mensuel',
'الفرق':'Écart','البند':'Poste','المبلغ':'Montant',
'أكبر 5 مصاريف':'Les 5 principaux postes de dépenses',
'لا مصاريف مسجلة هذا الشهر':'Aucune dépense enregistrée ce mois'});
async function addBudgetData(){
 const panel=document.querySelector('#budgetPanel');
 if(!panel||document.querySelector('#budgetData'))return;
 const box=document.createElement('div');
 box.id='budgetData';
 box.innerHTML='<h4>🧾 بيانات الميزانية الشهرية</h4><div id="budgetDataBody">...</div>';
 panel.appendChild(box);
 translatePage();
 const monthStart=today().slice(0,8)+'01';
 const [students,pays,exps]=await Promise.all([
  db.from('students').select('*').eq('status','active').limit(2000),
  db.from('payments').select('amount_paid')
   .gte('payment_date',monthStart).limit(2000),
  db.from('expenses').select('*')
   .gte('expense_date',monthStart).limit(2000)]);
 const estRev=(students.data||[]).reduce((a,s)=>
  a+Number(s.monthly_fee||s.fee||s.tuition||5000),0);
 const realRev=(pays.data||[]).reduce((a,p)=>a+Number(p.amount_paid||0),0);
 const realExp=(exps.data||[]).reduce((a,e)=>
  a+Number(e.amount||e.amount_paid||0),0);
 const row=(label,est,real)=>'<tr><td><b>'+label+'</b></td><td>'+
  money(est)+'</td><td><b>'+money(real)+'</b></td><td style="color:'+
  (real-est>=0?'#14532d':'#b91c1c')+'"><b>'+
  (real-est>=0?'+':'')+money(real-est)+'</b></td></tr>';
 const byCat={};
 (exps.data||[]).forEach(e=>{
  const k=e.category||e.title||e.description||e.name||'—';
  byCat[k]=(byCat[k]||0)+Number(e.amount||e.amount_paid||0);
 });
 const top5=Object.entries(byCat).sort((a,b)=>b[1]-a[1]).slice(0,5);
 const body=document.querySelector('#budgetDataBody');
 if(body)body.innerHTML=
  '<div class="table-wrap"><table><thead><tr><th>البند</th><th>المتوقع</th>'+
  '<th>الحقيقي</th><th>الفرق</th></tr></thead><tbody>'+
  row('المداخيل',estRev,realRev)+
  row('المصاريف',realExp,realExp)+
  row('الرصيد',estRev-realExp,realRev-realExp)+
  '</tbody></table></div>'+
  '<h4>أكبر 5 مصاريف</h4>'+
  (top5.length
   ?'<div class="table-wrap"><table><thead><tr><th>#</th><th>البند</th><th>المبلغ</th></tr></thead><tbody>'+
    top5.map((t,i)=>'<tr><td>'+(i+1)+'</td><td><b>'+esc(t[0])+
     '</b></td><td>'+money(t[1])+'</td></tr>').join('')+
    '</tbody></table></div>'
   :'<p>لا مصاريف مسجلة هذا الشهر</p>');
 translatePage();
}
setInterval(addBudgetData,2500);
addBudgetData();
