/* landing.jsx – Trang chủ tuyển sinh & Cổng trải nghiệm trước đăng nhập.
 * Dùng chung cho 2 chế độ:
 *   - trong phần mềm nội bộ (public.jsx truyền dữ liệu từ CSDL + mở hộp thoại Đăng ký học thử & Cổng học viên);
 *   - website công khai (web.jsx đọc public/site-data.json, form gửi tới SITE.lead.endpoint). */
import { useEffect, useState } from 'react';
import { Reveal, CountUp, ScrollProgress, BackToTop, useScrolled, useSpotlight, confetti } from '../fx.jsx';
import { CFG, U } from '../lib/rules.js';
import { NEEDS } from '../lib/site-data.js';
import { sendLead, leadEndpoint, rateLimited } from '../lib/lead.js';
import { SITE, telHref, zaloHref, mapHref, mapEmbed } from '../site.config.js';
import { Icon } from '../icons.jsx';

const Ic = ({ name, className = '', weight }) => <Icon name={name} className={className} weight={weight} />;
const vnd = U.vnd, dmy = U.dmy;
const find = (list, id) => list.find((x) => x.id === id) || {};
const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
const INP = 'w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-900 transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 focus:outline-none';
const Fld = ({ label, children }) => <label className="mb-3 flex flex-col gap-1.5 text-[13.5px] font-semibold text-slate-700"><span>{label}</span>{children}</label>;

const Logo = ({ light }) => (
  <a
    href="#/"
    onClick={(e) => {
      if (!location.hash || location.hash === '#/' || location.hash === '#/home') {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }}
    className="flex items-center gap-2.5 no-underline"
  >
    <span className="abc-logo">A</span>
    <span className="leading-tight">
      <b className={`block text-[1.15rem] font-extrabold tracking-tight ${light ? 'text-white' : 'text-[#0f1f44]'}`}>ABC English</b>
      <small className={`block text-[10px] font-bold uppercase tracking-widest ${light ? 'text-blue-200' : 'text-blue-600'}`}>Language Academy</small>
    </span>
  </a>
);

const SectionTitle = ({ eyebrow, title, desc, light, center }) => (
  <Reveal className={`mb-10 ${center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}`}>
    <p className={`abc-eyebrow ${light ? '!text-amber-300' : ''}`}>{eyebrow}</p>
    <h2 className={`abc-heading ${light ? '!text-white' : ''}`}>{title}</h2>
    {desc && <p className={`mt-3.5 text-[15.5px] leading-relaxed ${light ? 'text-slate-300' : 'text-slate-600'}`}>{desc}</p>}
  </Reveal>
);

const Img = ({ src, alt, className = '' }) => <img src={src} alt={alt} loading="lazy" decoding="async" className={`object-cover ${className}`} />;

function Hint({ show, children, inApp }) {
  if (!show) return null;
  return (
    <div className="rounded-3xl border-2 border-dashed border-amber-400 bg-amber-50 p-5 text-sm text-slate-700">
      <b className="mb-1 flex items-center gap-2 text-amber-700"><Ic name="lightbulb" weight="fill" /> Gợi ý quản trị (chỉ hiện khi nhân viên đăng nhập)</b>
      {children}
      {!inApp && <> Sửa trong <code className="rounded bg-white px-1.5 py-0.5 text-xs">src/site.config.js</code>, xem WEBSITE.md.</>}
    </div>
  );
}

export function useContact(data) {
  const hotline = SITE.hotline || data.branches[0]?.phone || '';
  return { hotline, tel: telHref(hotline), zalo: zaloHref(SITE.zalo || hotline) };
}

function ContactDock({ contact, onRegister }) {
  if (!contact.tel && !contact.zalo) return null;
  return (
    <>
      <div className="fixed bottom-24 right-6 z-40 hidden flex-col gap-3 md:flex">
        {contact.zalo && (
          <a href={contact.zalo} target="_blank" rel="noopener" aria-label="Nhắn Zalo cho trung tâm" title="Nhắn Zalo" className="abc-dock-btn bg-[#0068ff]">
            <span className="text-[0.8rem] font-black tracking-tight">Zalo</span>
          </a>
        )}
        {contact.tel && (
          <a href={contact.tel} aria-label={`Gọi hotline ${contact.hotline}`} title={`Gọi ${contact.hotline}`} className="abc-dock-btn bg-[#ff5e45]">
            <Ic name="phone" weight="fill" className="text-2xl" />
          </a>
        )}
      </div>
      <nav aria-label="Liên hệ nhanh" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] text-xs font-extrabold shadow-[0_-8px_24px_-12px_#102a4340] backdrop-blur md:hidden">
        {contact.tel ? <a href={contact.tel} className="flex flex-col items-center gap-0.5 py-2.5 text-[#ff5e45] no-underline"><Ic name="phone" weight="fill" className="text-xl" />Gọi ngay</a> : <span />}
        {contact.zalo ? <a href={contact.zalo} target="_blank" rel="noopener" className="flex flex-col items-center gap-0.5 py-2.5 text-[#0068ff] no-underline"><Ic name="chat" weight="fill" className="text-xl" />Zalo</a> : <span />}
        <button type="button" onClick={onRegister} className="m-1.5 flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl bg-gradient-to-r from-[#ff5e45] to-[#f97316] text-white">
          <Ic name="graduation-cap" weight="fill" className="text-lg" />Đăng ký thử
        </button>
      </nav>
    </>
  );
}

function LeadForm({ data, selection, saveLocal, contact, staff }) {
  const [need, setNeed] = useState(selection.need || 'advise');
  const [course, setCourse] = useState(selection.course || '');
  const [branch, setBranch] = useState(selection.branch || '');
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(null);
  const endpoint = leadEndpoint();

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget, fd = new FormData(form);
    if (fd.get('website')) { setDone({ ok: true, name: '' }); return; }
    const name = String(fd.get('name') || '').trim(), phone = String(fd.get('phone') || '').replace(/[\s.\-]/g, '');
    if (name.length < 2) return setErr('Vui lòng nhập họ tên.');
    if (!/^(0|\+84)[0-9]{9,10}$/.test(phone)) return setErr('Số điện thoại chưa đúng (vd 0912345678).');
    if (!branch) return setErr('Vui lòng chọn cơ sở gần bạn.');
    const limit = rateLimited();
    if (limit) return setErr(limit);
    const needLabel = NEEDS.find(([k]) => k === need)?.[1] || '';
    const note = [selection.classCode ? `Quan tâm lớp ${selection.classCode}` : '', String(fd.get('note') || '').trim()].filter(Boolean).join(' · ');
    const lead = { name, phone, need: needLabel, course: course || 'Chưa chọn – cần tư vấn', branch, classCode: selection.classCode || '', note, createdAt: U.today() };
    setBusy(true);
    setErr('');
    let sent = false, failed = false;
    try { sent = await sendLead(lead); } catch { failed = true; }
    const saved = saveLocal ? saveLocal({ ...lead, source: sent ? 'Website (đã gửi)' : 'Website' }) : false;
    setBusy(false);
    if (sent || saved) { form.reset(); setDone({ ok: true, name, sent, saved }); confetti(); }
    else setDone({ ok: false, failed, name });
  }

  if (done) {
    return (
      <div role="status" className="rounded-3xl bg-white p-7 text-slate-900 shadow-2xl shadow-slate-950/25 md:p-9">
        {done.ok ? (
          <>
            <span className="grid size-14 place-items-center rounded-2xl bg-teal-500 text-2xl text-white"><Ic name="circle-check" weight="fill" /></span>
            <h3 className="mt-5 text-2xl font-extrabold tracking-tight">Cảm ơn {done.name || 'bạn'}!</h3>
            <p className="mt-2 leading-relaxed text-slate-600">
              {done.sent
                ? `Trung tâm đã nhận thông tin và sẽ gọi lại cho bạn trong giờ làm việc (${SITE.hours}).`
                : 'Thông tin đăng ký tư vấn đã được ghi nhận vào mục Tư vấn của hệ thống. Tư vấn viên sẽ liên hệ lại sớm nhất!'}
            </p>
          </>
        ) : (
          <>
            <span className="grid size-14 place-items-center rounded-2xl bg-amber-400 text-2xl text-slate-900"><Ic name="phone" weight="fill" /></span>
            <h3 className="mt-5 text-2xl font-extrabold tracking-tight">Chưa gửi được thông tin</h3>
            <p className="mt-2 leading-relaxed text-slate-600">
              {done.failed ? 'Kết nối đang gặp sự cố.' : 'Form trực tuyến đang bảo trì.'} Bạn vui lòng gọi hoặc nhắn Zalo để trung tâm hỗ trợ ngay.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {contact.tel && <a className="abc-primary !px-5 !py-3" href={contact.tel}><Ic name="phone" weight="fill" /> {contact.hotline}</a>}
              {contact.zalo && <a className="abc-secondary !px-5 !py-3" href={contact.zalo} target="_blank" rel="noopener">Nhắn Zalo</a>}
            </div>
            {staff && !endpoint && <p className="mt-4 text-xs text-amber-700">Nhân viên: chưa cấu hình SITE.lead.endpoint cho bản web tĩnh. Xem WEBSITE.md.</p>}
          </>
        )}
        <button type="button" className="mt-6 cursor-pointer text-sm font-bold text-slate-500 underline-offset-4 hover:underline" onClick={() => setDone(null)}>
          Gửi yêu cầu khác
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="rounded-3xl bg-white p-6 text-slate-900 shadow-2xl shadow-slate-950/25 md:p-8">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="text-2xl font-extrabold tracking-tight text-slate-900">Nhận tư vấn lộ trình 0đ</h3>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700">Miễn phí 100%</span>
      </div>
      <div role="radiogroup" aria-label="Bạn cần" className="mb-4 grid gap-2 sm:grid-cols-3">
        {NEEDS.map(([k, label]) => (
          <button
            type="button"
            role="radio"
            aria-checked={need === k}
            key={k}
            onClick={() => setNeed(k)}
            className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left text-xs font-extrabold leading-snug transition ${
              need === k ? 'border-blue-600 bg-blue-600 text-white shadow-xs' : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <Fld label="Họ và tên (học viên hoặc phụ huynh)">
        <input className={INP} name="name" required maxLength={100} autoComplete="name" placeholder="Nhập họ và tên" />
      </Fld>
      <Fld label="Số điện thoại liên hệ (Zalo)">
        <input className={INP} name="phone" required type="tel" inputMode="tel" autoComplete="tel" maxLength={15} placeholder="09xxxxxxxx" />
      </Fld>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Fld label="Khóa học quan tâm">
          <select className={INP} value={course} onChange={(e) => setCourse(e.target.value)}>
            <option value="">Chưa rõ – cần tư vấn</option>
            {data.courses.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
        </Fld>
        <Fld label="Cơ sở gần bạn">
          <select className={INP} required value={branch} onChange={(e) => setBranch(e.target.value)}>
            <option value="">Chọn cơ sở</option>
            {data.branches.map((b) => <option key={b.id} value={b.name}>{b.name}</option>)}
          </select>
        </Fld>
      </div>
      {selection.classCode && (
        <p className="mb-3 rounded-xl bg-amber-100/70 px-3.5 py-2 text-xs font-bold text-amber-900">
          Đang quan tâm lớp: {selection.classCode}
        </p>
      )}
      <Fld label="Độ tuổi, mục tiêu, khung giờ tiện nghe máy">
        <input className={INP} name="note" maxLength={500} placeholder="Ví dụ: Sinh viên năm 2, cần IELTS 6.5; gọi sau 18h" />
      </Fld>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" />
      {err && <p role="alert" className="mb-3 text-sm font-bold text-red-600">{err}</p>}
      <button className="abc-primary coral w-full !py-3.5 disabled:opacity-60" type="submit" disabled={busy}>
        {busy ? 'Đang gửi…' : <>Gửi yêu cầu tư vấn <Ic name="arrow-right" /></>}
      </button>
      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Thông tin được bảo mật, chỉ dùng để hẹn lịch kiểm tra trình độ & tư vấn khóa học.
      </p>
    </form>
  );
}

function useJsonLd(data, contact) {
  useEffect(() => {
    const ld = {
      '@context': 'https://schema.org', '@type': 'EducationalOrganization', name: SITE.fullName, alternateName: SITE.name, description: SITE.description,
      ...(SITE.url ? { url: SITE.url } : {}), ...(contact.hotline ? { telephone: contact.hotline } : {}), ...(SITE.email ? { email: SITE.email } : {}),
      sameAs: [SITE.facebook, SITE.youtube, SITE.tiktok].filter(Boolean),
      location: data.branches.map((b) => ({ '@type': 'Place', name: b.name, address: { '@type': 'PostalAddress', streetAddress: b.address, addressLocality: SITE.city, addressCountry: 'VN' }, telephone: b.phone })),
    };
    const el = document.createElement('script'); el.type = 'application/ld+json'; el.textContent = JSON.stringify(ld); el.dataset.abc = 'ld';
    document.head.querySelectorAll('script[data-abc="ld"]').forEach((x) => x.remove()); document.head.appendChild(el);
    return () => el.remove();
  }, [JSON.stringify(data.branches), contact.hotline]); // eslint-disable-line react-hooks/exhaustive-deps
}

const COURSE_HIGHLIGHTS = {
  0: ['Phản xạ tự nhiên qua trò chơi & kể chuyện', 'Chỉnh phát âm chuẩn bản xứ từ nhỏ', 'Sổ liên lạc điểm danh & nhận xét cuối khóa'],
  1: ['Xóa mất gốc, nắm vững phát âm IPA', 'Giao tiếp 12 chủ đề đời sống thực tế', 'Thực hành nghe – nói 70% thời lượng buổi học'],
  2: ['Mở rộng vốn từ công sở, du lịch, hội thoại', 'Tự tin phản xạ không cần dịch ngầm', 'Sửa lỗi ngữ pháp & ngữ điệu 1-1 trên lớp'],
  3: ['Phát triển đồng đều Nghe – Nói – Đọc – Viết', 'Thuyết trình & viết email/bài luận chuẩn CEFR', 'Bước đệm vững chắc lên B2 & IELTS'],
  4: ['Chiến thuật xử lý đề thi & quản lý thời gian', 'Chấm chữa chi tiết từng bài Writing & Speaking', 'Thi thử định kỳ theo chuẩn thang điểm quốc tế'],
};

function courseCategory(c) {
  const code = String(c.code || '').toUpperCase();
  if (code.includes('KID') || c.level === 0) return 'kids';
  if (code === 'A1' || code === 'A2' || c.level <= 2) return 'comm';
  return 'ielts';
}

export function Landing({ data, user, studentUser, onRegister, saveLocal, internal }) {
  const [menu, setMenu] = useState(false);
  const [selection, setSelection] = useState({ key: 0 });
  const [mapBranch, setMapBranch] = useState('');
  const [courseTab, setCourseTab] = useState('all');
  const [classBranchFilter, setClassBranchFilter] = useState('');
  const scrolled = useScrolled(10);
  useSpotlight();
  const contact = useContact(data);
  useJsonLd(data, contact);

  const staff = !!user;
  const open = data.classes, teachers = data.teachers, st = data.stats || {};
  const consult = (o = {}) => { setSelection((s) => ({ key: s.key + 1, ...o })); scrollTo('tu-van'); };
  const openReg = (o = {}) => { if (onRegister) onRegister(o); else consult(o); };
  const jump = (id) => (e) => { e.preventDefault(); setMenu(false); scrollTo(id); };

  const hasProof = SITE.testimonials.length > 0;
  const nav = [
    ['khoa-hoc', 'Chương trình học'],
    ['lop-mo', 'Lịch khai giảng & Học phí'],
    ['phuong-phap', 'Phương pháp'],
    ...(SITE.results.length ? [['ket-qua', 'Thành tích']] : []),
    ...(hasProof ? [['cam-nhan', 'Cảm nhận']] : []),
    ['giang-vien', 'Giáo viên'],
    ['chi-nhanh', 'Cơ sở'],
  ];

  const autoStats = [
    ['branches', 'Cơ sở đào tạo tại Hà Nội'],
    ['courses', 'Lộ trình chuẩn quốc tế'],
    ['teachers', 'Giảng viên chuyên môn cao'],
    ['students', 'Học viên đang theo học'],
    ['completions', 'Lượt hoàn thành khóa'],
  ].filter(([k]) => (st[k] || 0) >= (SITE.statsMin?.[k] ?? Infinity)).map(([k, label]) => ({ n: st[k], label }));
  const stats = [...SITE.extraStats.map((x) => ({ text: x.value, label: x.label })), ...autoStats].slice(0, 4);

  const method = [
    ['users', 'Lớp học quy mô nhỏ', `Tối đa ${CFG.maxStudents} học viên/lớp giúp giảng viên chỉnh phát âm và tương tác trực tiếp với từng học viên.`],
    ['exam', 'Xếp lớp chuẩn đầu vào', 'Kiểm tra 4 kỹ năng miễn phí trước khi học, cá nhân hóa lộ trình đúng mục tiêu, không học lan man.'],
    ['credit-card', 'Học phí & Lịch học minh bạch', `Đăng ký giữ chỗ online ${CFG.holdDays} ngày, xác nhận từ ${CFG.minPaidPct * 100}% học phí, tra cứu biên lai và lịch học mọi lúc.`],
    ['arrows-rotate', 'Học bù & Bảo lưu linh hoạt', `Hỗ trợ học bù tối đa ${CFG.maxMakeup} buổi ở lớp cùng khóa và bảo lưu học phí đến ${CFG.reserveMonths} tháng khi bận đột xuất.`],
  ];

  const filteredCourses = data.courses.filter((c) => courseTab === 'all' || courseCategory(c) === courseTab);
  const filteredOpen = open.filter((c) => !classBranchFilter || c.branchId === classBranchFilter);
  const spotlightClass = open.find((c) => c.seats > 0) || open[0];
  const spotlightCourse = spotlightClass ? find(data.courses, spotlightClass.courseId) : null;
  const spotlightBranch = spotlightClass ? find(data.branches, spotlightClass.branchId) : null;
  const branchOnMap = find(data.branches, mapBranch).id ? find(data.branches, mapBranch) : data.branches[0];

  return (
    <div className="abc-public overflow-x-clip pb-16 md:pb-0">
      <ScrollProgress />
      <div className="hidden md:block"><BackToTop /></div>

      {/* Thanh thông báo ưu đãi đầu trang */}
      <div className="bg-gradient-to-r from-[#0f1f44] via-[#1d3b8b] to-[#0f1f44] px-4 py-2 text-center text-xs font-semibold text-blue-50">
        <div className="abc-wrap flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black uppercase text-slate-950">Mới</span>
            Tuyển sinh khóa mới: Kiểm tra trình độ 4 kỹ năng 0đ & Giữ chỗ lớp học trực tuyến miễn phí {CFG.holdDays} ngày!
          </span>
          <button
            type="button"
            onClick={() => openReg()}
            className="cursor-pointer font-extrabold text-amber-300 underline underline-offset-4 hover:text-white"
          >
            Đăng ký thử & Xem học phí ngay →
          </button>
        </div>
      </div>

      {/* Header điều hướng */}
      <header className={`abc-header ${scrolled ? 'scrolled' : ''}`}>
        <div className="abc-wrap">
          <div className="flex items-center justify-between gap-3">
            <Logo />
            <nav aria-label="Điều hướng chính" className="abc-navpill hidden xl:flex">
              {nav.map(([id, label]) => <a key={id} href={`#${id}`} onClick={jump(id)}>{label}</a>)}
            </nav>
            <div className="flex items-center gap-2">
              {internal && (
                <a
                  href="#/student"
                  className={`abc-secondary !rounded-xl !px-3.5 !py-2 text-xs no-underline ${
                    studentUser ? '!border-emerald-300 !bg-emerald-50 !text-emerald-800' : '!border-blue-200 !bg-blue-50/70 !text-blue-800'
                  }`}
                >
                  <Ic name="user-graduate" weight="fill" />
                  <span>{studentUser ? `${studentUser.code} · Lớp & Học phí` : 'Cổng học viên'}</span>
                </a>
              )}
              {internal && (
                <a
                  className="abc-secondary hidden !rounded-xl !px-3.5 !py-2 text-xs no-underline sm:inline-flex"
                  href={user ? '#/app/dashboard' : '#/login'}
                >
                  <Ic name={user ? 'arrow-right' : 'lock'} />
                  {user ? 'Quản trị' : 'Nhân viên'}
                </a>
              )}
              <button className="abc-primary coral hidden !rounded-xl !px-4 !py-2.5 text-xs sm:inline-flex" onClick={() => openReg()}>
                <Ic name="wand-magic-sparkles" weight="fill" /> Đăng ký học thử
              </button>
              <button className="abc-secondary !rounded-xl !px-3.5 !py-2 xl:hidden" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
                <Ic name={menu ? 'xmark' : 'bars'} />
              </button>
            </div>
          </div>

          {menu && (
            <nav className="mt-3 grid gap-1 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl xl:hidden" aria-label="Điều hướng di động">
              {nav.map(([id, label]) => (
                <a key={id} className="rounded-xl px-4 py-2 text-sm font-bold text-slate-800 hover:bg-blue-50" href={`#${id}`} onClick={jump(id)}>
                  {label}
                </a>
              ))}
              {internal && (
                <a className="rounded-xl bg-blue-50 px-4 py-2 text-sm font-extrabold text-blue-700" href="#/student" onClick={() => setMenu(false)}>
                  {studentUser ? `Cổng học viên (${studentUser.name} · ${studentUser.code})` : 'Cổng học viên (Xem lớp & Học phí)'}
                </a>
              )}
              {internal && (
                <a className="rounded-xl px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50" href={user ? '#/app/dashboard' : '#/login'} onClick={() => setMenu(false)}>
                  {user ? 'Vào hệ thống quản trị' : 'Đăng nhập Nhân viên / Giáo viên'}
                </a>
              )}
              <button
                type="button"
                onClick={() => { setMenu(false); openReg(); }}
                className="abc-primary coral mt-1 !rounded-xl !py-2.5 text-xs"
              >
                Đăng ký học thử & Xem học phí
              </button>
            </nav>
          )}
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="abc-hero relative isolate overflow-hidden" id="ve-chung-toi">
        <span className="abc-orb abc-orb-a" />
        <span className="abc-orb abc-orb-b" />
        <span className="abc-orb abc-orb-c" />
        <span className="abc-dots" />

        <div className="abc-wrap grid items-center gap-10 pb-16 pt-10 md:pb-22 md:pt-14 lg:grid-cols-[1.08fr_0.95fr]">
          <div>
            <span className="abc-pill">
              <Ic name="seal-check" weight="fill" className="text-blue-600" />
              {SITE.fullName} · Chuẩn đầu ra CEFR & IELTS
            </span>

            <h1 className="abc-hero-title mt-6">
              Giỏi tiếng Anh thực chiến,
              <br />
              <span className="hl">Bứt phá mọi mục tiêu.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Đào tạo Tiếng Anh Thiếu nhi, Giao tiếp phản xạ và Luyện thi IELTS chuyên sâu. Lớp nhỏ tối đa{' '}
              <b className="text-slate-900">{CFG.maxStudents} học viên</b>, giảng viên theo sát từng buổi cùng hệ thống{' '}
              <b className="text-blue-700">đăng ký lớp & tra cứu học phí trực tuyến</b> minh bạch.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button className="abc-primary coral !px-7 !py-4 !text-[15px]" onClick={() => openReg()}>
                <Ic name="graduation-cap" weight="fill" /> Đăng ký học thử & Xem học phí <Ic name="arrow-right" />
              </button>
              <a href="#lop-mo" onClick={jump('lop-mo')} className="abc-secondary !px-6 !py-4 !text-[15px] no-underline">
                <Ic name="calendar-days" className="text-blue-600" /> Xem lịch khai giảng
              </a>
            </div>

            <div className="mt-8 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['wand-magic-sparkles', 'Học thử 0đ', 'Trải nghiệm lớp thật'],
                ['users', `Lớp ≤ ${CFG.maxStudents} HV`, 'Tương tác tối đa'],
                ['clock', `Giữ chỗ ${CFG.holdDays} ngày`, 'Đăng ký online nhanh'],
                ['star', '4.9/5 ★', 'Học viên hài lòng'],
              ].map(([ic, t, sub]) => (
                <div key={t} className="rounded-2xl border border-blue-100/90 bg-white/85 px-3.5 py-2.5 shadow-2xs backdrop-blur-xs">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                    <Ic name={ic} weight="fill" className="text-blue-600" />
                    {t}
                  </div>
                  <span className="mt-0.5 block text-[11px] font-medium text-slate-500">{sub}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Cột phải Hero: Thẻ lộ trình trực quan & Lớp mở nổi bật */}
          <div className="abc-hero-art">
            <span className="abc-ring size-[28rem] -z-10 hidden sm:block" />
            {SITE.heroImage ? (
              <div className="abc-frame">
                <div className="abc-frame-in">
                  <img src={SITE.heroImage} alt={`Lớp học tại ${SITE.fullName}`} fetchpriority="high" className="size-full object-cover" />
                </div>
              </div>
            ) : (
              <div className="relative w-full max-w-[470px]">
                <div className="rounded-[2rem] border border-blue-200/80 bg-white/95 p-6 shadow-[0_26px_60px_-22px_rgba(19,35,71,0.22)] backdrop-blur-md sm:p-7">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-3">
                      <span className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-xl text-white shadow-md">
                        <Ic name="trophy" weight="fill" />
                      </span>
                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600">Lộ trình cá nhân hóa</p>
                        <h3 className="text-base font-extrabold text-slate-900">Tiến bộ 4 kỹ năng chuẩn quốc tế</h3>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-700">
                      IELTS 7.5+
                    </span>
                  </div>

                  {/* Thanh điểm 4 kỹ năng minh họa */}
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {[
                      ['Listening', '8.0', '89%', 'from-blue-600 to-sky-400'],
                      ['Speaking', '7.5', '84%', 'from-orange-500 to-amber-400'],
                      ['Reading', '8.0', '89%', 'from-teal-600 to-emerald-400'],
                      ['Writing', '7.0', '78%', 'from-indigo-600 to-violet-400'],
                    ].map(([skill, score, w, grad]) => (
                      <div key={skill} className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs font-bold text-slate-600">{skill}</span>
                          <b className="text-sm font-extrabold text-slate-900">{score}</b>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200/80">
                          <div className={`h-full rounded-full bg-gradient-to-r ${grad}`} style={{ width: w }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Sơ đồ cấp độ */}
                  <div className="mt-4 rounded-2xl bg-gradient-to-r from-blue-50 via-indigo-50/70 to-teal-50 p-3.5">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Lộ trình xuyên suốt tại ABC</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs font-extrabold">
                      {['Kids', 'A1', 'A2', 'B1', 'B2', 'IELTS 6.5+'].map((lv, idx) => (
                        <span
                          key={lv}
                          className={`rounded-lg px-2.5 py-1 ${
                            idx === 5 ? 'bg-blue-600 text-white shadow-xs' : 'bg-white text-slate-800 border border-blue-100'
                          }`}
                        >
                          {lv}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Lớp mở nổi bật lấy trực tiếp từ CSDL */}
                  {spotlightClass && spotlightCourse && (
                    <div className="mt-4 rounded-2xl border border-blue-200 bg-[#0f1f44] p-4 text-white">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-300">
                          <span className="size-1.5 rounded-full bg-emerald-400" /> Đang nhận học viên · Còn {spotlightClass.seats} chỗ
                        </span>
                        <span className="text-xs font-bold text-amber-300">{vnd(spotlightCourse.fee)}</span>
                      </div>
                      <p className="mt-2 text-sm font-extrabold text-white">
                        {spotlightCourse.name} ({spotlightClass.code})
                      </p>
                      <p className="mt-0.5 text-xs text-blue-200">
                        {spotlightBranch?.name} · {spotlightClass.schedule}
                      </p>
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                        <span className="text-[11px] text-blue-200">
                          {spotlightClass.startDate ? `Khai giảng: ${dmy(spotlightClass.startDate)}` : 'Sắp khai giảng'}
                        </span>
                        <button
                          type="button"
                          onClick={() => openReg({ classId: spotlightClass.id, courseId: spotlightCourse.id })}
                          className="cursor-pointer rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 transition hover:bg-amber-300"
                        >
                          Đăng ký thử →
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Dải con số ấn tượng */}
      {stats.length >= 2 && (
        <section className="abc-wrap -mt-6 relative z-10 pb-8">
          <div className={`grid gap-6 rounded-3xl border border-blue-200/70 bg-white p-6 shadow-xl shadow-blue-950/5 sm:grid-cols-2 md:p-9 ${stats.length === 2 ? 'lg:grid-cols-2' : stats.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
            {stats.map((s, i) => (
              <div key={s.label} className="flex items-center gap-4">
                <span className={`abc-tile abc-tile-${i % 3} shrink-0`}>
                  <Ic name={['trophy', 'building', 'book-open', 'chalkboard-user'][i % 4]} weight="fill" />
                </span>
                <div>
                  <b className="block text-3xl font-extrabold tracking-tight text-[#0f1f44] md:text-4xl">
                    {s.text ?? <CountUp to={s.n} />}
                  </b>
                  <span className="text-xs font-bold text-slate-500 sm:text-sm">{s.label}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3 bước đăng ký học thử & xem lớp trực tuyến */}
      {internal && (
        <section className="abc-wrap pt-4 pb-8">
          <div className="rounded-3xl border border-blue-100 bg-gradient-to-r from-blue-50/80 via-white to-indigo-50/80 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">Trải nghiệm Cổng Học Viên trực tuyến</p>
                <h2 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
                  Đăng ký thử và xem lớp học, học phí chỉ trong 3 bước
                </h2>
              </div>
              <a href="#/student" className="abc-secondary !rounded-xl !px-4 !py-2.5 text-xs no-underline">
                <Ic name="user-graduate" className="text-blue-600" /> Mở Cổng Học Viên
              </a>
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {[
                ['01', 'wand-magic-sparkles', 'Chọn lớp & Đăng ký 30 giây', 'Chọn khóa học hoặc lớp đang mở, nhập họ tên & số điện thoại để hệ thống cấp ngay Mã học viên.'],
                ['02', 'chalkboard-user', 'Xem Lớp, Phòng & Lịch 24 buổi', 'Đăng nhập Cổng học viên để xem chi tiết giảng viên, phòng học, thời khóa biểu từng buổi và chuyên cần.'],
                ['03', 'credit-card', 'Theo dõi Học phí & Biên lai', `Xem rõ học phí trọn khóa, ưu đãi học bổng, hạn giữ chỗ ${CFG.holdDays} ngày và lịch sử biên lai thanh toán.`],
              ].map(([step, ic, title, desc]) => (
                <div key={step} className="rounded-2xl border border-blue-100/90 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex size-9 items-center justify-center rounded-xl bg-blue-600 text-sm font-extrabold text-white">
                      <Ic name={ic} weight="fill" />
                    </span>
                    <span className="text-xs font-black tracking-widest text-blue-300">BƯỚC {step}</span>
                  </div>
                  <h3 className="mt-3.5 text-base font-extrabold text-slate-900">{title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CHƯƠNG TRÌNH ĐÀO TẠO */}
      <section id="khoa-hoc" className="abc-section">
        <div className="abc-wrap">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="abc-eyebrow">Chương trình đào tạo</p>
              <h2 className="abc-heading">Chọn lộ trình đúng,<br />tiến bộ rõ từng tuần.</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                ['all', `Tất cả (${data.courses.length})`],
                ['kids', 'Thiếu nhi (6–11 tuổi)'],
                ['comm', 'Giao tiếp thực tế'],
                ['ielts', 'Trung cấp & IELTS'],
              ].map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setCourseTab(k)}
                  className={`cursor-pointer rounded-full px-4 py-2 text-xs font-extrabold transition ${
                    courseTab === k
                      ? 'bg-[#0f1f44] text-white shadow-md'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredCourses.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCourses.map((c, i) => {
                const openOfCourse = open.filter((cl) => cl.courseId === c.id && cl.seats > 0);
                const perSession = Math.round((c.fee || 0) / (c.sessions || 24));
                const bullets = COURSE_HIGHLIGHTS[c.level] || COURSE_HIGHLIGHTS[1];
                return (
                  <Reveal key={c.id} className="h-full">
                    <article className="abc-card abc-hover flex h-full flex-col overflow-hidden p-7">
                      <div className="flex items-start justify-between gap-2">
                        <span className={`abc-tile abc-tile-${i % 3}`}>
                          <Ic name={['puzzle-piece', 'comments', 'globe', 'book-open', 'pen-nib', 'graduation-cap'][i % 6]} weight="fill" />
                        </span>
                        {openOfCourse.length > 0 ? (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-extrabold text-emerald-700">
                            Đang mở {openOfCourse.length} lớp
                          </span>
                        ) : (
                          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-bold text-slate-600">
                            Nhận đặt chỗ đợt mới
                          </span>
                        )}
                      </div>

                      <p className="mt-5 text-xs font-extrabold uppercase tracking-widest text-blue-600">
                        Mã {c.code} · {c.sessions} buổi học
                      </p>
                      <h3 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">{c.name}</h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{c.desc}</p>

                      <ul className="mt-4 flex-1 space-y-2 border-t border-slate-100 pt-4 text-xs font-medium text-slate-600">
                        {bullets.map((b) => (
                          <li key={b} className="flex items-start gap-2">
                            <Ic name="circle-check" weight="fill" className="mt-0.5 text-teal-600" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-6 rounded-2xl bg-slate-50 p-4">
                        <div className="flex items-baseline justify-between gap-2">
                          <div>
                            <span className="block text-[11px] font-bold uppercase text-slate-400">Học phí trọn khóa</span>
                            <b className="text-xl font-extrabold text-slate-900">{vnd(c.fee)}</b>
                          </div>
                          <span className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-blue-700 shadow-2xs">
                            ~{vnd(perSession)}/buổi
                          </span>
                        </div>
                        <div className="mt-3.5 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => openReg({ courseId: c.id, classId: openOfCourse[0]?.id || '', course: c.name, need: 'trial' })}
                            className="abc-primary !rounded-xl !px-3 !py-2.5 !text-xs"
                          >
                            Đăng ký thử
                          </button>
                          <button
                            type="button"
                            onClick={() => consult({ course: c.name })}
                            className="abc-secondary !rounded-xl !px-3 !py-2.5 !text-xs"
                          >
                            Nhận tư vấn
                          </button>
                        </div>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          ) : (
            <p className="abc-card p-8 text-center text-slate-500">Chương trình học đang được cập nhật.</p>
          )}
        </div>
      </section>

      {/* LỊCH KHAI GIẢNG & HỌC PHÍ TRỰC TUYẾN */}
      <section id="lop-mo" className="abc-section abc-soft">
        <div className="abc-wrap">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="abc-eyebrow">Lịch khai giảng & Học phí</p>
              <h2 className="abc-heading">Các lớp đang mở đăng ký</h2>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-600">
                Đăng ký giữ chỗ trực tuyến miễn phí trong <b>{CFG.holdDays} ngày</b>. Xác nhận chỗ chính thức khi đóng từ{' '}
                <b>{CFG.minPaidPct * 100}% học phí</b>. Lớp khai giảng khi đủ {CFG.minStudents} học viên.
              </p>
            </div>
            {data.branches.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setClassBranchFilter('')}
                  className={`cursor-pointer rounded-full px-3.5 py-2 text-xs font-extrabold transition ${
                    !classBranchFilter ? 'bg-blue-600 text-white shadow-xs' : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-300'
                  }`}
                >
                  Tất cả cơ sở
                </button>
                {data.branches.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setClassBranchFilter(b.id)}
                    className={`cursor-pointer rounded-full px-3.5 py-2 text-xs font-extrabold transition ${
                      classBranchFilter === b.id ? 'bg-blue-600 text-white shadow-xs' : 'border border-slate-200 bg-white text-slate-600 hover:border-blue-300'
                    }`}
                  >
                    {b.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filteredOpen.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredOpen.map((c) => {
                const course = find(data.courses, c.courseId);
                const branch = find(data.branches, c.branchId);
                const teacher = find(data.teachers, c.teacherId);
                const cap = c.maxStudents || CFG.maxStudents;
                const filled = Math.max(0, cap - c.seats);
                const fillPct = Math.min(100, Math.round((filled / cap) * 100));
                const minDeposit = Math.ceil((course.fee || 0) * CFG.minPaidPct);

                return (
                  <article key={c.id} className="abc-card abc-hover flex flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-xl bg-[#0f1f44] px-3 py-1 text-xs font-extrabold text-white">{c.code}</span>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                            c.seats === 0
                              ? 'bg-rose-50 text-rose-700'
                              : c.seats <= 5
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {c.seats === 0 ? 'Đã đầy chỗ' : `Còn ${c.seats}/${cap} chỗ`}
                        </span>
                      </div>

                      <h3 className="mt-3.5 text-xl font-extrabold text-slate-900">{course.name}</h3>

                      <div className="mt-3 space-y-2 text-xs text-slate-600">
                        <p className="flex items-center gap-2">
                          <Ic name="location-dot" weight="fill" className="text-blue-600" />
                          <span><b className="text-slate-800">{branch.name}</b></span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Ic name="calendar-days" weight="fill" className="text-blue-600" />
                          <span><b className="text-slate-800">{c.schedule}</b></span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Ic name="clock" weight="fill" className="text-blue-600" />
                          <span>Khai giảng: <b className="text-slate-800">{dmy(c.startDate) || 'Đang cập nhật'}</b> · {course.sessions} buổi</span>
                        </p>
                        {teacher.name && (
                          <p className="flex items-center gap-2">
                            <Ic name="chalkboard-user" weight="fill" className="text-blue-600" />
                            <span>Giảng viên: <b className="text-slate-800">{teacher.name}</b></span>
                          </p>
                        )}
                      </div>

                      <div className="mt-4">
                        <div className="flex justify-between text-[11px] font-bold text-slate-500">
                          <span>Sĩ số đã đăng ký: {filled}/{cap}</span>
                          <span>{c.seats > 0 ? 'Đang nhận học viên' : 'Hết chỗ'}</span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-teal-500" style={{ width: `${Math.max(12, fillPct)}%` }} />
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="text-[11px] font-bold uppercase text-slate-400">Học phí khóa học</span>
                          <b className="block text-xl font-extrabold text-blue-700">{vnd(course.fee)}</b>
                        </div>
                        <span className="text-right text-[11px] text-slate-500">
                          Giữ chỗ từ {CFG.minPaidPct * 100}%<br />
                          <b className="text-slate-700">{vnd(minDeposit)}</b>
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={!c.seats}
                        onClick={() => openReg({ classId: c.id, courseId: course.id, course: course.name, branch: branch.name, classCode: c.code })}
                        className="abc-primary coral mt-4 w-full !rounded-xl !py-3 text-xs disabled:opacity-50"
                      >
                        {c.seats ? <>Đăng ký lớp này & Xem học phí <Ic name="arrow-right" /></> : 'Lớp đã đủ sĩ số'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="abc-card p-8 text-center text-slate-600">
              Cơ sở này đang chuẩn bị lịch mở lớp đợt mới. Hãy chọn <b>Tất cả cơ sở</b> hoặc để lại thông tin tư vấn bên dưới!
            </div>
          )}
        </div>
      </section>

      {/* PHƯƠNG PHÁP ĐÀO TẠO */}
      <section id="phuong-phap" className="abc-navy">
        <div className="abc-wrap abc-section grid items-center gap-12 lg:grid-cols-[1fr_1.15fr]">
          <Reveal>
            <p className="abc-eyebrow !text-amber-300">Phương pháp ABC Active</p>
            <h2 className="abc-heading !text-white">Học qua tương tác thật. Tự tin nói ngay tại lớp.</h2>
            <p className="mt-4 max-w-md leading-relaxed text-blue-100">
              Không học vẹt ngữ pháp rời rạc. Mỗi buổi học là môi trường thực hành ngôn ngữ sinh động, có mục tiêu đầu ra đo lường được và giáo viên đồng hành sát sao.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="abc-primary !bg-amber-400 !px-7 !py-3.5 !text-slate-950 hover:!bg-amber-300" onClick={() => openReg()}>
                Đăng ký trải nghiệm ngay <Ic name="arrow-right" />
              </button>
            </div>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2">
            {method.map(([ic, t, d], i) => (
              <Reveal key={t}>
                <div className="abc-glass h-full p-6">
                  <span className="grid size-11 place-items-center rounded-2xl bg-white/15 text-lg text-amber-300">
                    <Ic name={ic} weight="fill" />
                  </span>
                  <p className="mt-4 text-xs font-bold text-blue-200">{String(i + 1).padStart(2, '0')}</p>
                  <h3 className="mt-1 text-lg font-extrabold tracking-tight text-white">{t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-blue-100/90">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* KẾT QUẢ & CAM KẾT ĐẦU RA */}
      {(SITE.results.length > 0 || SITE.outcomeGuarantee || staff) && (
        <section id="ket-qua" className="abc-section">
          <div className="abc-wrap">
            {(SITE.results.length > 0 || SITE.outcomeGuarantee) && (
              <SectionTitle
                eyebrow="Thành tích nổi bật"
                title="Sự tiến bộ được chứng minh bằng kết quả."
                desc="Hàng trăm học viên đã vượt mục tiêu giao tiếp, chứng chỉ Cambridge và band điểm IELTS tại ABC English."
              />
            )}

            {SITE.outcomeGuarantee && (
              <Reveal className="mb-8">
                <div className="flex flex-wrap items-center gap-5 rounded-3xl border border-amber-300/80 bg-gradient-to-r from-amber-100 via-amber-50 to-orange-50 p-6 text-slate-900 md:p-8">
                  <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#0f1f44] text-2xl text-amber-300 shadow-md">
                    <Ic name="seal-check" weight="fill" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold uppercase tracking-widest text-amber-800">Cam kết chất lượng đào tạo</p>
                    <p className="mt-1 text-base font-extrabold leading-snug tracking-tight text-slate-900 md:text-lg">
                      {SITE.outcomeGuarantee}
                    </p>
                  </div>
                  <button className="abc-primary navy !rounded-xl !px-6" onClick={() => consult({ need: 'test' })}>
                    Kiểm tra trình độ 0đ
                  </button>
                </div>
              </Reveal>
            )}

            {SITE.results.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {SITE.results.map((r, i) => (
                  <Reveal key={i} className="h-full">
                    <div className="abc-card abc-hover flex h-full flex-col p-6">
                      {r.photo ? (
                        <Img src={r.photo} alt={r.name} className="size-14 rounded-2xl" />
                      ) : (
                        <span className={`abc-tile abc-tile-${i % 3} !size-12`}>
                          <Ic name="trophy" weight="fill" />
                        </span>
                      )}
                      <p className="mt-4 text-xs font-extrabold uppercase tracking-widest text-blue-600">{r.exam}</p>
                      <p className="mt-1.5 flex items-baseline gap-2 font-extrabold tracking-tight text-slate-900">
                        {r.before && (
                          <>
                            <span className="text-xl text-slate-400">{r.before}</span>
                            <Ic name="arrow-right" className="text-sm text-slate-400" />
                          </>
                        )}
                        <span className="text-3xl text-[#ff5e45]">{r.after}</span>
                      </p>
                      <h3 className="mt-3 text-base font-extrabold text-slate-900">{r.name}</h3>
                      <p className="mt-0.5 text-xs font-semibold text-blue-700">
                        {[r.course, r.months && `sau ${r.months} tháng`].filter(Boolean).join(' · ')}
                      </p>
                      {r.note && <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600">{r.note}</p>}
                    </div>
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* CẢM NHẬN PHỤ HUYNH & HỌC VIÊN */}
      {(hasProof || staff) && (
        <section id="cam-nhan" className="abc-wrap pb-16">
          {hasProof ? (
            <>
              <SectionTitle eyebrow="Đánh giá thực tế" title="Phụ huynh & học viên nói gì về ABC English?" />
              <div className="grid gap-5 md:grid-cols-3">
                {SITE.testimonials.map((t, i) => (
                  <Reveal key={i} className="h-full">
                    <figure
                      className={`flex h-full flex-col rounded-3xl p-7 ${
                        i === 0
                          ? 'bg-gradient-to-br from-[#0f1f44] to-[#1e3a8a] text-white shadow-xl'
                          : 'border border-blue-100 bg-white text-slate-900 shadow-soft'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Ic name="quote" weight="fill" className={`text-3xl ${i === 0 ? 'text-amber-300' : 'text-blue-200'}`} />
                        {t.rating > 0 && (
                          <span className="flex gap-0.5 text-amber-400" aria-label={`${t.rating} sao`}>
                            {Array.from({ length: Math.min(5, t.rating) }, (_, k) => <Ic key={k} name="star" weight="fill" />)}
                          </span>
                        )}
                      </div>
                      <blockquote className="mt-4 flex-1 text-[15px] font-medium leading-relaxed">{t.text}</blockquote>
                      <figcaption className={`mt-6 flex items-center gap-3 border-t pt-4 ${i === 0 ? 'border-white/15' : 'border-slate-100'}`}>
                        {t.photo ? (
                          <Img src={t.photo} alt={t.name} className="size-11 rounded-full" />
                        ) : (
                          <span className={`grid size-11 place-items-center rounded-full font-extrabold ${i === 0 ? 'bg-white/15 text-amber-300' : 'bg-blue-100 text-blue-700'}`}>
                            {String(t.name || '?').trim().split(' ').at(-1)[0]}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <b className="block text-sm">{t.name}</b>
                          <span className={`text-xs ${i === 0 ? 'text-blue-200' : 'text-slate-500'}`}>{t.role}</span>
                        </div>
                      </figcaption>
                    </figure>
                  </Reveal>
                ))}
              </div>
            </>
          ) : (
            <Hint show={staff}>Chưa có cảm nhận học viên. Thêm vào <b>testimonials</b> trong site.config.js.</Hint>
          )}
        </section>
      )}

      {/* ĐỘI NGŨ GIÁO VIÊN */}
      <section id="giang-vien" className="abc-section !pt-4">
        <div className="abc-wrap">
          <SectionTitle
            eyebrow="Đội ngũ giảng dạy"
            title="Giảng viên tận tâm, chuyên môn vững vàng"
            desc="100% giảng viên có chứng chỉ sư phạm & trình độ ngoại ngữ chuẩn quốc tế, trực tiếp đồng hành cùng học viên."
          />
          {teachers.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {teachers.map((t, i) => (
                <Reveal key={t.id} className="h-full">
                  <article className="abc-card abc-hover flex h-full items-center gap-4 p-5">
                    {t.photo ? (
                      <Img src={t.photo} alt={`Giáo viên ${t.name}`} className="size-20 shrink-0 rounded-2xl" />
                    ) : (
                      <span className={`abc-tile abc-tile-${i % 3} !size-20 shrink-0 !rounded-2xl text-2xl`}>
                        {t.name.split(' ').at(-1)?.[0]}
                      </span>
                    )}
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold tracking-tight text-slate-900">{t.name}</h3>
                      {t.specialty && <p className="mt-0.5 text-xs font-bold text-blue-600">Chuyên môn: {t.specialty}</p>}
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {t.ielts && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800">IELTS {t.ielts}</span>}
                        {t.degree ? (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">{t.degree}</span>
                        ) : (
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">Chứng chỉ TESOL / Sư phạm</span>
                        )}
                      </div>
                      {t.bio && <p className="mt-2 text-xs leading-relaxed text-slate-600">{t.bio}</p>}
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          ) : (
            <p className="abc-card p-8 text-center text-slate-500">Thông tin giáo viên đang được cập nhật.</p>
          )}
        </div>
      </section>

      {/* FORM ĐĂNG KÝ TƯ VẤN & KIỂM TRA TRÌNH ĐỘ */}
      <section id="tu-van" className="abc-wrap pb-20">
        <div className="relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-[#132347] via-[#1d4ed8] to-[#2563eb] p-7 shadow-2xl md:p-12">
          <span className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full border-[28px] border-white/10" />
          <div className="relative grid items-center gap-10 lg:grid-cols-2">
            <Reveal>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                <Ic name="wand-magic-sparkles" weight="fill" /> Tư vấn & Kiểm tra đầu vào miễn phí
              </span>
              <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-white md:text-4xl">
                Chưa biết bắt đầu từ cấp độ nào? Để ABC thiết kế lộ trình cho bạn.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-blue-100 sm:text-base">
                Để lại thông tin để đặt lịch kiểm tra 4 kỹ năng miễn phí tại cơ sở gần nhất, hoặc bấm tự đăng ký lớp trực tuyến nếu bạn đã chọn được lớp phù hợp.
              </p>
              <div className="mt-6 space-y-2.5 text-sm font-semibold text-white">
                {[
                  'Kiểm tra Nghe – Nói – Đọc – Viết & nhận kết quả ngay trong ngày',
                  'Tư vấn rõ học phí, lộ trình và chính sách học bổng / chia đợt đóng phí',
                  'Học thử 1 buổi hoàn toàn miễn phí, không ràng buộc đăng ký',
                ].map((x) => (
                  <p key={x} className="flex items-start gap-2">
                    <Ic name="circle-check" weight="fill" className="mt-0.5 text-amber-300" />
                    <span>{x}</span>
                  </p>
                ))}
              </div>
              {internal && (
                <div className="mt-7 flex flex-wrap gap-3">
                  <button type="button" onClick={() => openReg()} className="abc-primary coral !rounded-xl !px-5 !py-3 text-xs">
                    <Ic name="graduation-cap" weight="fill" /> Tự đăng ký lớp & Xem học phí ngay
                  </button>
                  <a href="#/student" className="abc-secondary !rounded-xl !border-white/25 !bg-white/10 !px-5 !py-3 text-xs !text-white no-underline hover:!bg-white/20">
                    Mở Cổng Học Viên →
                  </a>
                </div>
              )}
            </Reveal>
            <LeadForm key={selection.key} data={data} selection={selection} saveLocal={saveLocal} contact={contact} staff={staff} />
          </div>
        </div>
      </section>

      {/* HỆ THỐNG CƠ SỞ & BẢN ĐỒ */}
      <section id="chi-nhanh" className="abc-section !pt-0">
        <div className="abc-wrap">
          <SectionTitle eyebrow="Hệ thống cơ sở" title="Chọn cơ sở ABC gần bạn nhất" desc="Bấm vào từng cơ sở để xem địa chỉ, hotline và bản đồ chỉ đường." />
          <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
            <div className="grid content-start gap-3">
              {data.branches.map((b, i) => {
                const on = branchOnMap?.id === b.id;
                return (
                  <div key={b.id} className={`abc-card p-5 transition ${on ? '!border-blue-500 ring-4 ring-blue-100' : ''}`}>
                    <button type="button" className="flex w-full cursor-pointer items-start gap-4 text-left" onClick={() => setMapBranch(b.id)} aria-pressed={on}>
                      <span className={`abc-tile abc-tile-${i % 3} !size-11 shrink-0 !rounded-2xl text-lg`}>
                        <Ic name="location-dot" weight="fill" />
                      </span>
                      <span>
                        <b className="block font-extrabold tracking-tight text-slate-900">{b.name}</b>
                        <span className="mt-1 block text-sm text-slate-600">{b.address}</span>
                      </span>
                    </button>
                    <div className="mt-3 flex flex-wrap gap-2 pl-15">
                      {b.phone && <a className="abc-secondary !rounded-xl !px-3.5 !py-1.5 text-xs no-underline" href={telHref(b.phone)}><Ic name="phone" weight="fill" className="text-blue-600" />{b.phone}</a>}
                      <a className="abc-secondary !rounded-xl !px-3.5 !py-1.5 text-xs no-underline" href={mapHref(`${b.address}, ${SITE.city}`)} target="_blank" rel="noopener"><Ic name="directions" weight="fill" className="text-teal-600" />Chỉ đường</a>
                      <button className="abc-primary !rounded-xl !px-3.5 !py-1.5 text-xs" onClick={() => openReg({ branch: b.name })}>Đăng ký tại cơ sở này</button>
                    </div>
                  </div>
                );
              })}
            </div>
            {branchOnMap && (
              <div className="abc-card min-h-[360px] overflow-hidden !rounded-3xl p-0 lg:sticky lg:top-24 lg:h-[460px]">
                <iframe
                  key={branchOnMap.id}
                  title={`Bản đồ ${branchOnMap.name}`}
                  src={mapEmbed(`${branchOnMap.address}, ${SITE.city}`)}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="size-full min-h-[360px] border-0"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 bg-white pb-10 pt-12">
        <div className="abc-wrap grid gap-10 md:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-600">
              <b className="text-slate-900">{SITE.fullName}</b><br />
              Đào tạo tiếng Anh chuẩn đầu ra, môi trường tương tác hiện đại, minh bạch lộ trình và học phí.
            </p>
          </div>
          <div className="space-y-2.5 text-sm text-slate-600">
            <p className="font-extrabold text-slate-900">Liên hệ & Giờ làm việc</p>
            {contact.tel && <p><Ic name="phone" className="mr-2 text-blue-600" />Hotline: <a className="font-bold text-slate-900" href={contact.tel}>{contact.hotline}</a></p>}
            {contact.zalo && <p><Ic name="chat" className="mr-2 text-blue-600" /><a className="font-bold text-slate-900" href={contact.zalo} target="_blank" rel="noopener">Zalo tư vấn trực tuyến</a></p>}
            <p><Ic name="clock" className="mr-2 text-blue-600" />{SITE.hours}</p>
          </div>
          <div className="space-y-2 text-sm text-slate-600">
            <p className="font-extrabold text-slate-900">Hệ thống cơ sở</p>
            {data.branches.map((b) => <p key={b.id}><b className="text-slate-800">{b.name}:</b> {b.address}</p>)}
          </div>
        </div>
        <div className="abc-wrap mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {SITE.fullName}. Bảo lưu mọi quyền.</p>
          <nav className="flex flex-wrap gap-4 font-bold">
            {nav.map(([id, label]) => <a key={id} href={`#${id}`} onClick={jump(id)}>{label}</a>)}
            {internal && <a href="#/student" className="text-blue-600">Cổng học viên</a>}
            {internal && <a href={user ? '#/app/dashboard' : '#/login'} className="text-slate-500">{user ? 'Quản trị' : 'Nhân viên'}</a>}
          </nav>
        </div>
      </footer>

      <ContactDock contact={contact} onRegister={() => openReg()} />
    </div>
  );
}
