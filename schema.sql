-- مركز مجمع الخير لتحفيظ القرآن والتعليم الأساسي | ملكا / دكار / السنغال
-- Supabase SQL Editor: نفّذ هذا الملف مرة واحدة على قاعدة بيانات جديدة.
-- تنبيه: لا تضع service_role key في تطبيق المتصفح مطلقاً.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null,
 role text not null check (role in ('director','teacher','accountant')),
 active boolean not null default true,
 created_at timestamptz not null default now()
);
create or replace function public.current_role() returns text language sql stable security definer set search_path=public as $$
 select role from public.profiles where id=auth.uid() and active=true limit 1;
$$;
create or replace function public.is_active_user() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles where id=auth.uid() and active=true);
$$;
create or replace function public.is_director() returns boolean language sql stable security definer set search_path=public as $$
 select public.current_role()='director';
$$;

create table if not exists public.classes (
 id uuid primary key default gen_random_uuid(), name text not null unique,
 academic_year text, teacher_id uuid references public.profiles(id), active boolean not null default true,
 created_at timestamptz not null default now()
);
create table if not exists public.circles (
 id uuid primary key default gen_random_uuid(), name text not null,
 teacher_id uuid references public.profiles(id), room_name text, schedule text,
 active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.students (
 id uuid primary key default gen_random_uuid(), student_code text unique,
 full_name text not null, date_of_birth date,
 gender text check(gender in ('male','female')),
 guardian_name text, guardian_phone text,
 section text not null check(section in ('school','quran')),
 class_id uuid references public.classes(id) on delete set null,
 circle_id uuid references public.circles(id) on delete set null,
 enrollment_date date not null default current_date,
 status text not null default 'active' check(status in ('active','inactive','transferred')),
 notes text, created_at timestamptz not null default now(), created_by uuid references auth.users(id)
);
create table if not exists public.attendance (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.students(id) on delete cascade,
 attendance_date date not null default current_date,
 status text not null check(status in ('present','absent','late','excused')),
 note text, recorded_by uuid references auth.users(id), created_at timestamptz not null default now(),
 unique(student_id,attendance_date)
);
create table if not exists public.quran_progress (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.students(id) on delete cascade,
 surah_number smallint not null check(surah_number between 1 and 114),
 from_ayah smallint not null check(from_ayah>0), to_ayah smallint not null check(to_ayah>=from_ayah),
 progress_type text not null check(progress_type in ('new_memorization','revision')),
 result text not null check(result in ('memorized','not_memorized','needs_revision')),
 session_date date not null default current_date, teacher_note text,
 recorded_by uuid references auth.users(id), created_at timestamptz not null default now()
);
create table if not exists public.fee_settings (
 id uuid primary key default gen_random_uuid(), section text not null check(section in ('school','quran')),
 fee_name text not null, amount numeric(12,2) not null check(amount>=0), currency text not null default 'XOF',
 active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.payments (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.students(id),
 billing_month date not null, amount_due numeric(12,2) not null default 0 check(amount_due>=0),
 amount_paid numeric(12,2) not null default 0 check(amount_paid>=0), paid_at timestamptz,
 receipt_number text not null unique, note text, received_by uuid references auth.users(id),
 created_at timestamptz not null default now()
);
create table if not exists public.salary_payments (
 id uuid primary key default gen_random_uuid(), staff_id uuid not null references public.profiles(id),
 salary_month date not null, amount numeric(12,2) not null check(amount>0), paid_at timestamptz,
 receipt_number text not null unique, note text, paid_by uuid references auth.users(id), created_at timestamptz not null default now()
);
create index if not exists students_name_idx on public.students using gin(to_tsvector('simple',full_name));
create index if not exists attendance_date_idx on public.attendance(attendance_date);
create index if not exists quran_student_date_idx on public.quran_progress(student_id,session_date desc);
create index if not exists payments_month_idx on public.payments(billing_month);

-- RLS: لا توجد سياسات عامة. المدير يدير الكل؛ المعلم يدير بيانات الطلاب/الحضور/التحفيظ؛ المحاسب يدير المدفوعات والرواتب.
do $$ declare t text; begin
 foreach t in array array['profiles','classes','circles','students','attendance','quran_progress','fee_settings','payments','salary_payments'] loop
  execute format('alter table public.%I enable row level security',t);
 end loop;
end $$;

-- الملف الشخصي: المستخدم يقرأ ملفه، والمدير يقرأ الجميع ويعدلهم.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (id=auth.uid() or public.is_director());
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated using(public.is_director()) with check(public.is_director());

-- الجداول التعليمية: جميع الموظفين النشطين يقرؤون، المدير والمعلم يكتبون.
do $$ declare t text; begin
 foreach t in array array['classes','circles','students','attendance','quran_progress'] loop
  execute format('drop policy if exists %I on public.%I',t||'_read',t);
  execute format('create policy %I on public.%I for select to authenticated using(public.is_active_user())',t||'_read',t);
  execute format('drop policy if exists %I on public.%I',t||'_insert',t);
  execute format('create policy %I on public.%I for insert to authenticated with check(public.current_role() in (''director'',''teacher''))',t||'_insert',t);
  execute format('drop policy if exists %I on public.%I',t||'_update',t);
  execute format('create policy %I on public.%I for update to authenticated using(public.current_role() in (''director'',''teacher'')) with check(public.current_role() in (''director'',''teacher''))',t||'_update',t);
  execute format('drop policy if exists %I on public.%I',t||'_delete',t);
  execute format('create policy %I on public.%I for delete to authenticated using(public.is_director())',t||'_delete',t);
 end loop;
end $$;

-- المالية والرواتب: المدير والمحاسب فقط، مع قراءة المدير/المحاسب فقط.
do $$ declare t text; begin
 foreach t in array array['fee_settings','payments','salary_payments'] loop
  execute format('drop policy if exists %I on public.%I',t||'_read',t);
  execute format('create policy %I on public.%I for select to authenticated using(public.current_role() in (''director'',''accountant''))',t||'_read',t);
  execute format('drop policy if exists %I on public.%I',t||'_insert',t);
  execute format('create policy %I on public.%I for insert to authenticated with check(public.current_role() in (''director'',''accountant''))',t||'_insert',t);
  execute format('drop policy if exists %I on public.%I',t||'_update',t);
  execute format('create policy %I on public.%I for update to authenticated using(public.current_role() in (''director'',''accountant'')) with check(public.current_role() in (''director'',''accountant''))',t||'_update',t);
  execute format('drop policy if exists %I on public.%I',t||'_delete',t);
  execute format('create policy %I on public.%I for delete to authenticated using(public.is_director())',t||'_delete',t);
 end loop;
end $$;

-- إنشاء حساب المستخدم يتم من Supabase Authentication ثم إضافة profile بمعرّف Auth UID.
-- لا ننشئ مستخدمين من المتصفح ولا نكشف مفاتيح الخدمة.
