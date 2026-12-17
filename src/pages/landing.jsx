/* landing.jsx – Trang chủ tuyển sinh phong cách Editorial tự nhiên, chân thực.
 * Dùng chung cho:
 *   - phần mềm nội bộ (public.jsx truyền dữ liệu từ CSDL + mở hộp thoại Đăng ký học thử & Cổng học viên);
 *   - website công khai (web.jsx đọc public/site-data.json, form gửi tới SITE.lead.endpoint). */
import { useEffect, useState } from 'react';
import { Reveal, CountUp, Tilt, Marquee, ScrollProgress, BackToTop, useScrolled, useSpotlight, confetti } from '../fx.jsx';
import { CFG, U } from '../lib/rules.js';
import { NEEDS } from '../lib/site-data.js';
import { sendLead, rateLimited } from '../lib/lead.js';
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
    className="flex shrink-0 items-center gap-2.5 whitespace-nowrap no-underline"
  >
    <span className="abc-logo">A</span>
    <span className="leading-tight">
      <b className={`block text-[1.12rem] font-extrabold tracking-tight ${light ? 'text-white' : 'text-[#111c38]'}`}>ABC English</b>
      <small className={`block text-[10px] font-bold uppercase tracking-[0.16em] ${light ? 'text-stone-300' : 'text-[#e54d2e]'}`}>Hà Nội</small>
    </span>
  </a>
);

const SectionTitle = ({ eyebrow, title, accent, desc, light }) => (
  <Reveal className="mb-10 max-w-2xl">
    {eyebrow && <p className={`abc-eyebrow ${light ? '!text-amber-400' : ''}`}>{eyebrow}</p>}
    <h2 className={`abc-heading ${light ? '!text-white' : ''}`}>
      {title}
      {accent && <> <span className={`abc-serif ${light ? 'text-amber-300' : 'text-[#e54d2e]'}`}>{accent}</span></>}
    </h2>
    {desc && <p className={`mt-3.5 text-[15.5px] leading-relaxed ${light ? 'text-stone-300' : 'text-stone-600'}`}>{desc}</p>}
  </Reveal>
);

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

const TEACHER_DETAILS = {
  'images/gv-1.jpg': {
    topic: 'Idioms & Speaking Skills · Daily Conversation',
    exp: '6+ năm giảng dạy',
    tags: ['Phản xạ hội thoại', 'Chuẩn hóa phát âm IPA', 'Lớp A1 – A2 thực chiến'],
    extraBio: 'Trực tiếp hướng dẫn học viên mất gốc vượt qua tâm lý ngại nói, ứng dụng thành ngữ (Idioms) và mẫu câu giao tiếp đời sống tự nhiên ngay trên lớp.',
  },
  'images/gv-2.jpg': {
    topic: 'IELTS Speaking & Writing · Expressing Opinions',
    exp: '7+ năm luyện thi IELTS',
    tags: ['IELTS Speaking 8.5', 'Chấm Writing chi tiết 1:1', 'Tư duy phản biện'],
    extraBio: 'Xây dựng khung lập luận chặt chẽ cho IELTS Speaking Part 2–3 và Writing Task 2; chấm chữa tỉ mỉ từng bài viết để học viên tăng 1.0–1.5 band điểm.',
  },
  'images/gv-3.jpg': {
    topic: 'Academic Grammar · Conditional Sentences',
    exp: '6+ năm sư phạm',
    tags: ['Ngữ pháp hệ thống B1–B2', 'Đọc hiểu học thuật', 'Nền tảng vững chắc'],
    extraBio: 'Biến các chủ điểm ngữ pháp phức tạp thành sơ đồ logic ngắn gọn, giúp học viên viết câu chuẩn xác và nắm chắc nền tảng trước khi bước vào kỳ thi quốc tế.',
  },
  'images/gv-4.jpg': {
    topic: 'Cambridge Practice · Essential Phrasal Verbs',
    exp: '5+ năm giảng dạy',
    tags: ['Cụm động từ ứng dụng', 'Cambridge & Thiếu niên', 'Tương tác năng động'],
    extraBio: 'Kết hợp giáo trình chuẩn Cambridge với các hoạt động thực hành sinh động, giúp học sinh – sinh viên ghi nhớ từ vựng sâu và phản xạ linh hoạt.',
  },
  'images/gv-5.jpg': {
    topic: 'Vocabulary & Speaking · Useful Idioms & Phrases',
    exp: '6+ năm giảng dạy',
    tags: ['Từ vựng ứng dụng', 'Thành ngữ giao tiếp', 'Bắt chuyện tự nhiên'],
    extraBio: 'Hướng dẫn học viên tích lũy hệ thống cụm từ và thành ngữ thực tế (Break the ice, Keep up the good work...), chuyển hóa từ vựng thành phản xạ nói trôi chảy.',
  },
};

const COURSE_PROFILES = {
  KID: {
    audience: 'Trẻ em 6–11 tuổi',
    badge: '',
    outcome: 'Tự tin phát âm chuẩn & chinh phục 13–15 khiên Cambridge',
    accentBar: 'from-amber-400 to-orange-500',
    accentSoft: 'bg-amber-50 text-amber-900 border-amber-200/80',
    teacherPhoto: 'images/gv-4.jpg',
    bullets: [
      'Học phản xạ nghe – nói tự nhiên qua dự án nhóm & kể chuyện',
      'Rèn khẩu hình phát âm chuẩn ngay từ giai đoạn vàng 6–11 tuổi',
      'Sổ theo dõi điểm danh, điểm BTVN & nhận xét chi tiết gửi phụ huynh',
    ],
  },
  A1: {
    audience: 'Người mất gốc · Bắt đầu lại',
    badge: 'Phổ biến cho người mới',
    outcome: 'Làm chủ 44 âm IPA & tự tin giao tiếp 12 chủ đề đời sống',
    accentBar: 'from-emerald-500 to-teal-600',
    accentSoft: 'bg-emerald-50 text-[#0f766e] border-emerald-200/80',
    teacherPhoto: 'images/gv-1.jpg',
    bullets: [
      'Xóa rào cản sợ sai, chuẩn hóa toàn bộ bảng phiên âm IPA & trọng âm',
      'Thực hành hội thoại 12 tình huống thực tế hằng ngày',
      '70% thời lượng trên lớp dành cho bật nói phản xạ trực tiếp cùng thầy',
    ],
  },
  A2: {
    audience: 'Sinh viên & Người đi làm',
    badge: '',
    outcome: 'Phản xạ nghe – nói trôi chảy, bỏ hẳn thói quen dịch ngầm',
    accentBar: 'from-sky-500 to-blue-600',
    accentSoft: 'bg-sky-50 text-sky-900 border-sky-200/80',
    teacherPhoto: 'images/gv-5.jpg',
    bullets: [
      'Mở rộng vốn từ vựng, cụm động từ & thành ngữ công sở – du lịch',
      'Luyện phản xạ hỏi – đáp tức thì, xử lý hội thoại tự nhiên',
      'Giảng viên chỉnh sửa trực tiếp ngữ điệu và cấu trúc câu trên lớp',
    ],
  },
  B1: {
    audience: 'Trung cấp · Chuẩn đầu ra ĐH',
    badge: '',
    outcome: 'Thành thạo 4 kỹ năng CEFR B1, thuyết trình & viết email công việc',
    accentBar: 'from-indigo-500 to-blue-700',
    accentSoft: 'bg-indigo-50 text-indigo-900 border-indigo-200/80',
    teacherPhoto: 'images/gv-3.jpg',
    bullets: [
      'Phát triển đồng đều Nghe – Nói – Đọc – Viết theo khung tham chiếu B1',
      'Thực hành viết email chuyên nghiệp, luận ngắn & thuyết trình nhóm',
      'Xây nền tảng ngữ pháp học thuật vững chắc trước khi bước lên B2 / IELTS',
    ],
  },
  B2: {
    audience: 'Trung cao cấp · Học thuật',
    badge: '',
    outcome: 'Tranh biện tiếng Anh chuyên sâu & viết luận học thuật mạch lạc',
    accentBar: 'from-violet-500 to-indigo-700',
    accentSoft: 'bg-violet-50 text-violet-900 border-violet-200/80',
    teacherPhoto: 'images/gv-3.jpg',
    bullets: [
      'Đọc hiểu tài liệu chuyên ngành, báo chí quốc tế & phân tích lập luận',
      'Kỹ năng thảo luận phản biện, bảo vệ quan điểm bằng tiếng Anh',
      'Nâng cấp cấu trúc câu phức & từ vựng C1 cho môi trường quốc tế',
    ],
  },
  IELTS: {
    audience: 'Luyện thi chứng chỉ quốc tế',
    badge: 'Khóa mũi nhọn · Cam kết đầu ra',
    flagship: true,
    outcome: 'Bứt phá +1.5 đến 2.0 band điểm IELTS thực chiến sau lộ trình',
    accentBar: 'from-[#e54d2e] to-amber-400',
    accentSoft: 'bg-amber-400/15 text-amber-300 border-amber-300/30',
    teacherPhoto: 'images/gv-2.jpg',
    bullets: [
      'Chiến thuật xử lý từng dạng bài Reading & Listening tối ưu thời gian',
      'Chấm chữa 1-1 chi tiết từng bài Writing Task 1–2 & luyện Speaking 3 Parts',
      'Thi thử định kỳ trên bộ đề sát thực tế, theo dõi sát sao mức tăng band',
    ],
  },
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
  const [activeSlide, setActiveSlide] = useState(1);
  const [pauseSlide, setPauseSlide] = useState(false);
  const [zoomTeacher, setZoomTeacher] = useState(null);

  const scrolled = useScrolled(12);
  useSpotlight();
  const contact = useContact(data);
  useJsonLd(data, contact);

  const open = data.classes;
  const featuredTeachers = data.teachers.some((t) => t.photo)
    ? data.teachers.filter((t) => t.photo)
    : data.teachers;

  useEffect(() => {
    if (featuredTeachers.length <= 1 || pauseSlide) return undefined;
    const timer = setInterval(() => {
      setActiveSlide((i) => (i + 1) % featuredTeachers.length);
    }, 4800);
    return () => clearInterval(timer);
  }, [featuredTeachers.length, pauseSlide]);

  useEffect(() => {
    if (!zoomTeacher) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setZoomTeacher(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomTeacher]);

  const st = data.stats || {};
  const today = U.today();
  const consult = (o = {}) => { setSelection((s) => ({ key: s.key + 1, ...o })); scrollTo('tu-van'); };
  const openReg = (o = {}) => { if (onRegister) onRegister(o); else consult(o); };
  const jump = (id) => (e) => { e.preventDefault(); setMenu(false); scrollTo(id); };

  const hasProof = SITE.testimonials.length > 0;
  // Menu tinh gọn 5 mục 1 dòng duy nhất, không bao giờ bị ép rớt chữ xuống dòng
  const nav = [
    ['giang-vien', 'Giáo viên'],
    ['khoa-hoc', 'Khóa học'],
    ['lop-mo', 'Lịch khai giảng'],
    ...(SITE.results.length || hasProof ? [['ket-qua', 'Kết quả']] : []),
    ['chi-nhanh', 'Cơ sở'],
  ];

  const teacherCount = featuredTeachers.length || st.teachers || 4;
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
  // Ưu tiên lớp mở có ngày khai giảng sắp tới (không hiện ngày khai giảng cũ trong quá khứ ở Hero)
  const spotlightClass =
    open.find((c) => c.seats > 0 && c.startDate && c.startDate >= today) ||
    open.find((c) => c.seats > 0) ||
    open[0];
  const spotlightCourse = spotlightClass ? find(data.courses, spotlightClass.courseId) : null;
  const spotlightBranch = spotlightClass ? find(data.branches, spotlightClass.branchId) : null;
  const slideIdx = activeSlide % Math.max(1, featuredTeachers.length);
  const heroTeacher = featuredTeachers[slideIdx] || featuredTeachers[0];
  const heroMeta = (heroTeacher && TEACHER_DETAILS[heroTeacher.photo]) || {};
  const branchOnMap = find(data.branches, mapBranch).id ? find(data.branches, mapBranch) : data.branches[0];

  return (
    <div className="abc-public overflow-x-clip pb-16 md:pb-0">
      <ScrollProgress />
      <div className="hidden md:block"><BackToTop /></div>

      {/* HEADER — GỌN GÀNG 1 DÒNG, KHÔNG RỚT CHỮ */}
      <header className={`abc-header ${scrolled ? 'scrolled' : ''}`}>
        <div className="abc-wrap">
          <div className="flex items-center justify-between gap-4">
            <Logo />

            <nav aria-label="Điều hướng chính" className="abc-navpill hidden lg:flex">
              {nav.map(([id, label]) => (
                <a key={id} href={`#${id}`} onClick={jump(id)}>
                  {label}
                </a>
              ))}
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              {internal && (
                <a
                  className="hidden whitespace-nowrap rounded-full px-3 py-2 text-xs font-bold text-stone-600 no-underline transition hover:bg-stone-200/60 hover:text-[#111c38] md:inline-flex md:items-center md:gap-1.5"
                  href={user ? '#/app/dashboard' : '#/login'}
                >
                  <Ic name={user ? 'arrow-right' : 'lock'} />
                  <span>{user ? 'Quản trị' : 'Nhân viên'}</span>
                </a>
              )}
              {internal && (
                <a
                  href="#/student"
                  className={`abc-secondary !px-3.5 !py-2 text-xs no-underline ${
                    studentUser ? '!border-emerald-300 !bg-emerald-50 !text-emerald-900' : ''
                  }`}
                >
                  <Ic name="user-graduate" weight="fill" className="text-[#e54d2e]" />
                  <span>{studentUser ? `${studentUser.code} · Lớp của tôi` : 'Cổng học viên'}</span>
                </a>
              )}
              <button className="abc-primary coral hidden !px-4.5 !py-2 text-xs sm:inline-flex" onClick={() => openReg()}>
                Đăng ký học thử
              </button>
              <button className="abc-secondary !px-3 !py-2 lg:hidden" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
                <Ic name={menu ? 'xmark' : 'bars'} />
              </button>
            </div>
          </div>

          {menu && (
            <nav className="mt-3 grid gap-1 rounded-2xl border border-stone-200 bg-white p-3 shadow-xl lg:hidden" aria-label="Điều hướng di động">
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

      {/* HERO SECTION — CÂN ĐỐI, KHÔNG ĐÈ THẺ, ẢNH LỚP HỌC THẬT SẮC NÉT */}
      <section className="abc-hero relative isolate overflow-hidden" id="ve-chung-toi">
        <span className="abc-dots" />
        <div className="abc-wrap relative z-10 grid items-center gap-10 pb-14 pt-8 md:pb-18 md:pt-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          <div>
            <Reveal>
              <div className="inline-flex items-center gap-2.5 rounded-full border border-stone-300/80 bg-white/95 px-4 py-1.5 text-xs font-bold text-stone-700 shadow-2xs">
                <span className="abc-live-dot size-2 rounded-full bg-emerald-600" />
                <span>Đang mở ghi danh khóa mới tại {data.branches.length} cơ sở {SITE.city}</span>
              </div>

              <h1 className="abc-hero-title mt-6">
                Học tiếng Anh để{' '}
                <span className="relative inline-block">
                  <span className="abc-serif text-[#e54d2e]">nói được,</span>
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
                <a href="#giang-vien" onClick={jump('giang-vien')} className="abc-secondary !px-6 !py-4 !text-[15px] no-underline">
                  Gặp gỡ {teacherCount} giảng viên
                </a>
              </div>
            </Reveal>

            {/* Thẻ lớp sắp khai giảng đặt gọn bên cột trái, rõ ràng, không đè lên ảnh */}
            {spotlightClass && spotlightCourse && (
              <Reveal delay={130} className="mt-8 max-w-xl">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200/90 bg-white px-5 py-4 shadow-sm">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                      <span className="text-[#0f766e]">● LỚP ĐANG MỞ GHI DANH</span>
                      <span className="text-stone-300">|</span>
                      <span className="text-stone-600">Còn {spotlightClass.seats} chỗ trống</span>
                    </div>
                    <p className="mt-1 text-[15px] font-extrabold text-[#111c38]">
                      {spotlightCourse.name} <span className="font-semibold text-stone-500">({spotlightClass.code})</span>
                    </p>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {spotlightBranch?.name} · {spotlightClass.schedule}
                      {spotlightClass.startDate >= today ? ` · Khai giảng ${dmy(spotlightClass.startDate)}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3.5">
                    <div className="text-right">
                      <span className="block text-[11px] font-bold text-stone-400">Học phí</span>
                      <b className="text-base font-extrabold text-[#e54d2e]">{vnd(spotlightCourse.fee)}</b>
                    </div>
                    <button
                      type="button"
                      onClick={() => openReg({ classId: spotlightClass.id, courseId: spotlightCourse.id })}
                      className="abc-primary !px-4 !py-2.5 text-xs"
                    >
                      Giữ chỗ →
                    </button>
                  </div>
                </div>
              </Reveal>
            )}
          </div>

          {/* Cột phải Hero: Khung Gallery trình chiếu 4 thầy giáo cân đối, tách bạch phần ảnh và phần thông tin */}
          <Reveal delay={110} className="mx-auto w-full max-w-[475px]">
            <div
              onMouseEnter={() => setPauseSlide(true)}
              onMouseLeave={() => setPauseSlide(false)}
            >
              <Tilt max={3.5}>
                <div className="overflow-hidden rounded-[1.85rem] border border-stone-200/90 bg-white p-3 shadow-[0_24px_54px_-20px_rgba(17,28,56,0.22)]">
                  {/* Khung ảnh tỷ lệ đẹp, không bị thẻ nào đè lên */}
                  <div className="relative aspect-[4/4.3] w-full overflow-hidden rounded-[1.35rem] bg-stone-200">
                    {featuredTeachers.map((t, idx) => (
                      <img
                        key={t.id}
                        src={t.photo || SITE.heroImage}
                        alt={`Thầy ${t.name} trên lớp học ABC English`}
                        fetchpriority={idx === slideIdx ? 'high' : 'auto'}
                        className={`absolute inset-0 size-full object-cover object-top transition-all duration-700 ease-out ${
                          idx === slideIdx ? 'scale-100 opacity-100' : 'pointer-events-none scale-105 opacity-0'
                        }`}
                      />
                    ))}

                    <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#111c38]/80 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                        <span className="size-1.5 rounded-full bg-amber-400" /> Lớp học thực tế tại ABC
                      </span>
                      {heroTeacher?.ielts && (
                        <span className="rounded-full bg-white/92 px-3 py-1 text-[11px] font-extrabold text-[#111c38] shadow-xs">
                          IELTS {heroTeacher.ielts}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Thanh thông tin giảng viên nằm gọn bên dưới ảnh trong cùng khung trắng */}
                  {heroTeacher && (
                    <div className="px-2 pb-1.5 pt-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-extrabold uppercase tracking-wider text-[#e54d2e]">
                            {heroMeta.topic || heroTeacher.specialty}
                          </p>
                          <h3 className="mt-0.5 text-lg font-extrabold tracking-tight text-[#111c38]">
                            Thầy {heroTeacher.name}
                          </h3>
                          <p className="truncate text-xs font-medium text-stone-500">
                            {heroTeacher.degree || heroTeacher.specialty}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            aria-label="Giảng viên trước"
                            onClick={() => setActiveSlide((slideIdx - 1 + featuredTeachers.length) % featuredTeachers.length)}
                            className="grid size-9 cursor-pointer place-items-center rounded-full border border-stone-200 bg-[#faf8f4] text-stone-700 transition hover:border-[#111c38] hover:bg-[#111c38] hover:text-white"
                          >
                            <Ic name="arrow-left" />
                          </button>
                          <button
                            type="button"
                            aria-label="Giảng viên tiếp theo"
                            onClick={() => setActiveSlide((slideIdx + 1) % featuredTeachers.length)}
                            className="grid size-9 cursor-pointer place-items-center rounded-full border border-stone-200 bg-[#faf8f4] text-stone-700 transition hover:border-[#111c38] hover:bg-[#111c38] hover:text-white"
                          >
                            <Ic name="arrow-right" />
                          </button>
                        </div>
                      </div>

                      {/* Dải ảnh thu nhỏ để bấm chuyển nhanh từng thầy */}
                      <div className="mt-3 flex items-center gap-2 border-t border-stone-100 pt-3">
                        {featuredTeachers.map((t, idx) => (
                          <button
                            key={t.id}
                            type="button"
                            title={`Thầy ${t.name} · ${t.specialty}`}
                            onClick={() => setActiveSlide(idx)}
                            className={`group/thumb relative flex-1 cursor-pointer overflow-hidden rounded-xl border-2 p-0.5 transition-all ${
                              idx === slideIdx
                                ? 'border-[#e54d2e] bg-[#fff5f2] shadow-xs'
                                : 'border-transparent opacity-65 hover:opacity-100'
                            }`}
                          >
                            <img src={t.photo} alt={t.name} className="aspect-square w-full rounded-lg object-cover object-top" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </Tilt>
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
            <Reveal key={s.label} delay={i * 70} className="border-l-2 border-[#e54d2e]/35 pl-4">
              <b className="block text-3xl font-extrabold tracking-tight text-[#111c38] md:text-4xl">
                {s.text ?? <><CountUp to={s.n} />{s.suffix}</>}
              </b>
              <span className="mt-1 block text-xs font-semibold text-stone-500 sm:text-sm">{s.label}</span>
            </Reveal>
          ))}
        </div>
      </section>

      {/* KHU VỰC GIỚI THIỆU ĐỘI NGŨ GIÁO VIÊN CỠ LỚN (LƯỚI 2 CỘT RỘNG RÃI, CÂN ĐỐI TÂM) */}
      <section id="giang-vien" className="abc-section">
        <div className="abc-wrap">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <SectionTitle
              eyebrow="Đội ngũ giảng viên cơ hữu"
              title="Những người thầy trực tiếp"
              accent="đứng lớp & đồng hành."
              desc="Tại ABC English, mỗi lớp học đều do đội ngũ giảng viên cơ hữu giàu kinh nghiệm sư phạm trực tiếp giảng dạy từ buổi đầu tiên đến kỳ thi cuối khóa. Bấm vào ảnh để xem rõ hình ảnh lớp học thực tế."
            />
            <button type="button" onClick={() => consult({ need: 'test' })} className="abc-secondary mb-10 !px-5 !py-3 text-xs">
              Đặt lịch kiểm tra trình độ cùng thầy <Ic name="arrow-right" />
            </button>
          </div>

          <div className="grid gap-7 lg:grid-cols-2">
            {featuredTeachers.map((t, i) => {
              const meta = TEACHER_DETAILS[t.photo] || {};
              const isCenteredLast = featuredTeachers.length % 2 === 1 && i === featuredTeachers.length - 1;
              return (
                <Reveal
                  key={t.id}
                  delay={(i % 2) * 90}
                  className={`h-full ${isCenteredLast ? 'lg:col-span-2 lg:mx-auto lg:w-[calc(50%-0.875rem)]' : ''}`}
                >
                  <article className="group abc-card abc-hover abc-spot grid h-full overflow-hidden sm:grid-cols-[255px_1fr] xl:grid-cols-[280px_1fr]">
                    {/* Cột ảnh chân dung lớn (rộng 280px, cao ~380px trên máy tính) */}
                    <div
                      onClick={() => t.photo && setZoomTeacher({ ...t, meta })}
                      className={`relative aspect-[4/4.6] w-full overflow-hidden bg-stone-200 sm:aspect-auto sm:min-h-[370px] ${t.photo ? 'cursor-zoom-in' : ''}`}
                    >
                      {t.photo ? (
                        <img
                          src={t.photo}
                          alt={`Giảng viên ${t.name}`}
                          loading="lazy"
                          className="size-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                      ) : (
                        <div className="grid size-full place-items-center bg-[#111c38] text-5xl font-extrabold text-white">
                          {t.name.split(' ').at(-1)?.[0]}
                        </div>
                      )}

                      <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-1.5">
                        {t.ielts && (
                          <span className="rounded-full bg-[#111c38]/90 px-3.5 py-1 text-xs font-extrabold text-amber-300 shadow-sm backdrop-blur-xs">
                            IELTS {t.ielts}
                          </span>
                        )}
                      </div>

                      {t.photo && (
                        <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-[#111c38] opacity-0 shadow-sm transition-opacity duration-200 group-hover:opacity-100">
                          Phóng to ảnh
                        </span>
                      )}
                    </div>

                    {/* Cột hồ sơ chi tiết rộng rãi */}
                    <div className="flex flex-col justify-between p-6 sm:p-7">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-extrabold uppercase tracking-wider text-[#e54d2e]">
                            {t.specialty || 'Giảng viên Anh ngữ'}
                          </span>
                          {meta.exp && (
                            <span className="rounded-full bg-[#faf8f4] px-2.5 py-0.5 text-[11px] font-bold text-stone-600 border border-stone-200/80">
                              {meta.exp}
                            </span>
                          )}
                        </div>

                        <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-[#111c38]">
                          Thầy {t.name}
                        </h3>

                        {t.degree && (
                          <p className="mt-1 text-[13px] font-bold text-stone-500">
                            {t.degree}
                          </p>
                        )}

                        <p className="mt-3.5 text-[14px] leading-relaxed text-stone-600">
                          {meta.extraBio || t.bio}
                        </p>

                        {meta.tags?.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {meta.tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-lg border border-stone-200/90 bg-[#faf8f4] px-2.5 py-1 text-xs font-semibold text-[#111c38]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-6 border-t border-stone-100 pt-4">
                        {meta.topic && (
                          <p className="mb-3 text-xs text-stone-500">
                            Bài giảng trên lớp: <b className="text-[#111c38]">{meta.topic}</b>
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => openReg()}
                          className="abc-primary !px-5 !py-2.5 text-xs"
                        >
                          <span>Đăng ký học thử cùng thầy</span>
                          <Ic name="arrow-right" />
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

      {/* HỘP THOẠI PHÓNG TO ẢNH LỚP HỌC CỦA GIÁO VIÊN */}
      {zoomTeacher && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomTeacher(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl md:grid md:grid-cols-[1.1fr_0.9fr]"
          >
            <button
              type="button"
              aria-label="Đóng ảnh"
              onClick={() => setZoomTeacher(null)}
              className="absolute right-3.5 top-3.5 z-10 grid size-9 cursor-pointer place-items-center rounded-full bg-white/90 text-[#111c38] shadow-md hover:bg-white"
            >
              <Ic name="xmark" />
            </button>
            <div className="max-h-[70vh] bg-stone-100 md:max-h-[88vh]">
              <img src={zoomTeacher.photo} alt={zoomTeacher.name} className="size-full object-cover object-top" />
            </div>
            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#e54d2e]">
                  {zoomTeacher.specialty}
                </span>
                <h3 className="mt-1.5 text-2xl font-extrabold text-[#111c38]">Thầy {zoomTeacher.name}</h3>
                <p className="mt-1 text-sm font-semibold text-stone-500">
                  {[zoomTeacher.degree, zoomTeacher.ielts && `IELTS ${zoomTeacher.ielts}`].filter(Boolean).join(' · ')}
                </p>
                <p className="mt-4 text-sm leading-relaxed text-stone-600">
                  {zoomTeacher.meta?.extraBio || zoomTeacher.bio}
                </p>
                {zoomTeacher.meta?.topic && (
                  <div className="mt-4 rounded-xl bg-[#faf8f4] p-3.5 text-xs text-stone-600 border border-stone-200/80">
                    Chuyên đề lớp học trong ảnh:<br />
                    <b className="mt-0.5 block text-sm text-[#111c38]">{zoomTeacher.meta.topic}</b>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => { setZoomTeacher(null); openReg(); }}
                className="abc-primary coral mt-6 w-full !py-3 text-xs"
              >
                Đăng ký học thử cùng thầy {zoomTeacher.name.split(' ').slice(-1)[0]} <Ic name="arrow-right" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHƯƠNG TRÌNH ĐÀO TẠO — LỘ TRÌNH TRỰC QUAN & THẺ KHÓA HỌC PHÂN TẦNG SINH ĐỘNG */}
      <section id="khoa-hoc" className="abc-section abc-soft">
        <div className="abc-wrap">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
            <SectionTitle
              eyebrow="Chương trình đào tạo"
              title="Lộ trình học tập rõ ràng,"
              accent="học phí niêm yết công khai."
              desc="Mỗi khóa học gồm 24 buổi tiêu chuẩn, cá nhân hóa theo trình độ đầu vào và gắn liền với mục tiêu đầu ra cụ thể."
            />
            <div className="mb-10 flex flex-wrap gap-2">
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

          {/* Sơ đồ lộ trình nối cấp trực quan */}
          <Reveal className="mb-8 hidden lg:block">
            <div className="grid grid-cols-6 gap-2 rounded-2xl border border-stone-200/90 bg-white p-2.5 shadow-2xs">
              {data.courses.slice(0, 6).map((c, idx) => {
                const active = courseTab === 'all' || courseCategory(c) === courseTab;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openReg({ courseId: c.id, course: c.name, need: 'trial' })}
                    className={`group flex cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition ${
                      idx === 5
                        ? 'bg-[#111c38] text-white'
                        : active
                          ? 'bg-[#faf8f4] text-[#111c38] hover:bg-stone-200/70'
                          : 'opacity-45 hover:opacity-80'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className={`block text-[10px] font-extrabold uppercase tracking-wider ${idx === 5 ? 'text-amber-300' : 'text-[#e54d2e]'}`}>
                        Bước 0{idx + 1} · {c.code}
                      </span>
                      <b className="mt-0.5 block truncate text-xs font-extrabold">{c.name.split('–')[0].trim()}</b>
                    </div>
                    {idx < 5 && <Ic name="chevron-right" className="shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5" />}
                  </button>
                );
              })}
            </div>
          </Reveal>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((c, i) => {
              const codeKey = String(c.code || '').toUpperCase();
              const profile = COURSE_PROFILES[codeKey] || COURSE_PROFILES.A1;
              const dark = !!profile.flagship;
              const openOfCourse = open.filter((cl) => cl.courseId === c.id && cl.seats > 0);
              const perSession = Math.round((c.fee || 0) / (c.sessions || 24));
              const leadTeacher = featuredTeachers.find((t) => t.photo === profile.teacherPhoto) || featuredTeachers[i % Math.max(1, featuredTeachers.length)];

              return (
                <Reveal key={c.id} delay={(i % 3) * 75} className="h-full">
                  <article
                    className={`abc-hover relative flex h-full flex-col overflow-hidden rounded-[1.55rem] transition ${
                      dark
                        ? 'border border-[#26396b] bg-gradient-to-br from-[#111c38] via-[#17264c] to-[#0f1830] text-white shadow-2xl'
                        : 'abc-card abc-spot bg-white text-[#111c38]'
                    }`}
                  >
                    {/* Dải màu định danh từng cấp độ */}
                    <div className={`h-1.5 w-full bg-gradient-to-r ${profile.accentBar}`} />

                    <div className="flex flex-1 flex-col p-6 sm:p-7">
                      {/* Hàng huy hiệu trên cùng */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider ${
                            dark ? 'bg-white/12 text-amber-300' : 'bg-stone-100 text-[#111c38]'
                          }`}
                        >
                          {c.code} · {c.sessions} buổi
                        </span>

                        {profile.badge ? (
                          <span
                            className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
                              dark ? 'bg-[#e54d2e] text-white shadow-sm' : 'bg-[#fff1ed] text-[#e54d2e] border border-[#f8cdc1]'
                            }`}
                          >
                            ★ {profile.badge}
                          </span>
                        ) : openOfCourse.length > 0 ? (
                          <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-extrabold text-[#0f766e]">
                            ● Đang mở {openOfCourse.length} lớp
                          </span>
                        ) : (
                          <span className="rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold text-stone-500">
                            Nhận giữ chỗ đợt mới
                          </span>
                        )}
                      </div>

                      <p className={`mt-4 text-xs font-bold ${dark ? 'text-stone-300' : 'text-stone-500'}`}>
                        Đối tượng: <b className={dark ? 'text-white' : 'text-[#111c38]'}>{profile.audience}</b>
                      </p>
                      <h3 className={`mt-1 text-2xl font-extrabold tracking-tight ${dark ? 'text-white' : 'text-[#111c38]'}`}>
                        {c.name}
                      </h3>
                      <p className={`mt-2 text-sm leading-relaxed ${dark ? 'text-stone-300' : 'text-stone-600'}`}>
                        {c.desc}
                      </p>

                      {/* Hộp Mục tiêu đầu ra nổi bật */}
                      <div className={`mt-4 rounded-xl border px-3.5 py-2.5 text-xs leading-snug ${profile.accentSoft}`}>
                        <span className="font-extrabold uppercase tracking-wider">Đầu ra: </span>
                        <span className="font-semibold">{profile.outcome}</span>
                      </div>

                      {/* Danh sách quyền lợi riêng của từng khóa */}
                      <ul className={`mt-4 flex-1 space-y-2.5 border-t pt-4 text-xs font-medium ${dark ? 'border-white/12 text-stone-200' : 'border-stone-100 text-stone-600'}`}>
                        {profile.bullets.map((b) => (
                          <li key={b} className="flex items-start gap-2">
                            <Ic name="circle-check" weight="fill" className={`mt-0.5 shrink-0 ${dark ? 'text-amber-300' : 'text-[#0f766e]'}`} />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>

                      {/* Giảng viên phụ trách chuyên môn */}
                      {leadTeacher && (
                        <div className={`mt-5 flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs ${dark ? 'bg-white/8' : 'bg-[#faf8f4]'}`}>
                          {leadTeacher.photo && (
                            <img src={leadTeacher.photo} alt={leadTeacher.name} className="size-8 shrink-0 rounded-full object-cover object-top" />
                          )}
                          <div className="min-w-0">
                            <span className={`block truncate font-bold ${dark ? 'text-white' : 'text-[#111c38]'}`}>
                              Phụ trách: Thầy {leadTeacher.name}
                            </span>
                            <span className={`block truncate text-[11px] ${dark ? 'text-stone-300' : 'text-stone-500'}`}>
                              {leadTeacher.degree || leadTeacher.specialty}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Chân thẻ: Học phí & Nút hành động */}
                      <div className={`mt-5 border-t pt-4 ${dark ? 'border-white/12' : 'border-stone-100'}`}>
                        <div className="flex items-baseline justify-between gap-2">
                          <div>
                            <span className={`block text-[10px] font-bold uppercase tracking-wider ${dark ? 'text-stone-400' : 'text-stone-400'}`}>
                              Học phí trọn khóa
                            </span>
                            <b className={`abc-num text-2xl font-extrabold ${dark ? 'text-amber-300' : 'text-[#111c38]'}`}>
                              {vnd(c.fee)}
                            </b>
                          </div>
                          <span className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${dark ? 'bg-white/10 text-stone-200' : 'bg-stone-100 text-stone-600'}`}>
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
                            className={`abc-secondary !px-3 !py-2.5 !text-xs ${dark ? '!border-white/25 !bg-white/10 !text-white hover:!bg-white hover:!text-[#111c38]' : ''}`}
                          >
                            Nhận tư vấn
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* LỊCH KHAI GIẢNG & VÉ GIỮ CHỖ TRỰC TUYẾN */}
      <section id="lop-mo" className="abc-section">
        <div className="abc-wrap">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-6">
            <SectionTitle
              eyebrow="Lịch khai giảng"
              title="Chọn lớp đang mở &"
              accent="giữ chỗ trực tuyến."
              desc={`Giữ chỗ miễn phí ${CFG.holdDays} ngày ngay trên hệ thống. Sau khi đăng ký, học viên nhận mã HV và xem được ngay phòng học, lịch 24 buổi cùng chi tiết học phí.`}
            />
            {data.branches.length > 1 && (
              <div className="mb-10 flex flex-wrap gap-1.5">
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
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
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
                    <article className="abc-card abc-hover abc-spot flex h-full flex-col justify-between overflow-hidden p-0">
                      {/* Đầu vé lớp học */}
                      <div className="border-b border-stone-100 bg-[#fcfbf9] px-6 py-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-lg bg-[#111c38] px-2.5 py-1 text-xs font-extrabold tracking-tight text-white">
                            {c.code}
                          </span>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                              c.seats === 0
                                ? 'bg-rose-50 text-rose-700'
                                : c.seats <= 5
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-50 text-[#0f766e]'
                            }`}
                          >
                            {c.seats === 0 ? 'Hết chỗ' : `● Còn ${c.seats}/${cap} chỗ`}
                          </span>
                        </div>
                        <h3 className="mt-3 text-xl font-extrabold text-[#111c38]">{course.name}</h3>
                      </div>

                      {/* Thân vé: Lịch học, Cơ sở & Ảnh thầy đứng lớp */}
                      <div className="flex-1 px-6 py-5">
                        <div className="space-y-2.5 text-xs text-stone-600">
                          <p className="flex items-center gap-2.5">
                            <Ic name="location-dot" weight="fill" className="text-[#e54d2e]" />
                            <b className="text-stone-800">{branch.name}</b>
                          </p>
                          <p className="flex items-center gap-2.5">
                            <Ic name="calendar-days" weight="fill" className="text-[#111c38]" />
                            <b className="text-stone-800">{c.schedule}</b>
                          </p>
                          <p className="flex items-center gap-2.5">
                            <Ic name="clock" weight="fill" className="text-[#111c38]" />
                            <span>
                              {c.startDate && c.startDate >= today ? (
                                <>Khai giảng: <b className="text-stone-800">{dmy(c.startDate)}</b></>
                              ) : (
                                <b className="text-stone-800">Đang nhận ghi danh bổ sung</b>
                              )}{' '}
                              · {course.sessions} buổi
                            </span>
                          </p>
                        </div>

                        {teacher.name && (
                          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-stone-200/70 bg-[#faf8f4] p-2.5">
                            {teacher.photo ? (
                              <img src={teacher.photo} alt={teacher.name} className="size-9 shrink-0 rounded-full object-cover object-top" />
                            ) : (
                              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#111c38] text-xs font-bold text-white">
                                {teacher.name.split(' ').at(-1)?.[0]}
                              </span>
                            )}
                            <div className="min-w-0 text-xs">
                              <span className="block text-[10px] font-bold uppercase text-stone-400">Giảng viên đứng lớp</span>
                              <b className="block truncate text-[#111c38]">Thầy {teacher.name}</b>
                            </div>
                          </div>
                        )}

                        <div className="mt-4">
                          <div className="mb-1 flex justify-between text-[11px] font-bold text-stone-500">
                            <span>Đã đăng ký {filled}/{cap} học viên</span>
                            <span className="text-[#0f766e]">Giữ chỗ 0đ ({CFG.holdDays} ngày)</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-stone-100">
                            <div className="h-full rounded-full bg-gradient-to-r from-[#111c38] to-[#e54d2e] transition-all duration-500" style={{ width: `${Math.max(14, fillPct)}%` }} />
                          </div>
                        </div>
                      </div>

                      {/* Chân vé (đường cắt vé nét đứt) */}
                      <div className="border-t-2 border-dashed border-stone-200 bg-[#fcfbf9] px-6 py-4">
                        <div className="flex items-baseline justify-between">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Học phí trọn khóa</span>
                            <b className="abc-num block text-xl font-extrabold text-[#111c38]">{vnd(course.fee)}</b>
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
                          className="group abc-primary coral mt-3.5 w-full !py-3 text-xs disabled:opacity-50"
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
              Thực chất trong từng giờ học, <span className="abc-serif text-amber-300">rõ ràng</span> trong từng khoản phí.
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

      {/* BẢNG VÀNG THÀNH TÍCH HỌC VIÊN & ĐÁNH GIÁ THỰC TẾ — THIẾT KẾ NỔI BẬT, TRỰC QUAN */}
      {(SITE.results.length > 0 || hasProof) && (
        <section id="ket-qua" className="abc-section relative overflow-hidden">
          <div className="abc-wrap">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
              <SectionTitle
                eyebrow="Bảng vàng thành tích"
                title="Bước nhảy điểm số"
                accent="đo lường được."
                desc="Mỗi hồ sơ học viên đều lưu điểm kiểm tra 4 kỹ năng đầu vào và kỳ thi cuối khóa để phụ huynh, học viên nhìn thấy rõ sự thay đổi."
              />
              <button type="button" onClick={() => openReg()} className="abc-primary coral mb-10 !px-6 !py-3 text-xs">
                Đăng ký kiểm tra trình độ đầu vào 0đ <Ic name="arrow-right" />
              </button>
            </div>

            {/* Khung Cam kết đầu ra nổi bật tạo điểm nhấn tương phản mạnh */}
            {SITE.outcomeGuarantee && (
              <Reveal className="mb-10">
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#111c38] via-[#182850] to-[#111c38] p-6 text-white shadow-xl sm:p-8">
                  <div className="grid items-center gap-6 lg:grid-cols-[1.35fr_1fr]">
                    <div className="flex items-start gap-4">
                      <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-amber-400 text-2xl text-[#111c38] shadow-md">
                        <Ic name="seal-check" weight="fill" />
                      </span>
                      <div>
                        <span className="inline-block rounded-full bg-white/12 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
                          Bảo chứng chất lượng đào tạo
                        </span>
                        <p className="mt-2 text-base font-bold leading-relaxed text-white sm:text-[17px]">
                          {SITE.outcomeGuarantee}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 border-t border-white/12 pt-5 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
                      <div>
                        <b className="block text-2xl font-black text-amber-300 sm:text-3xl">+2.0</b>
                        <span className="mt-0.5 block text-[11px] leading-snug text-stone-300">Band IELTS tăng tiêu biểu</span>
                      </div>
                      <div>
                        <b className="block text-2xl font-black text-emerald-300 sm:text-3xl">98%</b>
                        <span className="mt-0.5 block text-[11px] leading-snug text-stone-300">Đạt & vượt chuẩn cam kết</span>
                      </div>
                      <div>
                        <b className="block text-2xl font-black text-white sm:text-3xl">100%</b>
                        <span className="mt-0.5 block text-[11px] leading-snug text-stone-300">Đối chiếu điểm đầu – cuối</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>
            )}

            {/* 4 Thẻ Phiếu điểm tiến bộ (Score Transformation Cards) */}
            {SITE.results.length > 0 && (
              <div className="mb-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {SITE.results.map((r, i) => {
                  const accents = [
                    { badge: 'bg-[#fff2ee] text-[#e54d2e] border-[#f9cfc3]', bar: 'from-[#e54d2e] to-[#f59e0b]', avatar: 'bg-[#111c38] text-amber-300' },
                    { badge: 'bg-amber-50 text-amber-800 border-amber-200', bar: 'from-[#111c38] to-[#e54d2e]', avatar: 'bg-[#e54d2e] text-white' },
                    { badge: 'bg-emerald-50 text-[#0f766e] border-emerald-200', bar: 'from-[#0f766e] to-emerald-400', avatar: 'bg-[#0f766e] text-white' },
                    { badge: 'bg-indigo-50 text-indigo-800 border-indigo-200', bar: 'from-indigo-700 to-sky-500', avatar: 'bg-indigo-900 text-amber-300' },
                  ][i % 4];
                  const basePct = r.basePct || 50;
                  const finalPct = r.finalPct || 88;
                  const initials = String(r.name || 'HV').trim().split(/\s+/).slice(-2).map((w) => w[0]).join('');

                  return (
                    <Reveal key={i} delay={i * 80} className="h-full">
                      <article className="group abc-card abc-hover abc-spot flex h-full flex-col justify-between overflow-hidden p-0">
                        {/* Phần đầu phiếu điểm */}
                        <div className="p-6 pb-5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-md bg-stone-100 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#111c38]">
                              {r.exam}
                            </span>
                            {r.delta && (
                              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${accents.badge}`}>
                                ▲ {r.delta}
                              </span>
                            )}
                          </div>

                          {/* Hộp so sánh Đầu vào → Đầu ra trực quan */}
                          <div className="mt-5 rounded-2xl border border-stone-200/80 bg-[#faf8f4] p-4">
                            <div className="flex items-end justify-between gap-2">
                              <div>
                                <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-400">Đầu vào</span>
                                <b className="mt-0.5 block text-xl font-extrabold text-stone-500">{r.before || '—'}</b>
                              </div>
                              <span className="mb-1.5 grid size-7 place-items-center rounded-full bg-white text-stone-400 shadow-2xs transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[#e54d2e]">
                                <Ic name="arrow-right" />
                              </span>
                              <div className="text-right">
                                <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#e54d2e]">Đạt được</span>
                                <b className="mt-0.5 block text-[2.2rem] leading-none font-black tracking-tight text-[#111c38]">
                                  {r.after}
                                </b>
                              </div>
                            </div>

                            {/* Thanh tiến trình bứt phá */}
                            <div className="mt-3.5">
                              <div className="relative h-2 overflow-hidden rounded-full bg-stone-200/90">
                                <div
                                  className={`h-full rounded-full bg-gradient-to-r ${accents.bar}`}
                                  style={{ width: `${finalPct}%` }}
                                />
                                <span
                                  title="Mốc đầu vào"
                                  className="absolute top-0 bottom-0 w-0.5 bg-white/90"
                                  style={{ left: `${basePct}%` }}
                                />
                              </div>
                              <div className="mt-1.5 flex justify-between text-[10px] font-bold text-stone-400">
                                <span>Khởi điểm</span>
                                <span className="text-[#111c38]">Sau {r.months || 4} tháng</span>
                              </div>
                            </div>
                          </div>

                          {/* Điểm thành phần từng kỹ năng */}
                          {r.skills?.length > 0 && (
                            <div className="mt-4 flex flex-wrap gap-1.5">
                              {r.skills.map((sk) => (
                                <span
                                  key={sk}
                                  className="rounded-md border border-stone-200/90 bg-white px-2 py-0.5 text-[11px] font-bold text-stone-700"
                                >
                                  {sk}
                                </span>
                              ))}
                            </div>
                          )}

                          {r.note && (
                            <p className="mt-3.5 text-xs leading-relaxed text-stone-600">
                              {r.note}
                            </p>
                          )}
                        </div>

                        {/* Chân thẻ thông tin học viên xác thực */}
                        <div className="flex items-center gap-3 border-t border-stone-100 bg-[#fcfbf9] px-6 py-4">
                          <span className={`grid size-10 shrink-0 place-items-center rounded-full text-xs font-extrabold ${accents.avatar}`}>
                            {initials}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <b className="truncate text-sm font-extrabold text-[#111c38]">{r.name}</b>
                              <Ic name="circle-check" weight="fill" className="text-xs text-[#0f766e]" />
                            </div>
                            <p className="truncate text-[11px] font-semibold text-stone-500">
                              {[r.course, r.branch].filter(Boolean).join(' · ')}
                            </p>
                          </div>
                        </div>
                      </article>
                    </Reveal>
                  );
                })}
              </div>
            )}

            {/* 3 Thẻ Cảm nhận Phụ huynh & Học viên có điểm nhấn tương phản cao */}
            {hasProof && (
              <div id="cam-nhan">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-extrabold tracking-tight text-[#111c38]">
                    Cảm nhận thực tế từ phụ huynh & học viên
                  </h3>
                  <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-xs font-extrabold text-amber-900">
                    <span className="flex gap-0.5 text-amber-500">
                      {Array.from({ length: 5 }, (_, k) => <Ic key={k} name="star" weight="fill" />)}
                    </span>
                    <span>4.9/5 đánh giá hài lòng</span>
                  </div>
                </div>

                <div className="grid gap-6 md:grid-cols-3">
                  {SITE.testimonials.map((t, i) => {
                    const featured = i === 1;
                    const initials = String(t.name || '?').trim().split(/\s+/).slice(-2).map((w) => w[0]).join('');
                    return (
                      <Reveal key={i} delay={i * 85} className="h-full">
                        <figure
                          className={`abc-hover flex h-full flex-col justify-between rounded-[1.5rem] p-7 ${
                            featured
                              ? 'bg-[#111c38] text-white shadow-xl'
                              : 'border border-stone-200/90 bg-white text-[#111c38] shadow-sm'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              {t.rating > 0 && (
                                <span className="flex gap-0.5 text-amber-400" aria-label={`${t.rating} sao`}>
                                  {Array.from({ length: Math.min(5, t.rating) }, (_, k) => <Ic key={k} name="star" weight="fill" />)}
                                </span>
                              )}
                              <Ic name="quote" weight="fill" className={`text-2xl ${featured ? 'text-amber-300/60' : 'text-[#e54d2e]/30'}`} />
                            </div>

                            {t.highlight && (
                              <p className={`mt-4 text-base font-extrabold leading-snug ${featured ? 'text-amber-300' : 'text-[#111c38]'}`}>
                                “{t.highlight}”
                              </p>
                            )}

                            <blockquote className={`mt-2.5 text-[14.5px] leading-relaxed ${featured ? 'text-stone-200' : 'text-stone-600'}`}>
                              {t.text}
                            </blockquote>
                          </div>

                          <figcaption className={`mt-6 flex items-center gap-3 border-t pt-4 ${featured ? 'border-white/15' : 'border-stone-100'}`}>
                            <span
                              className={`grid size-10 shrink-0 place-items-center rounded-full text-xs font-extrabold ${
                                featured ? 'bg-amber-400 text-[#111c38]' : 'bg-[#faf8f4] text-[#e54d2e] border border-stone-200'
                              }`}
                            >
                              {initials}
                            </span>
                            <div className="min-w-0">
                              <b className={`block truncate text-sm ${featured ? 'text-white' : 'text-[#111c38]'}`}>{t.name}</b>
                              <span className={`block truncate text-xs ${featured ? 'text-stone-300' : 'text-stone-500'}`}>{t.role}</span>
                            </div>
                          </figcaption>
                        </figure>
                      </Reveal>
                    );
                  })}
                </div>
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
                Chưa chắc mình thuộc trình độ nào? <span className="abc-serif text-amber-300">Hãy để các thầy kiểm tra giúp bạn.</span>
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
