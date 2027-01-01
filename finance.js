import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const sb = createClient(window.APP_CONFIG.supabaseUrl, window.APP_CONFIG.supabaseAnonKey);
const fmt = n => new Intl.NumberFormat('fr-FR').format(Math.round(n)) + ' FCFA';
const COLORS = ['#145c3b','#c9a227','#2e7d5b','#8a6d1f','#57a773','#d4b84a','#1b4332','#a3b18a'];

async function loadFinance() {
  const title = document.getElementById('pageTitle');
  const content = document.getElementById('pageContent');
  if (!title || !content || title.textContent.trim() !== 'لوحة التحكم') return;
  if (document.getElementById('financeSection')) return;

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const sixStart = new Date(now.getFullYear(), now.getMonth() - 5, 1).toISOString();

  const [pay, exp] = await Promise.all([
    sb.from('payments').select('amount_paid, paid_at').gte('paid_at', sixStart),
    sb.from('expenses').select('amount, expense_date, category').gte('expense_date', sixStart.slice(0,10))
  ]);
  if (pay.error || exp.error) return;
  if (document.getElementById('financeSection')) return;

  const inMonth = d => { const x = new Date(d); return x.getFullYear() === now.getFullYear() && x.getMonth() === now.getMonth(); };
  const income = pay.data.filter(p => inMonth(p.paid_at)).reduce((s,p) => s + (+p.amount_paid || 0), 0);
  const expense = exp.data.filter(e => inMonth(e.expense_date)).reduce((s,e) => s + (+e.amount || 0), 0);
  const net = income - expense;

  const months = [...Array(6)].map((_, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1));
  const mName = d => d.toLocaleDateString('ar', { month: 'short' });
  const sumM = (rows, dateKey, amtKey, m) => rows.filter(r => { const x = new Date(r[dateKey]); return x.getFullYear() === m.getFullYear() && x.getMonth() === m.getMonth(); }).reduce((s,r) => s + (+r[amtKey] || 0), 0);
  const incM = months.map(m => sumM(pay.data, 'paid_at', 'amount_paid', m));
  const expM = months.map(m => sumM(exp.data, 'expense_date', 'amount', m));
  const max = Math.max(...incM, ...expM, 1);

  const cats = {};
  exp.data.filter(e => inMonth(e.expense_date)).forEach(e => { const c = e.category || 'أخرى'; cats[c] = (cats[c] || 0) + (+e.amount || 0); });
  const catList = Object.entries(cats).sort((a,b) => b[1] - a[1]);
  let acc = 0;
  const donut = expense ? catList.map(([c,v], i) => { const a = acc / expense * 360; acc += v; return `${COLORS[i % COLORS.length]} ${a}deg ${acc / expense * 360}deg`; }).join(',') : '#e5e0d0 0deg 360deg';

  const sec = document.createElement('section');
  sec.id = 'financeSection';
  sec.style.cssText = 'margin-top:18px;background:#fff;border:1px solid #e7dfc8;border-radius:16px;padding:18px';
  sec.innerHTML = `
    <h3 style="margin:0 0 14px;color:#145c3b">الوضع المالي — هذا الشهر</h3>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px">
      <div style="background:#eef6f0;border-radius:12px;padding:14px"><small>المداخيل</small><div style="font-size:20px;font-weight:700;color:#145c3b">${fmt(income)}</div></div>
      <div style="background:#fdf3e3;border-radius:12px;padding:14px"><small>المصاريف</small><div style="font-size:20px;font-weight:700;color:#8a6d1f">${fmt(expense)}</div></div>
      <div style="background:${net >= 0 ? '#eef6f0' : '#fdecec'};border-radius:12px;padding:14px"><small>الصافي</small><div style="font-size:20px;font-weight:700;color:${net >= 0 ? '#145c3b' : '#b3261e'}">${fmt(net)}</div></div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px;margin-top:18px">
      <div>
        <b>المداخيل والمصاريف — آخر 6 أشهر</b>
        <div style="display:flex;align-items:flex-end;gap:10px;height:150px;margin-top:12px;border-bottom:1px solid #ddd">
          ${months.map((m,i) => `<div style="flex:1;text-align:center"><div style="display:flex;align-items:flex-end;justify-content:center;gap:3px;height:120px"><div title="${fmt(incM[i])}" style="width:14px;background:#145c3b;border-radius:4px 4px 0 0;height:${incM[i]/max*100}%"></div><div title="${fmt(expM[i])}" style="width:14px;background:#c9a227;border-radius:4px 4px 0 0;height:${expM[i]/max*100}%"></div></div><small>${mName(m)}</small></div>`).join('')}
        </div>
        <small><span style="color:#145c3b">■</span> مداخيل &nbsp; <span style="color:#c9a227">■</span> مصاريف</small>
      </div>
      <div>
        <b>مصاريف هذا الشهر حسب الصنف</b>
        <div style="display:flex;gap:16px;align-items:center;margin-top:12px;flex-wrap:wrap">
          <div style="width:120px;height:120px;border-radius:50%;background:conic-gradient(${donut});display:grid;place-items:center"><div style="width:70px;height:70px;border-radius:50%;background:#fff;display:grid;place-items:center;font-size:11px;text-align:center">${fmt(expense)}</div></div>
          <div>${catList.length ? catList.map(([c,v],i) => `<div><span style="color:${COLORS[i % COLORS.length]}">■</span> ${c}: <b>${fmt(v)}</b></div>`).join('') : '<small>لا مصاريف هذا الشهر بعد</small>'}</div>
        </div>
      </div>
    </div>`;
  content.appendChild(sec);
}

new MutationObserver(() => loadFinance()).observe(document.getElementById('pageContent'), { childList: true });
loadFinance();
