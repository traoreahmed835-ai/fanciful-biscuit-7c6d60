import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const cfg = window.APP_CONFIG || {};
if (cfg.supabaseUrl && cfg.supabaseAnonKey) {
  const db = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const today = () => new Date().toISOString().slice(0,10);
  const money = n => new Intl.NumberFormat('fr-FR').format(Number(n||0)) + ' FCFA';
  const waLink = (phone, msg) => {
    let p = String(phone||'').replace(/\D/g,'');
    if (p.length === 9 && p.startsWith('7')) p = '221' + p;
    return p ? `https://wa.me/${p}?text=${encodeURIComponent(msg)}` : null;
  };

  const style = document.createElement('style');
  style.textContent = `
    #notifWrap{position:relative}
    #notifBtn{position:relative;font-size:20px}
    #notifBadge{position:absolute;top:-4px;inset-inline-start:-4px;background:#c0392b;color:#fff;border-radius:50%;min-width:20px;height:20px;font-size:12px;font-weight:bold;display:flex;align-items:center;justify-content:center;padding:0 4px}
    #notifBadge.pulse{animation:notifPulse 1.2s infinite}
    @keyframes notifPulse{0%{transform:scale(1)}50%{transform:scale(1.25)}100%{transform:scale(1)}}
    #notifPanel{position:absolute;top:48px;inset-inline-end:0;width:min(380px,92vw);max-height:75vh;overflow:auto;background:#fff;color:#222;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.25);z-index:999;padding:10px}
    #notifPanel h3{margin:6px 8px 10px;color:#145c3b}
    .notif-item{border:1px solid #e5e5e5;border-inline-start:5px solid #145c3b;border-radius:10px;padding:10px;margin:8px 0;background:#fafafa}
    .notif-item.warn{border-inline-start-color:#c0392b;background:#fdf2f2}
    .notif-item.gold{border-inline-start-color:#c9a227;background:#fdf9ec}
    .notif-item b{display:block;margin-bottom:3px}
    .notif-item small{color:#666}
    .notif-wa{display:inline-block;margin-top:7px;background:#25d366;color:#fff;text-decoration:none;padding:6px 12px;border-radius:20px;font-size:13px;font-weight:bold}
    .notif-empty{text-align:center;color:#777;padding:22px 8px}`;
  document.head.appendChild(style);

  const wrap = document.createElement('div');
  wrap.id = 'notifWrap';
  wrap.innerHTML = `<button class="icon-btn" id="notifBtn" title="الإشعارات">🔔<span id="notifBadge" class="hidden">0</span></button>
    <div id="notifPanel" class="hidden"><h3>🔔 إشعارات المركز</h3><div id="notifList"></div></div>`;
  document.querySelector('.top-actions')?.prepend(wrap);

  const panel = wrap.querySelector('#notifPanel');
  wrap.querySelector('#notifBtn').addEventListener('click', e => { e.stopPropagation(); panel.classList.toggle('hidden'); });
  document.addEventListener('click', e => { if (!wrap.contains(e.target)) panel.classList.add('hidden'); });
  let prevCount = null, audioCtx = null;
  document.addEventListener('click', () => { audioCtx = audioCtx || new AudioContext(); audioCtx.resume(); });
  function beep() { if (!audioCtx) return; const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = 880; g.gain.value = 0.2; o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.4); }
  async function load() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return;
    const { data: me } = await db.from('profiles').select('role').eq('id', session.user.id).single();
    const role = me?.role || '';
    const isBoss = ['director','super_admin'].includes(role);
    const items = [];
    const t = today();
    const weekAgo = new Date(Date.now() - 7*864e5).toISOString();

    if (isBoss) {
      const [{ data: circles }, { data: prog }, { data: staff }] = await Promise.all([
        db.from('circles').select('id,name,teacher_id').eq('active', true),
        db.from('quran_progress').select('recorded_by,progress_type').eq('session_date', t),
        db.from('profiles').select('id,full_name').eq('active', true)
      ]);
      (circles||[]).forEach(c => {
        const teacher = (staff||[]).find(s => s.id === c.teacher_id)?.full_name || 'بدون معلم';
        const mine = (prog||[]).filter(p => p.recorded_by === c.teacher_id);
        if (!mine.some(p => p.progress_type === 'new_memorization'))
          items.push({ cls:'warn', title:`⚠️ ${c.name}: لم يُسجَّل الحفظ الجديد اليوم`, sub:`المعلم: ${teacher}` });
        if (!mine.some(p => p.progress_type === 'revision'))
          items.push({ cls:'gold', title:`🌙 ${c.name}: لم تُسجَّل المراجعة المسائية بعد`, sub:`المعلم: ${teacher}` });
      });
    }

    const { data: newStudents } = await db.from('students')
      .select('full_name,guardian_name,guardian_phone,section,created_at')
      .gte('created_at', weekAgo).order('created_at', { ascending:false }).limit(10);
    (newStudents||[]).forEach(s => {
      const msg = `السلام عليكم ${s.guardian_name||''}، نعلمكم أنه تم تسجيل ابنكم/ابنتكم ${s.full_name} في مركز مجمع الخير لتحفيظ القرآن والتعليم الأساسي بنجاح. بارك الله فيكم. إدارة المركز`;
      items.push({ cls:'', title:`🎉 تسجيل جديد: ${s.full_name}`,
        sub:`القسم: ${s.section==='quran'?'التحفيظ':'المدرسة'} · الولي: ${s.guardian_name||'—'} · ${s.guardian_phone||'بدون رقم'}`,
        wa: waLink(s.guardian_phone, msg), waLabel:'إرسال تأكيد التسجيل للولي' });
    });

    const { data: absents } = await db.from('attendance')
      .select('status,students(full_name,guardian_name,guardian_phone)')
      .eq('attendance_date', t).in('status', ['absent','late']).limit(20);
    (absents||[]).forEach(a => {
      const s = a.students || {};
      const msg = `السلام عليكم ${s.guardian_name||''}، نعلمكم أن ${s.full_name||''} ${a.status==='absent'?'غاب اليوم':'تأخر اليوم'} عن مركز مجمع الخير. نرجو التواصل مع الإدارة. بارك الله فيكم.`;
      items.push({ cls:'warn', title:`${a.status==='absent'?'🚫 غياب':'⏰ تأخر'} اليوم: ${s.full_name||''}`,
        sub:`الولي: ${s.guardian_name||'—'} · ${s.guardian_phone||'بدون رقم'}`,
        wa: waLink(s.guardian_phone, msg), waLabel:'إخبار الولي عبر واتساب' });
    });

    if (['director','super_admin','accountant'].includes(role)) {
      const { data: pays } = await db.from('payments')
        .select('amount_paid,receipt_number,created_at,students(full_name,guardian_name,guardian_phone)')
        .gte('created_at', weekAgo).order('created_at', { ascending:false }).limit(10);
      (pays||[]).forEach(p => {
        const s = p.students || {};
        const msg = `السلام عليكم ${s.guardian_name||''}، تم استلام مبلغ ${money(p.amount_paid)} عن ${s.full_name||''} في مركز مجمع الخير. رقم الإيصال: ${p.receipt_number}. جزاكم الله خيراً.`;
        items.push({ cls:'gold', title:`💰 دفعة جديدة: ${money(p.amount_paid)}`,
          sub:`الطالب: ${s.full_name||''} · إيصال ${p.receipt_number}`,
          wa: waLink(s.guardian_phone, msg), waLabel:'إرسال وصل الدفع للولي' });
      });
    }
    if (['director','super_admin','accountant'].includes(role)) {
      const now = new Date();
      const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const next = new Date(now.getFullYear(), now.getMonth(), 1);
      const iso = d => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-01';
      const monthAr = prev.toLocaleDateString('ar', { month:'long', year:'numeric' });
      const monthFr = prev.toLocaleDateString('fr', { month:'long', year:'numeric' });
      const [{ data: studs }, { data: paid }] = await Promise.all([
        db.from('students').select('id,full_name,guardian_name,guardian_phone,enrollment_date')
          .eq('section','quran').eq('status','active').lt('enrollment_date', iso(next)),
        db.from('payments').select('student_id,amount_paid')
          .gte('billing_month', iso(prev)).lt('billing_month', iso(next)).gt('amount_paid', 0)
      ]);
      const paidIds = new Set((paid||[]).map(p => p.student_id));
      (studs||[]).filter(s => !paidIds.has(s.id)).forEach(s => {
        const msg = `السلام عليكم ورحمة الله وبركاته

مركز مجمع الخير لتحفيظ القرآن الكريم والتعليم الأساسي – ملكا، دكار

وليَّ الأمر الكريم، نذكّركم بأن الرسوم الشهرية الخاصة بابنكم ${s.full_name} عن شهر ${monthAr} لم تُسدَّد بعد.

نرجو منكم التكرم بتسديدها في أقرب وقت ممكن، حرصًا على انتظام أمور المركز واستمرار العملية التعليمية.

جزاكم الله خيرًا، وبارك الله فيكم وفي أبنائكم.

ــــــــــــــــــــــــــــ

Assalamou aleykoum,

Centre Madjmou Al-Khair – Malika, Dakar

Cher parent, nous vous rappelons que les frais mensuels de votre enfant ${s.full_name} pour le mois de ${monthFr} ne sont pas encore réglés.

Nous vous prions de bien vouloir effectuer le paiement dans les meilleurs délais, afin de faciliter le bon fonctionnement du centre et la continuité des activités éducatives.

Merci pour votre compréhension et votre collaboration. Qu’Allah vous récompense.`;
        items.push({ cls:'warn', title:`🧾 رسوم ${monthAr} لم تُدفع: ${s.full_name}`,
          sub:`الولي: ${s.guardian_name||'—'} · ${s.guardian_phone||'بدون رقم'}`,
          wa: waLink(s.guardian_phone, msg), waLabel:'إرسال التذكير للولي' });
      });
    }
    const badge = wrap.querySelector('#notifBadge');
    badge.textContent = items.length;    if (prevCount !== null && items.length > prevCount) beep(); prevCount = items.length;
    badge.classList.toggle('hidden', items.length === 0);
    badge.classList.toggle('pulse', items.some(i => i.cls === 'warn'));
    wrap.querySelector('#notifList').innerHTML = items.length
      ? items.map(i => `<div class="notif-item ${i.cls}"><b>${esc(i.title)}</b><small>${esc(i.sub)}</small>${i.wa ? `<br><a class="notif-wa" target="_blank" href="${i.wa}">💬 ${esc(i.waLabel)}</a>` : ''}</div>`).join('')
      : '<div class="notif-empty">✅ لا توجد إشعارات، كل شيء مسجّل</div>';
  }
  load().catch(()=>{});
  setInterval(() => load().catch(()=>{}), 60000);
}
