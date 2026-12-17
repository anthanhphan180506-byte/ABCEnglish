/* landing.jsx – Trang chủ tuyển sinh phong cách Editorial tự nhiên, chân thực.
 * Dùng chung cho:
 *   - phần mềm nội bộ (public.jsx truyền dữ liệu từ CSDL + mở hộp thoại Đăng ký học thử & Cổng học viên);
 *   - website công khai (web.jsx đọc public/site-data.json, form gửi tới SITE.lead.endpoint). */
import { useEffect, useState } from 'react';
import { Reveal, CountUp, Tilt, Marquee, ScrollProgress, BackToTop, useScrolled, useSpotlight, confetti } from '../fx.jsx';
import { CFG, U } from '../lib/rules.js';
import { NEEDS } from '../lib/site-data.js';
import { sendLead, leadEndpoint, rateLimited } from '../lib/lead.js';
import { SITE, telHref, zaloHref, mapHref, mapEmbed } from '../site.config.js';
import { Icon } from '../icons.jsx';

const Ic = ({ name, className = '', weight }) => <Icon name={name} className={className} weight={weight} />;
const vnd = U.vnd, dmy = U.dmy;
const find = (list, id) => list.find((x) => x.id === id) || {};
const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
const INP = 'w-full rounded-xl border border-stone-200 bg-[#faf8f4] px-4 py-2.5 text-sm font-medium text-[#111c38] transition placeholder:text-stone-400 focus:border-[#111c38] focus:bg-white focus:ring-3 focus:ring-stone-200 focus:outline-none';
const Fld = ({ label, children }) => <label className="mb-3 flex flex-col gap-1.5 text-[13px] font-bold text-stone-700"><span>{label}</span>{children}</label>;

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
      <b className={`block text-[1.15rem] font-extrabold tracking-tight ${light ? 'text-white' : 'text-[#111c38]'}`}>ABC English</b>
      <small className={`block text-[10px] font-bold uppercase tracking-[0.16em] ${light ? 'text-stone-300' : 'text-[#e54d2e]'}`}>Hà Nội</small>
    </span>
  </a>
);

const SectionTitle = ({ eyebrow, title, accent, desc, light }) => (
  <Reveal className="mb-11 max-w-2xl">
    {eyebrow && <p className={`abc-eyebrow ${light ? '!text-amber-400' : ''}`}>{eyebrow}</p>}
    <h2 className={`abc-heading ${light ? '!text-white' : ''}`}>
      {title}
      {accent && <> <span className={`abc-serif font-normal ${light ? 'text-amber-300' : 'text-[#e54d2e]'}`}>{accent}</span></>}
    </h2>
    {desc && <p className={`mt-3.5 text-[15.5px] leading-relaxed ${light ? 'text-stone-300' : 'text-stone-600'}`}>{desc}</p>}
  </Reveal>
);

const Img = ({ src, alt, className = '' }) => <img src={src} alt={alt} loading="lazy" decoding="async" className={`object-cover ${className}`} />;

export function useContact(data) {
  const hotline = SITE.hotline || data.branches[0]?.phone || '';
  return { hotline, tel: telHref(hotline), zalo: zaloHref(SITE.zalo || hotline) };
}

function ContactDock({ contact, onRegister }) {
  if (!contact.tel && !contact.zalo) return null;
  return (
    <>
      <div className="fixed bottom-20 right-6 z-40 hidden flex-col gap-2.5 md:flex">
        {contact.zalo && (
          <a href={contact.zalo} target="_blank" rel="noopener" aria-label="Nhắn Zalo cho trung tâm" title="Nhắn Zalo" className="abc-dock-btn bg-[#0068ff] transition-transform hover:scale-108">
            <span className="text-[0.78rem] font-black tracking-tight">Zalo</span>
          </a>
        )}
        {contact.tel && (
          <a href={contact.tel} aria-label={`Gọi hotline ${contact.hotline}`} title={`Gọi ${contact.hotline}`} className="abc-dock-btn bg-[#e54d2e] transition-transform hover:scale-108">
            <Ic name="phone" weight="fill" className="text-xl" />
          </a>
        )}
      </div>
      <nav aria-label="Liên hệ nhanh" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] text-xs font-extrabold shadow-[0_-8px_24px_-12px_rgba(17,28,56,0.2)] backdrop-blur md:hidden">
        {contact.tel ? <a href={contact.tel} className="flex flex-col items-center gap-0.5 py-2.5 text-[#e54d2e] no-underline"><Ic name="phone" weight="fill" className="text-xl" />Gọi ngay</a> : <span />}
        {contact.zalo ? <a href={contact.zalo} target="_blank" rel="noopener" className="flex flex-col items-center gap-0.5 py-2.5 text-[#0068ff] no-underline"><Ic name="chat" weight="fill" className="text-xl" />Zalo</a> : <span />}
        <button type="button" onClick={onRegister} className="m-1.5 flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full bg-[#111c38] text-white">
          <Ic name="graduation-cap" weight="fill" className="text-lg" />Đăng ký thử
        </button>
      </nav>
    </>
  );
}

function LeadForm({ data, selection, saveLocal, contact }) {
  const [need, setNeed] = useState(selection.need || 'advise');
  const [course, setCourse] = useState(selection.course || '');
  const [branch, setBranch] = useState(selection.branch || '');
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(null);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget, fd = new FormData(form);
    if (fd.get('website')) { setDone({ ok: true, name: '' }); return; }
    const name = String(fd.get('name') || '').trim(), phone = String(fd.get('phone') || '').replace(/[\s.\-]/g, '');
    if (name.length < 2) return setErr('Vui lòng nhập họ và tên.');
    if (!/^(0|\+84)[0-9]{9,10}$/.test(phone)) return setErr('Số điện thoại chưa đúng (ví dụ 0912345678).');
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
      <div role="status" className="rounded-3xl bg-white p-7 text-[#111c38] shadow-2xl md:p-9">
        {done.ok ? (
          <>
            <span className="grid size-13 place-items-center rounded-2xl bg-[#0f766e] text-2xl text-white"><Ic name="circle-check" weight="fill" /></span>
            <h3 className="mt-5 text-2xl font-extrabold tracking-tight">Đã nhận thông tin của {done.name || 'bạn'}!</h3>
            <p className="mt-2 leading-relaxed text-stone-600">
              {done.sent
                ? `Bộ phận học vụ sẽ gọi lại cho bạn trong khung giờ làm việc (${SITE.hours}).`
                : 'Yêu cầu của bạn đã được lưu trực tiếp vào danh sách Tư vấn của trung tâm. Tư vấn viên sẽ liên hệ sớm nhất!'}
            </p>
          </>
        ) : (
          <>
            <span className="grid size-13 place-items-center rounded-2xl bg-amber-400 text-2xl text-[#111c38]"><Ic name="phone" weight="fill" /></span>
            <h3 className="mt-5 text-2xl font-extrabold tracking-tight">Chưa gửi được biểu mẫu</h3>
            <p className="mt-2 leading-relaxed text-stone-600">
              {done.failed ? 'Kết nối mạng đang gián đoạn.' : 'Cổng nhận form đang bảo trì.'} Bạn vui lòng liên hệ trực tiếp qua hotline hoặc Zalo.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {contact.tel && <a className="abc-primary coral !px-5 !py-3" href={contact.tel}><Ic name="phone" weight="fill" /> {contact.hotline}</a>}
              {contact.zalo && <a className="abc-secondary !px-5 !py-3" href={contact.zalo} target="_blank" rel="noopener">Nhắn Zalo</a>}
            </div>
          </>
        )}
        <button type="button" className="mt-6 cursor-pointer text-sm font-bold text-stone-500 underline-offset-4 hover:underline" onClick={() => setDone(null)}>
          Gửi một yêu cầu khác
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="rounded-3xl bg-white p-6 text-[#111c38] shadow-2xl md:p-8">
      <p className="text-xs font-extrabold uppercase tracking-widest text-[#e54d2e]">Đặt lịch hẹn học vụ</p>
      <h3 className="mt-1 mb-4 text-2xl font-extrabold tracking-tight text-[#111c38]">Kiểm tra trình độ & Tư vấn lộ trình</h3>

      <div role="radiogroup" aria-label="Bạn cần" className="mb-4 grid gap-2 sm:grid-cols-3">
        {NEEDS.map(([k, label]) => (
          <button
            type="button"
            role="radio"
            aria-checked={need === k}
            key={k}
            onClick={() => setNeed(k)}
            className={`cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-extrabold leading-snug transition ${
              need === k ? 'border-[#111c38] bg-[#111c38] text-white' : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <Fld label="Họ và tên học viên / phụ huynh">
        <input className={INP} name="name" required maxLength={100} autoComplete="name" placeholder="Nguyễn Minh Khôi" />
      </Fld>
      <Fld label="Số điện thoại (Zalo)">
        <input className={INP} name="phone" required type="tel" inputMode="tel" autoComplete="tel" maxLength={15} placeholder="09xxxxxxxx" />
      </Fld>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Fld label="Chương trình quan tâm">
          <select className={INP} value={course} onChange={(e) => setCourse(e.target.value)}>
            <option value="">Chưa rõ – nhờ tư vấn</option>
            {data.courses.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
        </Fld>
        <Fld label="Cơ sở thuận tiện">
          <select className={INP} required value={branch} onChange={(e) => setBranch(e.target.value)}>
            <option value="">Chọn cơ sở</option>
            {data.branches.map((b) => <option key={b.id} value={b.name}>{b.name}</option>)}
          </select>
        </Fld>
      </div>
      {selection.classCode && (
        <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900">
          Lớp đang quan tâm: {selection.classCode}
        </p>
      )}
      <Fld label="Mục tiêu hoặc khung giờ tiện trao đổi">
        <input className={INP} name="note" maxLength={500} placeholder="Ví dụ: Cần đạt IELTS 6.5 cuối năm; liên hệ sau 18h" />
      </Fld>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" />
      {err && <p role="alert" className="mb-3 text-sm font-bold text-red-600">{err}</p>}
      <button className="abc-primary coral w-full !py-3.5 disabled:opacity-60" type="submit" disabled={busy}>
        {busy ? 'Đang gửi…' : <>Đặt lịch hẹn miễn phí <Ic name="arrow-right" /></>}
      </button>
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

const TEACHER_TOPICS = {
  'images/gv-1.jpg': 'Idioms & Daily Speaking',
  'images/gv-2.jpg': 'IELTS Speaking & Writing',
  'images/gv-3.jpg': 'Grammar & Conditional Structures',
  'images/gv-4.jpg': 'Cambridge & Essential Phrasal Verbs',
};

const COURSE_HIGHLIGHTS = {
  0: ['Phản xạ nghe – nói tự nhiên qua hoạt động nhóm', 'Rèn phát âm chuẩn ngay từ giai đoạn vàng 6–11 tuổi', 'Sổ theo dõi điểm danh & nhận xét giáo viên cuối khóa'],
  1: ['Chuẩn hóa bảng âm IPA & trọng âm câu', 'Thực hành hội thoại 12 chủ đề đời sống thực tế', '70% thời lượng trên lớp dành cho phản xạ nghe – nói'],
  2: ['Mở rộng vốn từ giao tiếp công việc & du lịch', 'Tập phản xạ trực tiếp, bỏ thói quen dịch ngầm từ Việt sang Anh', 'Giáo viên sửa chi tiết ngữ điệu và cấu trúc câu trên lớp'],
  3: ['Phát triển toàn diện 4 kỹ năng theo chuẩn CEFR B1', 'Viết luận ngắn, email công việc & thuyết trình theo chủ đề', 'Nền tảng học thuật vững chắc trước khi vào IELTS'],
  4: ['Chiến thuật phân tích đề & phân bổ thời gian phòng thi', 'Chấm chữa chi tiết từng bài Writing & Speaking 1-1', 'Thi thử định kỳ đánh giá sự tiến bộ theo band điểm'],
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
  const [activeSlide, setActiveSlide] = useState(1); // mặc định mở ảnh thầy Minh Phúc IELTS rất sáng & trực diện
  const [pauseSlide, setPauseSlide] = useState(false);

  const scrolled = useScrolled(12);
  useSpotlight();
  const contact = useContact(data);
  useJsonLd(data, contact);

  const open = data.classes;
  // Ưu tiên hiển thị đúng 4 giảng viên có ảnh lớp học thật của trung tâm
  const featuredTeachers = data.teachers.some((t) => t.photo)
    ? data.teachers.filter((t) => t.photo)
    : data.teachers;

  useEffect(() => {
    if (featuredTeachers.length <= 1 || pauseSlide) return undefined;
    const timer = setInterval(() => {
      setActiveSlide((i) => (i + 1) % featuredTeachers.length);
    }, 4600);
    return () => clearInterval(timer);
  }, [featuredTeachers.length, pauseSlide]);

  const st = data.stats || {};
  const consult = (o = {}) => { setSelection((s) => ({ key: s.key + 1, ...o })); scrollTo('tu-van'); };
  const openReg = (o = {}) => { if (onRegister) onRegister(o); else consult(o); };
  const jump = (id) => (e) => { e.preventDefault(); setMenu(false); scrollTo(id); };

  const hasProof = SITE.testimonials.length > 0;
  const nav = [
    ['giang-vien', 'Giảng viên'],
    ['khoa-hoc', 'Chương trình học'],
    ['lop-mo', 'Lịch khai giảng & Học phí'],
    ['phuong-phap', 'Phương pháp'],
    ...(SITE.results.length ? [['ket-qua', 'Kết quả']] : []),
    ['chi-nhanh', 'Cơ sở'],
  ];

  const teacherCount = featuredTeachers.length || st.teachers || 0;
  const stats = [
    { text: '98%', label: 'Học viên đạt chuẩn đầu ra cam kết' },
    { n: teacherCount, suffix: '', label: 'Giảng viên cơ hữu IELTS 8.0–8.5' },
    { n: data.courses.length || 6, suffix: '', label: 'Lộ trình từ Mất gốc đến IELTS' },
    { n: data.branches.length || 4, suffix: '', label: 'Cơ sở học tập tại Hà Nội' },
  ];

  const method = [
    ['01', 'Sĩ số nhỏ để ai cũng được nói', `Mỗi lớp giới hạn tối đa ${CFG.maxStudents} học viên. Giảng viên nhớ tên, nắm rõ điểm yếu phát âm và sửa bài trực tiếp cho từng người.`],
    ['02', 'Xếp lớp đúng năng lực thực tế', 'Học viên làm bài đánh giá 4 kỹ năng miễn phí trước khi xếp lớp — bắt đầu đúng chỗ mình thiếu, không học lại kiến thức cũ.'],
    ['03', 'Học phí & Thời khóa biểu minh bạch', `Đăng ký giữ chỗ online trong ${CFG.holdDays} ngày, xác nhận nhập học từ ${CFG.minPaidPct * 100}% học phí, theo dõi từng buổi học và biên lai trên Cổng học viên.`],
    ['04', 'Không lo mất bài khi bận đột xuất', `Học viên nghỉ có phép được xếp học bù sang lớp cùng trình độ (tối đa ${CFG.maxMakeup} buổi) hoặc bảo lưu học phí đến ${CFG.reserveMonths} tháng.`],
  ];

  const filteredCourses = data.courses.filter((c) => courseTab === 'all' || courseCategory(c) === courseTab);
  const filteredOpen = open.filter((c) => !classBranchFilter || c.branchId === classBranchFilter);
  const spotlightClass = open.find((c) => c.seats > 0) || open[0];
  const spotlightCourse = spotlightClass ? find(data.courses, spotlightClass.courseId) : null;
  const spotlightBranch = spotlightClass ? find(data.branches, spotlightClass.branchId) : null;
  const heroTeacher = featuredTeachers[activeSlide % Math.max(1, featuredTeachers.length)] || featuredTeachers[0];
  const branchOnMap = find(data.branches, mapBranch).id ? find(data.branches, mapBranch) : data.branches[0];

  return (
    <div className="abc-public overflow-x-clip pb-16 md:pb-0">
      <ScrollProgress />
      <div className="hidden md:block"><BackToTop /></div>

      {/* HEADER */}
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
                  className={`abc-secondary !px-3.5 !py-2 text-xs no-underline ${
                    studentUser ? '!border-emerald-300 !bg-emerald-50 !text-emerald-900' : ''
                  }`}
                >
                  <Ic name="user-graduate" weight="fill" className="text-[#e54d2e]" />
                  <span>{studentUser ? `${studentUser.code} · Lớp & Học phí` : 'Cổng học viên'}</span>
                </a>
              )}
              {internal && (
                <a
                  className="abc-secondary hidden !px-3.5 !py-2 text-xs no-underline sm:inline-flex"
                  href={user ? '#/app/dashboard' : '#/login'}
                >
                  <Ic name={user ? 'arrow-right' : 'lock'} />
                  {user ? 'Quản trị' : 'Nhân viên'}
                </a>
              )}
              <button className="abc-primary coral hidden !px-4.5 !py-2.5 text-xs sm:inline-flex" onClick={() => openReg()}>
                Đăng ký học thử <Ic name="arrow-right" />
              </button>
              <button className="abc-secondary !px-3.5 !py-2 xl:hidden" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
                <Ic name={menu ? 'xmark' : 'bars'} />
              </button>
            </div>
          </div>

          {menu && (
            <nav className="mt-3 grid gap-1 rounded-2xl border border-stone-200 bg-white p-3 shadow-xl xl:hidden" aria-label="Điều hướng di động">
              {nav.map(([id, label]) => (
                <a key={id} className="rounded-xl px-4 py-2 text-sm font-bold text-[#111c38] hover:bg-stone-100" href={`#${id}`} onClick={jump(id)}>
                  {label}
                </a>
              ))}
              {internal && (
                <a className="rounded-xl bg-stone-100 px-4 py-2 text-sm font-extrabold text-[#111c38]" href="#/student" onClick={() => setMenu(false)}>
                  {studentUser ? `Cổng học viên (${studentUser.name} · ${studentUser.code})` : 'Cổng học viên (Xem lớp & Học phí)'}
                </a>
              )}
              {internal && (
                <a className="rounded-xl px-4 py-2 text-sm font-bold text-stone-600 hover:bg-stone-50" href={user ? '#/app/dashboard' : '#/login'} onClick={() => setMenu(false)}>
                  {user ? 'Vào trang quản trị' : 'Đăng nhập Nhân viên / Giáo viên'}
                </a>
              )}
              <button
                type="button"
                onClick={() => { setMenu(false); openReg(); }}
                className="abc-primary coral mt-1 !py-2.5 text-xs"
              >
                Đăng ký học thử & Xem học phí
              </button>
            </nav>
          )}
        </div>
      </header>

      {/* HERO SECTION — EDITORIAL & REAL CLASSROOM PHOTOGRAPHY */}
      <section className="abc-hero relative isolate overflow-hidden" id="ve-chung-toi">
        <span className="abc-dots" />
        <div className="abc-wrap relative z-10 grid items-center gap-12 pb-16 pt-10 md:pb-22 md:pt-14 lg:grid-cols-[1.06fr_0.94fr]">
          <div>
            <Reveal>
              <div className="inline-flex items-center gap-2.5 rounded-full border border-stone-300/80 bg-white/90 px-4 py-1.5 text-xs font-bold text-stone-700 shadow-2xs">
                <span className="abc-live-dot size-2 rounded-full bg-emerald-600" />
                <span>Đang mở ghi danh khóa mới tại {data.branches.length} cơ sở {SITE.city}</span>
              </div>

              <h1 className="abc-hero-title mt-6">
                Học tiếng Anh để{' '}
                <span className="relative inline-block">
                  <span className="abc-serif font-normal text-[#e54d2e]">nói được,</span>
                  <svg aria-hidden="true" viewBox="0 0 220 14" className="absolute -bottom-1.5 left-0 w-full text-[#e54d2e]/70">
                    <path d="M3 10.5C58 3.5 154 2.5 217 9.5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
                  </svg>
                </span>
                <br />
                không chỉ để thi qua.
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-stone-600 sm:text-[17px]">
                Lớp học quy mô nhỏ tối đa <b className="text-[#111c38]">{CFG.maxStudents} học viên</b>, trực tiếp đứng lớp bởi đội ngũ thầy giáo cơ hữu chuyên môn cao. Đăng ký thử trực tuyến trong 30 giây để nhận mã học viên, xem lịch học từng buổi và học phí minh bạch.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button className="group abc-primary coral !px-7 !py-4 !text-[15px]" onClick={() => openReg()}>
                  <span>Đăng ký học thử & Xem học phí</span>
                  <Ic name="arrow-right" className="transition-transform duration-200 group-hover:translate-x-1" />
                </button>
                <a href="#lop-mo" onClick={jump('lop-mo')} className="abc-secondary !px-6 !py-4 !text-[15px] no-underline">
                  Xem lịch khai giảng
                </a>
              </div>
            </Reveal>

            {/* Cụm chân dung 4 thầy giáo thật ngay dưới Hero CTA */}
            {featuredTeachers.length > 0 && (
              <Reveal delay={140} className="mt-10 flex flex-wrap items-center gap-4 border-t border-stone-200/90 pt-6">
                <div className="flex -space-x-3">
                  {featuredTeachers.slice(0, 4).map((t, idx) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      title={`Xem ảnh lớp thầy ${t.name}`}
                      className={`relative size-11 cursor-pointer overflow-hidden rounded-full border-2 transition-transform hover:z-10 hover:scale-110 ${
                        activeSlide === idx ? 'z-10 border-[#e54d2e] ring-2 ring-[#e54d2e]/30' : 'border-white'
                      }`}
                    >
                      {t.photo ? (
                        <img src={t.photo} alt={t.name} className="size-full object-cover object-top" />
                      ) : (
                        <span className="grid size-full place-items-center bg-[#111c38] text-xs font-bold text-white">{t.name.split(' ').at(-1)?.[0]}</span>
                      )}
                    </button>
                  ))}
                </div>
                <div className="text-xs leading-snug text-stone-600">
                  <b className="block text-sm text-[#111c38]">100% Giảng viên cơ hữu trực tiếp đứng lớp</b>
                  <span>Chứng chỉ TESOL, CELTA, Cambridge & IELTS 8.0–8.5 · Bấm ảnh để xem lớp học thật</span>
                </div>
              </Reveal>
            )}
          </div>

          {/* Cột phải Hero: Khung ảnh lớp học thật có hiệu ứng chuyển ảnh & nghiêng 3D */}
          <Reveal delay={120} className="relative mx-auto w-full max-w-[460px]">
            <div
              onMouseEnter={() => setPauseSlide(true)}
              onMouseLeave={() => setPauseSlide(false)}
              className="relative"
            >
              <Tilt max={4} className="relative">
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2rem] border-4 border-white bg-stone-200 shadow-[0_28px_60px_-20px_rgba(17,28,56,0.28)]">
                  {featuredTeachers.map((t, idx) => (
                    <img
                      key={t.id}
                      src={t.photo || SITE.heroImage}
                      alt={`Thầy ${t.name} trên lớp học ABC English`}
                      fetchpriority={idx === activeSlide ? 'high' : 'auto'}
                      className={`absolute inset-0 size-full object-cover object-top transition-all duration-700 ease-out ${
                        idx === activeSlide ? 'scale-100 opacity-100' : 'pointer-events-none scale-105 opacity-0'
                      }`}
                    />
                  ))}

                  {/* Lớp phủ chân ảnh ghi tên thầy & chủ đề bài giảng trên bảng */}
                  {heroTeacher && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0b1326]/92 via-[#0b1326]/50 to-transparent p-6 pt-16 text-white">
                      <div className="flex items-end justify-between gap-3">
                        <div>
                          <span className="inline-block rounded-full bg-white/18 px-3 py-0.5 text-[11px] font-bold tracking-wide text-amber-300 backdrop-blur-xs">
                            {TEACHER_TOPICS[heroTeacher.photo] || heroTeacher.specialty}
                          </span>
                          <h3 className="mt-1.5 text-lg font-extrabold tracking-tight text-white">
                            Thầy {heroTeacher.name}
                          </h3>
                          <p className="text-xs text-stone-200">
                            {heroTeacher.specialty} {heroTeacher.ielts ? `· IELTS ${heroTeacher.ielts}` : ''}
                          </p>
                        </div>
                        <div className="flex gap-1.5 pb-1">
                          {featuredTeachers.map((t, idx) => (
                            <button
                              key={t.id}
                              type="button"
                              aria-label={`Ảnh giảng viên ${idx + 1}`}
                              onClick={() => setActiveSlide(idx)}
                              className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                                idx === activeSlide ? 'w-6 bg-[#e54d2e]' : 'w-1.5 bg-white/50 hover:bg-white'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </Tilt>

              {/* Thẻ vé giữ chỗ lớp sắp khai giảng nổi tự nhiên góc dưới trái */}
              {spotlightClass && spotlightCourse && (
                <div className="abc-float mt-4 rounded-2xl border border-stone-200/90 bg-white/95 p-4 shadow-xl backdrop-blur-md sm:absolute sm:-bottom-6 sm:-left-8 sm:mt-0 sm:w-76">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
                    <span className="text-[#0f766e]">● ĐANG NHẬN ĐĂNG KÝ ({spotlightClass.seats} CHỖ)</span>
                    <span className="text-[#e54d2e]">{vnd(spotlightCourse.fee)}</span>
                  </div>
                  <p className="mt-1 text-sm font-extrabold text-[#111c38]">
                    {spotlightCourse.name}
                  </p>
                  <p className="mt-0.5 text-xs text-stone-500">
                    {spotlightBranch?.name} · {spotlightClass.schedule}
                  </p>
                  <button
                    type="button"
                    onClick={() => openReg({ classId: spotlightClass.id, courseId: spotlightCourse.id })}
                    className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 text-xs font-extrabold text-[#111c38] hover:text-[#e54d2e]"
                  >
                    Đăng ký giữ chỗ lớp {spotlightClass.code} <Ic name="arrow-right" />
                  </button>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {/* BĂNG CHUYỀN CHỦ ĐỀ BÀI GIẢNG THỰC TẾ */}
      <Marquee
        items={[
          'IELTS Speaking & Academic Writing',
          'Idioms & Daily Conversation',
          'Essential Phrasal Verbs',
          'Grammar & Conditional Sentences',
          `Lớp tiêu chuẩn tối đa ${CFG.maxStudents} học viên`,
          'Kiểm tra đầu vào 4 kỹ năng miễn phí',
          `Giữ chỗ trực tuyến ${CFG.holdDays} ngày`,
        ]}
      />

      {/* CON SỐ THỰC TẾ */}
      <section className="border-b border-stone-200/80 bg-white py-10">
        <div className="abc-wrap grid grid-cols-2 gap-6 lg:grid-cols-4">
          {stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 70} className="border-l-2 border-[#e54d2e]/30 pl-4">
              <b className="block text-3xl font-extrabold tracking-tight text-[#111c38] md:text-4xl">
                {s.text ?? <><CountUp to={s.n} />{s.suffix}</>}
              </b>
              <span className="mt-1 block text-xs font-semibold text-stone-500 sm:text-sm">{s.label}</span>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ĐỘI NGŨ 4 GIÁO VIÊN CỦA TRUNG TÂM (HIỂN THỊ CHÂN DUNG 3:4 SẮC NÉT) */}
      <section id="giang-vien" className="abc-section">
        <div className="abc-wrap">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <SectionTitle
              eyebrow="Đội ngũ giảng dạy"
              title="Những người thầy trực tiếp"
              accent="đồng hành trên lớp."
              desc="Không dùng trợ giảng dạy thay. Mỗi lớp học đều do đội ngũ giảng viên cơ hữu giàu kinh nghiệm sư phạm trực tiếp giảng dạy, sửa bài và theo sát tiến độ từng buổi."
            />
            <button type="button" onClick={() => consult({ need: 'test' })} className="abc-secondary mb-11 !px-5 !py-3 text-xs">
              Đặt lịch kiểm tra đầu vào cùng giảng viên <Ic name="arrow-right" />
            </button>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredTeachers.map((t, i) => (
              <Reveal key={t.id} delay={i * 85} className="h-full">
                <article className="group abc-card abc-hover flex h-full flex-col overflow-hidden">
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-stone-200">
                    {t.photo ? (
                      <img
                        src={t.photo}
                        alt={`Giảng viên ${t.name}`}
                        loading="lazy"
                        className="size-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-106"
                      />
                    ) : (
                      <div className="grid size-full place-items-center bg-[#111c38] text-5xl font-extrabold text-white">
                        {t.name.split(' ').at(-1)?.[0]}
                      </div>
                    )}

                    {/* Nhãn điểm IELTS / Chứng chỉ nổi tinh tế góc trên */}
                    <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-1.5">
                      {t.ielts && (
                        <span className="rounded-full bg-[#111c38]/85 px-3 py-1 text-[11px] font-extrabold text-amber-300 backdrop-blur-xs">
                          IELTS {t.ielts}
                        </span>
                      )}
                    </div>

                    {/* Chủ đề trên bảng hiện lên khi di chuột */}
                    {TEACHER_TOPICS[t.photo] && (
                      <div className="absolute inset-x-3 bottom-3 translate-y-2 rounded-xl bg-white/92 px-3 py-2 text-[11px] font-bold text-[#111c38] opacity-0 shadow-md backdrop-blur-xs transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                        Chuyên đề: <span className="text-[#e54d2e]">{TEACHER_TOPICS[t.photo]}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#e54d2e]">
                        {t.specialty || 'Giảng viên Anh ngữ'}
                      </p>
                      <h3 className="mt-1 text-lg font-extrabold tracking-tight text-[#111c38]">
                        Thầy {t.name}
                      </h3>
                      {t.degree && (
                        <p className="mt-1 text-xs font-semibold text-stone-500">{t.degree}</p>
                      )}
                      {t.bio && (
                        <p className="mt-2.5 text-xs leading-relaxed text-stone-600">{t.bio}</p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => openReg()}
                      className="mt-4 inline-flex cursor-pointer items-center gap-1.5 border-t border-stone-100 pt-3.5 text-xs font-extrabold text-[#111c38] transition-colors group-hover:text-[#e54d2e]"
                    >
                      <span>Đăng ký lớp học thử</span>
                      <Ic name="arrow-right" className="transition-transform duration-200 group-hover:translate-x-1" />
                    </button>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CHƯƠNG TRÌNH ĐÀO TẠO */}
      <section id="khoa-hoc" className="abc-section abc-soft">
        <div className="abc-wrap">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-6">
            <SectionTitle
              eyebrow="Chương trình đào tạo"
              title="Lộ trình học tập rõ ràng,"
              accent="học phí niêm yết công khai."
              desc="Mỗi khóa học kéo dài 24 buổi với giáo trình chuẩn hóa và bài kiểm tra đánh giá cuối kỳ."
            />
            <div className="mb-11 flex flex-wrap gap-2">
              {[
                ['all', `Tất cả (${data.courses.length})`],
                ['kids', 'Thiếu nhi (6–11 tuổi)'],
                ['comm', 'Giao tiếp thực tế'],
                ['ielts', 'Học thuật & IELTS'],
              ].map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setCourseTab(k)}
                  className={`cursor-pointer rounded-full px-4 py-2 text-xs font-extrabold transition ${
                    courseTab === k
                      ? 'bg-[#111c38] text-white shadow-sm'
                      : 'border border-stone-300/80 bg-white text-stone-700 hover:border-[#111c38]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((c, i) => {
              const openOfCourse = open.filter((cl) => cl.courseId === c.id && cl.seats > 0);
              const perSession = Math.round((c.fee || 0) / (c.sessions || 24));
              const bullets = COURSE_HIGHLIGHTS[c.level] || COURSE_HIGHLIGHTS[1];
              return (
                <Reveal key={c.id} delay={(i % 3) * 75} className="h-full">
                  <article className="abc-card abc-hover abc-spot flex h-full flex-col p-7">
                    <div className="flex items-center justify-between gap-2">
                      <span className="abc-serif text-2xl text-stone-400">
                        {String(i + 1).padStart(2, '0')}.
                      </span>
                      {openOfCourse.length > 0 ? (
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-extrabold text-[#0f766e]">
                          ● Đang mở {openOfCourse.length} lớp
                        </span>
                      ) : (
                        <span className="rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold text-stone-600">
                          Sắp mở đợt mới
                        </span>
                      )}
                    </div>

                    <p className="mt-4 text-xs font-extrabold uppercase tracking-widest text-[#e54d2e]">
                      Mã {c.code} · {c.sessions} buổi
                    </p>
                    <h3 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111c38]">{c.name}</h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-stone-600">{c.desc}</p>

                    <ul className="mt-5 flex-1 space-y-2.5 border-t border-stone-100 pt-4 text-xs font-medium text-stone-600">
                      {bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2">
                          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#e54d2e]" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-6 border-t border-stone-100 pt-5">
                      <div className="flex items-baseline justify-between gap-2">
                        <div>
                          <span className="block text-[11px] font-bold uppercase text-stone-400">Học phí trọn khóa</span>
                          <b className="text-xl font-extrabold text-[#111c38]">{vnd(c.fee)}</b>
                        </div>
                        <span className="text-xs font-semibold text-stone-500">
                          ~{vnd(perSession)} / buổi
                        </span>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => openReg({ courseId: c.id, classId: openOfCourse[0]?.id || '', course: c.name, need: 'trial' })}
                          className="abc-primary coral !px-3 !py-2.5 !text-xs"
                        >
                          Đăng ký thử
                        </button>
                        <button
                          type="button"
                          onClick={() => consult({ course: c.name })}
                          className="abc-secondary !px-3 !py-2.5 !text-xs"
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
        </div>
      </section>

      {/* LỊCH KHAI GIẢNG & HỌC PHÍ TRỰC TUYẾN */}
      <section id="lop-mo" className="abc-section">
        <div className="abc-wrap">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-6">
            <SectionTitle
              eyebrow="Lịch khai giảng"
              title="Chọn lớp đang mở &"
              accent="giữ chỗ trực tuyến."
              desc={`Giữ chỗ miễn phí ${CFG.holdDays} ngày ngay trên hệ thống. Sau khi đăng ký, học viên xem được ngay phòng học, lịch 24 buổi và chi tiết học phí.`}
            />
            {data.branches.length > 1 && (
              <div className="mb-11 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setClassBranchFilter('')}
                  className={`cursor-pointer rounded-full px-4 py-2 text-xs font-extrabold transition ${
                    !classBranchFilter ? 'bg-[#111c38] text-white' : 'border border-stone-300 bg-white text-stone-600 hover:border-[#111c38]'
                  }`}
                >
                  Tất cả cơ sở
                </button>
                {data.branches.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setClassBranchFilter(b.id)}
                    className={`cursor-pointer rounded-full px-4 py-2 text-xs font-extrabold transition ${
                      classBranchFilter === b.id ? 'bg-[#111c38] text-white' : 'border border-stone-300 bg-white text-stone-600 hover:border-[#111c38]'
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
              {filteredOpen.map((c, i) => {
                const course = find(data.courses, c.courseId);
                const branch = find(data.branches, c.branchId);
                const teacher = find(data.teachers, c.teacherId);
                const cap = c.maxStudents || CFG.maxStudents;
                const filled = Math.max(0, cap - c.seats);
                const fillPct = Math.min(100, Math.round((filled / cap) * 100));
                const minDeposit = Math.ceil((course.fee || 0) * CFG.minPaidPct);

                return (
                  <Reveal key={c.id} delay={(i % 3) * 80} className="h-full">
                    <article className="abc-card abc-hover abc-spot flex h-full flex-col justify-between border-l-4 border-l-[#111c38] p-6">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-stone-100 px-2.5 py-1 text-xs font-extrabold tracking-tight text-[#111c38]">
                            {c.code}
                          </span>
                          <span
                            className={`rounded-full px-3 py-0.5 text-xs font-extrabold ${
                              c.seats === 0
                                ? 'bg-rose-50 text-rose-700'
                                : c.seats <= 5
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-50 text-[#0f766e]'
                            }`}
                          >
                            {c.seats === 0 ? 'Hết chỗ' : `Còn ${c.seats}/${cap} chỗ`}
                          </span>
                        </div>

                        <h3 className="mt-3.5 text-xl font-extrabold text-[#111c38]">{course.name}</h3>

                        <div className="mt-3.5 space-y-2 text-xs text-stone-600">
                          <p className="flex items-center gap-2">
                            <Ic name="location-dot" weight="fill" className="text-[#e54d2e]" />
                            <b className="text-stone-800">{branch.name}</b>
                          </p>
                          <p className="flex items-center gap-2">
                            <Ic name="calendar-days" weight="fill" className="text-[#111c38]" />
                            <b className="text-stone-800">{c.schedule}</b>
                          </p>
                          <p className="flex items-center gap-2">
                            <Ic name="clock" weight="fill" className="text-[#111c38]" />
                            <span>Khai giảng: <b className="text-stone-800">{dmy(c.startDate) || 'Đang cập nhật'}</b> · {course.sessions} buổi</span>
                          </p>
                          {teacher.name && (
                            <p className="flex items-center gap-2">
                              <Ic name="chalkboard-user" weight="fill" className="text-[#111c38]" />
                              <span>Giảng viên: <b className="text-stone-800">Thầy {teacher.name}</b></span>
                            </p>
                          )}
                        </div>

                        <div className="mt-4">
                          <div className="h-1.5 overflow-hidden rounded-full bg-stone-100">
                            <div className="h-full rounded-full bg-[#111c38] transition-all duration-500" style={{ width: `${Math.max(12, fillPct)}%` }} />
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 border-t border-stone-100 pt-4">
                        <div className="flex items-baseline justify-between">
                          <div>
                            <span className="text-[11px] font-bold uppercase text-stone-400">Học phí khóa học</span>
                            <b className="block text-xl font-extrabold text-[#111c38]">{vnd(course.fee)}</b>
                          </div>
                          <span className="text-right text-[11px] text-stone-500">
                            Xác nhận chỗ ({CFG.minPaidPct * 100}%)<br />
                            <b className="text-stone-800">{vnd(minDeposit)}</b>
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={!c.seats}
                          onClick={() => openReg({ classId: c.id, courseId: course.id, course: course.name, branch: branch.name, classCode: c.code })}
                          className="group abc-primary mt-4 w-full !py-3 text-xs disabled:opacity-50"
                        >
                          {c.seats ? (
                            <>
                              <span>Đăng ký lớp này & Xem học phí</span>
                              <Ic name="arrow-right" className="transition-transform duration-200 group-hover:translate-x-1" />
                            </>
                          ) : (
                            'Lớp đã đủ sĩ số'
                          )}
                        </button>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          ) : (
            <div className="abc-card p-8 text-center text-stone-600">
              Cơ sở này đang xếp lịch khai giảng đợt mới. Hãy chọn <b>Tất cả cơ sở</b> hoặc để lại thông tin tư vấn bên dưới.
            </div>
          )}
        </div>
      </section>

      {/* PHƯƠNG PHÁP & QUYỀN LỢI HỌC VIÊN */}
      <section id="phuong-phap" className="abc-navy">
        <div className="abc-wrap abc-section grid items-center gap-12 lg:grid-cols-[0.95fr_1.15fr]">
          <Reveal>
            <p className="abc-eyebrow !text-amber-400">Cách chúng tôi dạy học</p>
            <h2 className="abc-heading !text-white">
              Thực chất trong từng giờ học, <span className="abc-serif font-normal text-amber-300">rõ ràng</span> trong từng khoản phí.
            </h2>
            <p className="mt-4 max-w-md leading-relaxed text-stone-300">
              Tại ABC English, học viên không phải đoán xem mình đang ở đâu. Từ kết quả kiểm tra đầu vào, lịch điểm danh từng buổi cho tới biên lai học phí đều được cập nhật minh bạch.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="abc-primary coral !px-7 !py-3.5" onClick={() => openReg()}>
                Đăng ký trải nghiệm lớp học <Ic name="arrow-right" />
              </button>
              {internal && (
                <a href="#/student" className="abc-secondary !border-white/20 !bg-white/10 !px-6 !py-3.5 !text-white no-underline hover:!bg-white hover:!text-[#111c38]">
                  Vào Cổng Học Viên
                </a>
              )}
            </div>
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2">
            {method.map(([num, t, d], i) => (
              <Reveal key={num} delay={i * 80}>
                <div className="abc-glass h-full p-6">
                  <span className="abc-serif text-2xl text-amber-300">{num}.</span>
                  <h3 className="mt-3 text-lg font-extrabold tracking-tight text-white">{t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-300">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* THÀNH TÍCH & CẢM NHẬN HỌC VIÊN */}
      {(SITE.results.length > 0 || hasProof) && (
        <section id="ket-qua" className="abc-section">
          <div className="abc-wrap">
            <SectionTitle
              eyebrow="Kết quả thực tế"
              title="Học viên nói gì sau khi"
              accent="hoàn thành khóa học?"
              desc={SITE.outcomeGuarantee || 'Tiến bộ đo bằng điểm số đầu vào – cuối kỳ và sự tự tin khi giao tiếp thực tế.'}
            />

            {SITE.results.length > 0 && (
              <div className="mb-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {SITE.results.map((r, i) => (
                  <Reveal key={i} delay={i * 70} className="h-full">
                    <div className="abc-card abc-hover flex h-full flex-col justify-between p-6">
                      <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-widest text-stone-400">{r.exam}</span>
                        <p className="mt-2 flex items-baseline gap-2 font-extrabold tracking-tight text-[#111c38]">
                          {r.before && (
                            <>
                              <span className="text-xl text-stone-400">{r.before}</span>
                              <Ic name="arrow-right" className="text-sm text-stone-400" />
                            </>
                          )}
                          <span className="text-4xl text-[#e54d2e]">{r.after}</span>
                        </p>
                      </div>
                      <div className="mt-4 border-t border-stone-100 pt-3.5">
                        <h3 className="text-sm font-extrabold text-[#111c38]">{r.name}</h3>
                        <p className="mt-0.5 text-xs font-semibold text-stone-500">
                          {[r.course, r.months && `${r.months} tháng`].filter(Boolean).join(' · ')}
                        </p>
                        {r.note && <p className="mt-1.5 text-xs leading-relaxed text-stone-600">{r.note}</p>}
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            )}

            {hasProof && (
              <div id="cam-nhan" className="grid gap-5 md:grid-cols-3">
                {SITE.testimonials.map((t, i) => (
                  <Reveal key={i} delay={i * 85} className="h-full">
                    <figure className="abc-card flex h-full flex-col justify-between p-7">
                      <div>
                        <span className="abc-serif text-5xl leading-none text-[#e54d2e]/35">“</span>
                        <blockquote className="-mt-2 text-[15px] leading-relaxed text-stone-700">{t.text}</blockquote>
                      </div>
                      <figcaption className="mt-6 flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
                        <div>
                          <b className="block text-sm text-[#111c38]">{t.name}</b>
                          <span className="text-xs text-stone-500">{t.role}</span>
                        </div>
                        {t.rating > 0 && (
                          <span className="flex gap-0.5 text-amber-500" aria-label={`${t.rating} sao`}>
                            {Array.from({ length: Math.min(5, t.rating) }, (_, k) => <Ic key={k} name="star" weight="fill" />)}
                          </span>
                        )}
                      </figcaption>
                    </figure>
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* FORM TƯ VẤN */}
      <section id="tu-van" className="abc-wrap pb-20">
        <div className="overflow-hidden rounded-[2rem] bg-[#111c38] p-7 shadow-2xl md:p-12">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <Reveal>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-amber-300">Kiểm tra đầu vào 0đ</p>
              <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-white md:text-4xl">
                Chưa chắc mình thuộc trình độ nào? <span className="abc-serif font-normal text-amber-300">Hãy để thầy cô kiểm tra giúp bạn.</span>
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-300 sm:text-base">
                Buổi đánh giá năng lực 4 kỹ năng hoàn toàn miễn phí. Bạn biết ngay mức hiện tại, lộ trình cần học bao nhiêu buổi và tổng chi phí trước khi quyết định.
              </p>
              <div className="mt-6 space-y-2.5 text-sm text-stone-200">
                {[
                  'Nhận phiếu đánh giá trình độ & lộ trình học ngay trong ngày',
                  'Học thử 1 buổi thực tế tại lớp trước khi đóng học phí',
                  'Hoặc tự đăng ký giữ chỗ lớp đang mở trực tuyến chỉ trong 30 giây',
                ].map((x) => (
                  <p key={x} className="flex items-start gap-2.5">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-400" />
                    <span>{x}</span>
                  </p>
                ))}
              </div>
              {internal && (
                <div className="mt-8 flex flex-wrap gap-3">
                  <button type="button" onClick={() => openReg()} className="abc-primary coral !px-6 !py-3 text-xs">
                    Tự chọn lớp & Xem học phí ngay <Ic name="arrow-right" />
                  </button>
                </div>
              )}
            </Reveal>
            <LeadForm key={selection.key} data={data} selection={selection} saveLocal={saveLocal} contact={contact} />
          </div>
        </div>
      </section>

      {/* HỆ THỐNG CƠ SỞ & BẢN ĐỒ */}
      <section id="chi-nhanh" className="abc-section abc-soft">
        <div className="abc-wrap">
          <SectionTitle eyebrow="Hệ thống cơ sở" title="Bốn cơ sở học tập tại" accent={SITE.city} desc="Chọn cơ sở gần bạn nhất để xem địa chỉ phòng học và bản đồ chỉ đường." />
          <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
            <div className="grid content-start gap-3">
              {data.branches.map((b) => {
                const on = branchOnMap?.id === b.id;
                return (
                  <div key={b.id} className={`abc-card p-5 transition ${on ? '!border-[#111c38] ring-2 ring-[#111c38]/10' : ''}`}>
                    <button type="button" className="flex w-full cursor-pointer items-start justify-between gap-4 text-left" onClick={() => setMapBranch(b.id)} aria-pressed={on}>
                      <span>
                        <b className="block text-base font-extrabold tracking-tight text-[#111c38]">{b.name}</b>
                        <span className="mt-1 block text-sm text-stone-600">{b.address}</span>
                      </span>
                      <span className={`mt-1 size-2.5 shrink-0 rounded-full ${on ? 'bg-[#e54d2e]' : 'bg-stone-300'}`} />
                    </button>
                    <div className="mt-3.5 flex flex-wrap gap-2">
                      {b.phone && <a className="abc-secondary !px-3.5 !py-1.5 text-xs no-underline" href={telHref(b.phone)}><Ic name="phone" weight="fill" className="text-[#e54d2e]" />{b.phone}</a>}
                      <a className="abc-secondary !px-3.5 !py-1.5 text-xs no-underline" href={mapHref(`${b.address}, ${SITE.city}`)} target="_blank" rel="noopener"><Ic name="directions" weight="fill" />Chỉ đường</a>
                      <button className="abc-primary !px-3.5 !py-1.5 text-xs" onClick={() => openReg({ branch: b.name })}>Xem lớp tại đây</button>
                    </div>
                  </div>
                );
              })}
            </div>
            {branchOnMap && (
              <div className="abc-card min-h-[360px] overflow-hidden !rounded-3xl p-0 lg:sticky lg:top-24 lg:h-[450px]">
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
      <footer className="border-t border-stone-200 bg-[#faf8f4] pb-10 pt-12">
        <div className="abc-wrap grid gap-10 md:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-stone-600">
              <b className="text-[#111c38]">{SITE.fullName}</b><br />
              Môi trường học tiếng Anh thực chất, giảng viên tận tâm, lộ trình và học phí minh bạch.
            </p>
          </div>
          <div className="space-y-2.5 text-sm text-stone-600">
            <p className="font-extrabold text-[#111c38]">Liên hệ & Giờ làm việc</p>
            {contact.tel && <p>Hotline: <a className="font-bold text-[#111c38]" href={contact.tel}>{contact.hotline}</a></p>}
            {contact.zalo && <p><a className="font-bold text-[#111c38]" href={contact.zalo} target="_blank" rel="noopener">Zalo tư vấn học vụ</a></p>}
            <p>{SITE.hours}</p>
          </div>
          <div className="space-y-2 text-sm text-stone-600">
            <p className="font-extrabold text-[#111c38]">Cơ sở tại {SITE.city}</p>
            {data.branches.map((b) => <p key={b.id}><b className="text-stone-800">{b.name}:</b> {b.address}</p>)}
          </div>
        </div>
        <div className="abc-wrap mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-stone-200/80 pt-6 text-xs text-stone-500">
          <p>© {new Date().getFullYear()} {SITE.fullName}.</p>
          <nav className="flex flex-wrap gap-4 font-bold">
            {nav.map(([id, label]) => <a key={id} href={`#${id}`} onClick={jump(id)}>{label}</a>)}
            {internal && <a href="#/student" className="text-[#e54d2e]">Cổng học viên</a>}
            {internal && <a href={user ? '#/app/dashboard' : '#/login'} className="text-stone-500">{user ? 'Quản trị' : 'Nhân viên'}</a>}
          </nav>
        </div>
      </footer>

      <ContactDock contact={contact} onRegister={() => openReg()} />
    </div>
  );
}
