import { useEffect, useState } from 'react';
import { useStore } from '../store.jsx';
import { CFG, U } from '../lib/rules.js';
import { confetti } from '../fx.jsx';
import { Icon } from '../icons.jsx';

const vnd = U.vnd;
const dmy = U.dmy;

const STATUS_BADGE = {
  'Chờ đóng phí': 'border-amber-200 bg-amber-50 text-amber-800',
  'Đã xác nhận': 'border-emerald-200 bg-emerald-50 text-emerald-800',
  'Hoàn thành': 'border-blue-200 bg-blue-50 text-blue-800',
  'Bảo lưu': 'border-violet-200 bg-violet-50 text-violet-800',
  'Đã chuyển lớp': 'border-slate-200 bg-slate-100 text-slate-700',
  'Đã hủy': 'border-rose-200 bg-rose-50 text-rose-700',
};

const INP =
  'h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm font-medium text-slate-900 transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 focus:outline-none';

function ClassFeePreview({ cls, course, branch }) {
  if (!cls || !course) return null;
  const minDeposit = Math.ceil((course.fee || 0) * CFG.minPaidPct);
  return (
    <div className="rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-50/90 via-white to-indigo-50/70 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
            <Icon name="chalkboard-user" weight="fill" /> Lớp {cls.code}
          </span>
          <h4 className="mt-1.5 text-base font-extrabold text-slate-900">{course.name}</h4>
          <p className="mt-0.5 text-xs font-medium text-slate-600">
            {branch?.name} · {cls.schedule} {cls.startDate ? `· Khai giảng ${dmy(cls.startDate)}` : ''}
          </p>
        </div>
        <div className="text-right">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Học phí khóa ({course.sessions} buổi)</span>
          <b className="block text-xl font-extrabold text-blue-700">{vnd(course.fee)}</b>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-blue-100 pt-2.5 text-xs text-slate-600">
        <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
          <Icon name="circle-check" weight="fill" /> Đăng ký giữ chỗ miễn phí {CFG.holdDays} ngày
        </span>
        <span>
          Xác nhận chỗ từ <b>{CFG.minPaidPct * 100}%</b> ({vnd(minDeposit)})
        </span>
      </div>
    </div>
  );
}

export function StudentRegisterForm({ data, initialClassId = '', initialCourseId = '', onDone, compact = false }) {
  const { studentUser, registerStudentPortal, enrollStudentPortal } = useStore();
  const availableClasses = (data?.classes || []).filter((c) => c.seats > 0);
  const pickDefaultClass = () => {
    if (initialClassId && availableClasses.some((c) => c.id === initialClassId)) return initialClassId;
    if (initialCourseId) {
      const byCourse = availableClasses.find((c) => c.courseId === initialCourseId);
      if (byCourse) return byCourse.id;
    }
    return availableClasses[0]?.id || '';
  };

  const [classId, setClassId] = useState(pickDefaultClass);
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    setClassId(pickDefaultClass());
  }, [initialClassId, initialCourseId]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedClass = availableClasses.find((c) => c.id === classId) || null;
  const selectedCourse = selectedClass
    ? data.courses.find((c) => c.id === selectedClass.courseId)
    : initialCourseId
      ? data.courses.find((c) => c.id === initialCourseId)
      : null;
  const selectedBranch = selectedClass ? data.branches.find((b) => b.id === selectedClass.branchId) : null;

  if (studentUser) {
    const handleQuickEnroll = () => {
      setErr('');
      try {
        if (classId) enrollStudentPortal(classId);
        onDone?.();
        location.hash = '#/student';
      } catch (e) {
        setErr(e.message || 'Không thể đăng ký lớp này.');
      }
    };
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-slate-800">
          Bạn đang đăng nhập với hồ sơ học viên <b>{studentUser.name}</b> (<b className="text-emerald-700">{studentUser.code}</b>). Chọn lớp bên dưới để đăng ký giữ chỗ ngay!
        </div>
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-bold text-slate-700">Chọn lớp đang mở đăng ký</span>
          <select value={classId} onChange={(e) => { setClassId(e.target.value); setErr(''); }} className={INP}>
            {availableClasses.map((c) => {
              const co = data.courses.find((x) => x.id === c.courseId) || {};
              const br = data.branches.find((x) => x.id === c.branchId) || {};
              return (
                <option key={c.id} value={c.id}>
                  {c.code} · {co.name} ({br.name}) – {vnd(co.fee)} · Còn {c.seats} chỗ
                </option>
              );
            })}
          </select>
        </label>
        <ClassFeePreview cls={selectedClass} course={selectedCourse} branch={selectedBranch} />
        {err && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">{err}</p>}
        <div className="flex flex-wrap gap-2.5 pt-1">
          <button type="button" onClick={handleQuickEnroll} disabled={!classId} className="abc-primary flex-1 !rounded-xl !py-3">
            Xác nhận đăng ký & Xem học phí <Icon name="arrow-right" />
          </button>
          <a href="#/student" onClick={() => onDone?.()} className="abc-secondary !rounded-xl !px-4 !py-3 text-xs no-underline">
            Vào cổng của tôi
          </a>
        </div>
      </div>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    setErr('');
    const fd = new FormData(e.currentTarget);
    try {
      registerStudentPortal({
        name: fd.get('name'),
        phone: fd.get('phone'),
        dob: fd.get('dob'),
        email: fd.get('email'),
        password: fd.get('password'),
        classId,
        courseId: selectedCourse?.id || initialCourseId || '',
        branchId: selectedBranch?.id || data.branches[0]?.id || '',
        note: fd.get('note'),
      });
      confetti();
      onDone?.();
      location.hash = '#/student';
    } catch (ex) {
      setErr(ex.message || 'Đăng ký chưa thành công. Vui lòng kiểm tra lại thông tin.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      <div>
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-bold text-slate-700">Chọn lớp học muốn đăng ký thử / giữ chỗ</span>
          <select value={classId} onChange={(e) => { setClassId(e.target.value); setErr(''); }} className={INP}>
            {availableClasses.map((c) => {
              const co = data.courses.find((x) => x.id === c.courseId) || {};
              const br = data.branches.find((x) => x.id === c.branchId) || {};
              return (
                <option key={c.id} value={c.id}>
                  {co.name} · {c.code} ({br.name}) – {vnd(co.fee)} · Còn {c.seats} chỗ
                </option>
              );
            })}
            <option value="">Chưa chọn lớp cụ thể – Tạo tài khoản học viên trước</option>
          </select>
        </label>
      </div>

      {selectedClass && selectedCourse && <ClassFeePreview cls={selectedClass} course={selectedCourse} branch={selectedBranch} />}
      {!selectedClass && selectedCourse && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900">
          Khóa <b>{selectedCourse.name}</b> (học phí niêm yết <b>{vnd(selectedCourse.fee)}</b> / {selectedCourse.sessions} buổi) hiện đang chuẩn bị lịch mở lớp đợt mới. Bạn có thể chọn một lớp đang mở ở trên hoặc tạo tài khoản trước để theo dõi.
        </div>
      )}

      <div className={`grid gap-3 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2'}`}>
        <label className="block">
          <span className="mb-1 block text-[13px] font-bold text-slate-700">Họ và tên học viên *</span>
          <input required name="name" maxLength={100} placeholder="Ví dụ: Nguyễn Minh Khôi" className={INP} />
        </label>
        <label className="block">
          <span className="mb-1 block text-[13px] font-bold text-slate-700">Số điện thoại (dùng đăng nhập) *</span>
          <input required name="phone" type="tel" inputMode="tel" maxLength={15} placeholder="09xxxxxxxx" className={INP} />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-[13px] font-bold text-slate-700">Mật khẩu tra cứu lớp & học phí *</span>
          <div className="relative">
            <input
              required
              name="password"
              type={showPw ? 'text' : 'password'}
              defaultValue="123456"
              minLength={4}
              placeholder="Tối thiểu 4 ký tự"
              className={`${INP} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <Icon name={showPw ? 'eye-slash' : 'eye'} />
            </button>
          </div>
        </label>
        <label className="block">
          <span className="mb-1 block text-[13px] font-bold text-slate-700">Ngày sinh (không bắt buộc)</span>
          <input name="dob" type="date" max={U.today()} defaultValue="2005-06-15" className={INP} />
        </label>
      </div>

      {!compact && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[13px] font-bold text-slate-700">Email (không bắt buộc)</span>
            <input name="email" type="email" placeholder="hocvien@email.com" className={INP} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[13px] font-bold text-slate-700">Ghi chú mục tiêu học</span>
            <input name="note" maxLength={200} placeholder="Ví dụ: Muốn thi IELTS 6.5 / Giao tiếp" className={INP} />
          </label>
        </div>
      )}

      {err && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">{err}</p>}

      <button type="submit" className="abc-primary coral w-full !rounded-xl !py-3.5 text-sm">
        Hoàn tất đăng ký & Xem lớp, học phí ngay <Icon name="arrow-right" />
      </button>
      <p className="text-center text-xs text-slate-500">
        Sau khi đăng ký, hệ thống cấp ngay <b>Mã học viên</b> để bạn theo dõi lịch học, phòng học và chi tiết học phí.
      </p>
    </form>
  );
}

export function QuickRegisterModal({ open, data, initialClassId = '', initialCourseId = '', onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-reg-title"
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8"
      >
        <button
          type="button"
          aria-label="Đóng"
          onClick={onClose}
          className="absolute right-4 top-4 grid size-9 cursor-pointer place-items-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        >
          <Icon name="xmark" />
        </button>
        <div className="mb-5 pr-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-[#faf8f4] px-3 py-1 text-xs font-bold text-[#111c38]">
            <span className="abc-live-dot size-2 rounded-full bg-emerald-600" /> Ghi danh trực tuyến · Giữ chỗ miễn phí {CFG.holdDays} ngày
          </span>
          <h3 id="quick-reg-title" className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#111c38]">
            Đăng ký học thử & Xem học phí
          </h3>
          <p className="mt-1 text-sm text-stone-600">
            Điền thông tin học viên và chọn lớp để nhận mã học viên, xem thời khóa biểu và học phí chi tiết.
          </p>
        </div>

        <StudentRegisterForm
          data={data}
          initialClassId={initialClassId}
          initialCourseId={initialCourseId}
          onDone={onClose}
          compact
        />

        <div className="mt-4 border-t border-slate-100 pt-3.5 text-center text-xs text-slate-600">
          Đã có mã học viên hoặc số điện thoại đã đăng ký?{' '}
          <a href="#/student" onClick={onClose} className="font-extrabold text-blue-600 hover:underline">
            Đăng nhập Cổng học viên →
          </a>
        </div>
      </div>
    </div>
  );
}

export function StudentLoginBox({ onSuccess }) {
  const { loginStudent, demoStudentList } = useStore();
  const [idVal, setIdVal] = useState('');
  const [pwVal, setPwVal] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    setErr('');
    try {
      loginStudent(idVal, pwVal);
      onSuccess?.();
      location.hash = '#/student';
    } catch (ex) {
      setErr(ex.message || 'Đăng nhập chưa thành công.');
    }
  };

  const quickFill = (st) => {
    setIdVal(st.phone || st.code);
    setPwVal(st.hasCustomPw ? '' : '123456');
    setErr('');
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleLogin} className="space-y-3.5">
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-bold text-slate-700">Số điện thoại hoặc Mã học viên (HVxxxx)</span>
          <input
            required
            value={idVal}
            onChange={(e) => { setIdVal(e.target.value); setErr(''); }}
            placeholder="Ví dụ: 0912300100 hoặc HV0001"
            className={INP}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-bold text-slate-700">Mật khẩu</span>
          <div className="relative">
            <input
              required
              type={showPw ? 'text' : 'password'}
              value={pwVal}
              onChange={(e) => { setPwVal(e.target.value); setErr(''); }}
              placeholder="Nhập mật khẩu học viên"
              className={`${INP} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <Icon name={showPw ? 'eye-slash' : 'eye'} />
            </button>
          </div>
        </label>

        {err && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">{err}</p>}

        <button type="submit" className="abc-primary w-full !rounded-xl !py-3 text-sm">
          Xem lớp học & Học phí của tôi <Icon name="arrow-right" />
        </button>
      </form>

      {demoStudentList?.length > 0 && (
        <div className="border-t border-slate-100 pt-4">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-600">
            <Icon name="user-graduate" className="text-blue-600" /> Chọn nhanh học viên mẫu (mật khẩu 123456):
          </p>
          <div className="grid gap-2">
            {demoStudentList.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => quickFill(st)}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-left text-xs transition hover:border-blue-300 hover:bg-blue-50/60"
              >
                <span className="min-w-0">
                  <b className="text-slate-900">{st.name}</b>{' '}
                  <span className="font-semibold text-blue-600">({st.code} · {st.phone})</span>
                  <span className="block text-[11px] text-slate-500">{st.hint}</span>
                </span>
                <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 font-bold text-blue-700 shadow-2xs">Điền nhanh</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StudentAuthScreen() {
  const { publicSiteData } = useStore();
  const [mode, setMode] = useState('register');

  return (
    <main className="fintora-bg min-h-dvh px-4 py-8 sm:px-6 sm:py-12">
      <div className="fintora-grid" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <a href="#/" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 no-underline shadow-2xs hover:bg-slate-50">
            <Icon name="arrow-left" /> Về trang chủ ABC English
          </a>
          <a href="#/login" className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-800 no-underline hover:bg-blue-100">
            <Icon name="lock" /> Cổng Nhân viên / Giáo viên
          </a>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.25fr]">
          <section className="rounded-3xl border border-blue-200/80 bg-gradient-to-br from-[#132347] via-[#1d3775] to-[#2c52b8] p-7 text-white shadow-xl sm:p-9">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-extrabold tracking-wide text-amber-300">
              <Icon name="graduation-cap" weight="fill" /> CỔNG HỌC VIÊN TRỰC TUYẾN
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-white">
              Đăng ký lớp học thử & theo dõi học phí minh bạch.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-blue-100">
              Chỉ mất 30 giây để đăng ký giữ chỗ lớp học phù hợp và xem đầy đủ thông tin lớp, giáo viên, thời khóa biểu cùng chi tiết học phí.
            </p>
            <ul className="mt-6 space-y-3 text-sm font-medium text-blue-50">
              {[
                ['chalkboard-user', 'Xem chi tiết lớp học, phòng học, giảng viên và thời khóa biểu từng buổi'],
                ['credit-card', `Theo dõi học phí, ưu đãi học bổng, hạn giữ chỗ ${CFG.holdDays} ngày và biên lai điện tử`],
                ['clipboard-check', 'Cập nhật điểm danh chuyên cần, điểm BTVN và nhận xét của giáo viên'],
                ['shield-halved', `Giữ chỗ miễn phí — xác nhận chỗ chính thức khi đóng từ ${CFG.minPaidPct * 100}% học phí`],
              ].map(([ic, text]) => (
                <li key={text} className="flex items-start gap-3">
                  <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-white/15 text-amber-300">
                    <Icon name={ic} weight="fill" />
                  </span>
                  <span className="leading-snug">{text}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
            <div className="mb-6 grid grid-cols-2 rounded-2xl bg-slate-100 p-1 text-sm">
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`cursor-pointer rounded-xl py-2.5 font-extrabold transition ${mode === 'register' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Đăng ký học viên mới
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`cursor-pointer rounded-xl py-2.5 font-extrabold transition ${mode === 'login' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                Đã có hồ sơ · Đăng nhập
              </button>
            </div>

            {mode === 'register' ? (
              <StudentRegisterForm data={publicSiteData} />
            ) : (
              <StudentLoginBox />
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

export function StudentPortal({ subTab }) {
  const { studentUser, studentPortalData, logoutStudent, enrollStudentPortal, payStudentPortal, user } = useStore();
  const [tab, setTab] = useState(subTab || 'classes');
  const [openSessionsId, setOpenSessionsId] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [actionErr, setActionErr] = useState('');

  useEffect(() => {
    if (subTab && ['classes', 'tuition', 'browse'].includes(subTab)) setTab(subTab);
  }, [subTab]);

  if (!studentUser || !studentPortalData) return <StudentAuthScreen />;

  const { student, summary, enrollments, payments, openClasses } = studentPortalData;
  const branches = [...new Map(openClasses.map((c) => [c.branchId, { id: c.branchId, name: c.branchName }])).values()];
  const filteredOpen = openClasses.filter((c) => !branchFilter || c.branchId === branchFilter);

  const handleEnrollMore = (classId) => {
    setActionErr('');
    try {
      enrollStudentPortal(classId);
      setTab('classes');
    } catch (e) {
      setActionErr(e.message || 'Không thể đăng ký lớp này.');
    }
  };

  const handlePayDemo = (enrollmentId, amount) => {
    setActionErr('');
    try {
      payStudentPortal(enrollmentId, amount);
    } catch (e) {
      setActionErr(e.message || 'Không thể thanh toán.');
    }
  };

  return (
    <div className="min-h-dvh bg-[#f4f7fe] text-[#132347]">
      <header className="sticky top-0 z-30 border-b border-[#e2eaf6] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <a href="#/" className="flex items-center gap-2.5 text-[#132347] no-underline">
              <span className="abc-logo">A</span>
              <span className="leading-tight">
                <b className="block text-base font-extrabold tracking-tight">ABC English</b>
                <small className="text-[11px] font-bold uppercase tracking-wider text-blue-600">Cổng Học Viên</small>
              </span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a href="#/" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 no-underline hover:bg-slate-100">
              <Icon name="globe" /> Trang chủ
            </a>
            {user && (
              <a href="#/app/dashboard" className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 no-underline hover:bg-blue-100">
                Quản trị ({user.username})
              </a>
            )}
            <div className="flex items-center gap-2 rounded-xl border border-[#dce6f7] bg-[#f5f8ff] px-3 py-1.5 text-xs">
              <Icon name="user-graduate" weight="fill" className="text-blue-600" />
              <span>
                <b>{student.name}</b> <span className="font-bold text-blue-600">({student.code})</span>
              </span>
            </div>
            <button
              type="button"
              onClick={logoutStudent}
              className="cursor-pointer rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              <Icon name="arrow-right-from-bracket" /> Thoát
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Banner thông tin học viên & Thống kê học phí */}
        <section className="mb-6 overflow-hidden rounded-3xl border border-blue-200/80 bg-gradient-to-r from-[#132347] via-[#1c3572] to-[#2e56c2] p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-amber-300">
                Mã học viên: {student.code} · Trình độ {student.level}
              </span>
              <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Xin chào, {student.name}!
              </h1>
              <p className="mt-1 text-sm text-blue-100">
                SĐT đăng ký: <b>{student.phone}</b>
                {student.email ? ` · Email: ${student.email}` : ''}
                {student.balance > 0 ? ` · Số dư ví học phí: ${vnd(student.balance)}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab('browse')}
              className="cursor-pointer rounded-2xl bg-amber-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-md transition hover:bg-amber-300"
            >
              <Icon name="plus" /> Đăng ký thêm lớp mới
            </button>
          </div>

          <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
              <span className="text-xs font-semibold text-blue-100">Lớp đang học / giữ chỗ</span>
              <b className="mt-1 block text-2xl font-extrabold text-white">{summary.activeClasses} lớp</b>
              <span className="text-[11px] text-blue-200">{summary.completedClasses > 0 ? `Đã hoàn thành ${summary.completedClasses} khóa` : 'Theo dõi lịch học trực tuyến'}</span>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
              <span className="text-xs font-semibold text-blue-100">Tổng học phí các lớp</span>
              <b className="mt-1 block text-2xl font-extrabold text-white">{vnd(summary.totalFee)}</b>
              <span className="text-[11px] text-blue-200">Tính theo các lớp đã đăng ký</span>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
              <span className="text-xs font-semibold text-blue-100">Đã thanh toán</span>
              <b className="mt-1 block text-2xl font-extrabold text-emerald-300">{vnd(summary.totalPaid)}</b>
              <span className="text-[11px] text-blue-200">{payments.filter((p) => !p.voided).length} biên lai phiếu thu</span>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xs">
              <span className="text-xs font-semibold text-blue-100">Học phí còn phải đóng</span>
              <b className={`mt-1 block text-2xl font-extrabold ${summary.totalDue > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
                {summary.totalDue > 0 ? vnd(summary.totalDue) : 'Đã hoàn tất'}
              </b>
              <span className="text-[11px] text-blue-200">
                {summary.totalDue > 0 ? 'Xem mục Học phí để thanh toán' : 'Không còn khoản nợ học phí'}
              </span>
            </div>
          </div>
        </section>

        {/* Thanh chuyển Tab */}
        <div className="mb-6 flex flex-wrap items-center gap-2 rounded-2xl border border-[#dce6f7] bg-white p-1.5 shadow-2xs">
          {[
            ['classes', 'chalkboard-user', `Lớp học & Lịch học (${enrollments.length})`],
            ['tuition', 'credit-card', `Học phí & Biên lai${summary.totalDue > 0 ? ` · Còn ${vnd(summary.totalDue)}` : ''}`],
            ['browse', 'calendar-days', `Đăng ký thêm lớp mở (${openClasses.length})`],
          ].map(([key, ic, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => { setTab(key); setActionErr(''); }}
              className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold transition ${
                tab === key ? 'bg-[#3458c4] text-white shadow-xs' : 'text-[#4e5f80] hover:bg-[#f2f6ff] hover:text-[#132347]'
              }`}
            >
              <Icon name={ic} weight={tab === key ? 'fill' : 'duotone'} />
              {label}
            </button>
          ))}
        </div>

        {actionErr && (
          <div role="alert" className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">
            <Icon name="circle-exclamation" className="mr-1.5" />
            {actionErr}
          </div>
        )}

        {/* TAB 1: LỚP HỌC CỦA TÔI */}
        {tab === 'classes' && (
          <div className="space-y-5">
            {!enrollments.length ? (
              <div className="rounded-3xl border border-dashed border-blue-300 bg-white p-10 text-center">
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-blue-50 text-2xl text-blue-600">
                  <Icon name="chalkboard-user" weight="fill" />
                </span>
                <h3 className="mt-4 text-xl font-extrabold text-slate-900">Bạn chưa đăng ký lớp học nào</h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                  Hãy chọn một lớp đang mở đăng ký để giữ chỗ miễn phí {CFG.holdDays} ngày và xem chi tiết lịch học cùng học phí.
                </p>
                <button type="button" onClick={() => setTab('browse')} className="abc-primary mt-5 !rounded-xl">
                  Xem các lớp đang mở đăng ký <Icon name="arrow-right" />
                </button>
              </div>
            ) : (
              enrollments.map((e) => {
                const showSessions = openSessionsId === e.id;
                const paidPct = e.fee > 0 ? Math.min(100, Math.round((e.paid / e.fee) * 100)) : 100;
                return (
                  <article key={e.id} className="overflow-hidden rounded-3xl border border-[#dfe8f8] bg-white shadow-soft">
                    <div className="border-b border-slate-100 bg-gradient-to-r from-slate-50/90 to-blue-50/40 px-6 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="rounded-xl bg-[#132347] px-3 py-1 text-xs font-extrabold text-white">{e.cls.code}</span>
                          <span className={`rounded-full border px-3 py-0.5 text-xs font-extrabold ${STATUS_BADGE[e.status] || 'border-slate-200 bg-slate-100 text-slate-700'}`}>
                            {e.status === 'Chờ đóng phí' ? 'Giữ chỗ · Chờ đóng học phí' : e.status}
                          </span>
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                            Trạng thái lớp: {e.cls.status}
                          </span>
                        </div>
                        <span className="text-xs font-semibold text-slate-500">
                          Ngày đăng ký: {dmy(e.createdAt)}
                          {e.holdDeadline ? ` · Hạn giữ chỗ: ${dmy(e.holdDeadline)}` : ''}
                        </span>
                      </div>
                      <h2 className="mt-2.5 text-xl font-extrabold text-slate-900">{e.course.name}</h2>
                    </div>

                    <div className="grid gap-6 p-6 lg:grid-cols-[1.35fr_1fr]">
                      <div className="space-y-4">
                        <div className="grid gap-3 text-sm sm:grid-cols-2">
                          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                            <span className="text-xs font-bold text-slate-500">Lịch học & Thời gian</span>
                            <b className="mt-1 block text-slate-900">{e.cls.schedule}</b>
                            <span className="mt-0.5 block text-xs text-slate-600">
                              {e.cls.startDate ? `${dmy(e.cls.startDate)} → ${dmy(e.cls.endDate)}` : 'Đang cập nhật lịch khai giảng'}
                            </span>
                          </div>
                          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                            <span className="text-xs font-bold text-slate-500">Cơ sở & Phòng học</span>
                            <b className="mt-1 block text-slate-900">
                              {e.branch.name} {e.roomName ? `· Phòng ${e.roomName}` : ''}
                            </b>
                            <span className="mt-0.5 block text-xs text-slate-600">{e.branch.address}</span>
                          </div>
                          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                            <span className="text-xs font-bold text-slate-500">Giáo viên phụ trách</span>
                            <b className="mt-1 block text-slate-900">{e.teacher.name}</b>
                            <span className="mt-0.5 block text-xs text-slate-600">
                              {[e.teacher.specialty && `Chuyên môn: ${e.teacher.specialty}`, e.teacher.ielts && `IELTS ${e.teacher.ielts}`].filter(Boolean).join(' · ') || 'Giảng viên trung tâm ABC'}
                            </span>
                          </div>
                          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                            <span className="text-xs font-bold text-slate-500">Tiến độ & Kết quả học tập</span>
                            <b className="mt-1 block text-slate-900">
                              Đã học {e.heldCount}/{e.totalSessions} buổi
                              {e.attendanceRate !== null ? ` · Chuyên cần ${e.attendanceRate}%` : ''}
                            </b>
                            <span className="mt-0.5 block text-xs text-slate-600">
                              {e.hwAvg !== null ? `Điểm BTVN TB: ${e.hwAvg}/10` : 'Chưa có điểm BTVN'}
                              {e.entryScore !== null ? ` · Đầu vào: ${e.entryScore}` : ''}
                              {e.finalScore !== null ? ` · Cuối kỳ: ${e.finalScore}` : ''}
                            </span>
                          </div>
                        </div>

                        {e.remark && (
                          <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-sm text-teal-950">
                            <b className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-teal-700">
                              <Icon name="quote" weight="fill" /> Nhận xét từ giáo viên ({e.remark.by} · {dmy(e.remark.at)})
                            </b>
                            <p className="mt-1 leading-relaxed">{e.remark.text}</p>
                          </div>
                        )}

                        {e.sessions.length > 0 && (
                          <div>
                            <button
                              type="button"
                              onClick={() => setOpenSessionsId(showSessions ? '' : e.id)}
                              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-extrabold text-blue-700 hover:bg-blue-50"
                            >
                              <Icon name="calendar-days" />
                              {showSessions ? 'Thu gọn danh sách buổi học' : `Xem chi tiết thời khóa biểu ${e.sessions.length} buổi học`}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Cột tóm tắt học phí ngay trên thẻ lớp */}
                      <div className="flex flex-col justify-between rounded-2xl border border-blue-200/80 bg-[#f7faff] p-5">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-blue-700">Thông tin học phí lớp</span>
                            <span className="text-xs font-bold text-slate-600">Đã đóng {paidPct}%</span>
                          </div>
                          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-blue-100">
                            <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-teal-500" style={{ width: `${paidPct}%` }} />
                          </div>

                          <dl className="mt-4 space-y-2 text-sm">
                            {e.discount && (
                              <div className="flex justify-between text-xs text-slate-500">
                                <dt>Học phí niêm yết:</dt>
                                <dd className="line-through">{vnd(e.listFee)}</dd>
                              </div>
                            )}
                            {e.discount && (
                              <div className="flex justify-between text-xs font-semibold text-emerald-700">
                                <dt>Học bổng / Ưu đãi:</dt>
                                <dd>−{vnd(e.discount.amount)}</dd>
                              </div>
                            )}
                            <div className="flex justify-between">
                              <dt className="text-slate-600">Học phí phải đóng:</dt>
                              <dd className="font-extrabold text-slate-900">{vnd(e.fee)}</dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="text-slate-600">Đã thanh toán:</dt>
                              <dd className="font-bold text-emerald-700">{vnd(e.paid)}</dd>
                            </div>
                            <div className="flex justify-between border-t border-blue-100 pt-2">
                              <dt className="font-bold text-slate-800">Còn phải đóng:</dt>
                              <dd className={`text-base font-extrabold ${e.due > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                                {e.due > 0 ? vnd(e.due) : '0 ₫ (Đã đủ)'}
                              </dd>
                            </div>
                          </dl>

                          {e.status === 'Chờ đóng phí' && e.minConfirmRemaining > 0 && (
                            <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs leading-relaxed text-amber-900">
                              Cần đóng tối thiểu <b>{vnd(e.minConfirmRemaining)}</b> (đủ {CFG.minPaidPct * 100}% học phí)
                              {e.holdDeadline ? ` trước ngày ${dmy(e.holdDeadline)}` : ''} để xác nhận chỗ chính thức.
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setTab('tuition')}
                          className="abc-primary mt-4 w-full !rounded-xl !py-2.5 text-xs"
                        >
                          <Icon name="credit-card" /> {e.due > 0 ? 'Xem chi tiết & Đóng học phí' : 'Xem chi tiết học phí & Biên lai'}
                        </button>
                      </div>
                    </div>

                    {showSessions && e.sessions.length > 0 && (
                      <div className="border-t border-slate-100 bg-slate-50/60 px-6 py-4">
                        <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                          Lịch học & Điểm danh từng buổi ({e.cls.code})
                        </h4>
                        <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                          {e.sessions.map((s) => {
                            const badge = s.madeUp
                              ? ['Đã học bù', 'bg-violet-100 text-violet-800']
                              : s.status === 'Có mặt'
                                ? ['Có mặt', 'bg-emerald-100 text-emerald-800']
                                : s.status === 'Đi muộn'
                                  ? ['Đi muộn', 'bg-amber-100 text-amber-800']
                                  : s.status === 'Nghỉ có phép'
                                    ? ['Nghỉ có phép', 'bg-sky-100 text-sky-800']
                                    : s.status === 'Vắng'
                                      ? ['Vắng', 'bg-rose-100 text-rose-700']
                                      : s.held
                                        ? ['Đã tổ chức', 'bg-slate-200 text-slate-700']
                                        : ['Sắp học', 'bg-blue-50 text-blue-700'];
                            return (
                              <div key={s.id} className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs">
                                <div>
                                  <b className="text-slate-900">Buổi {s.no} · {dmy(s.date)}</b>
                                  <span className="block text-[11px] text-slate-500">
                                    {s.start}–{s.end}{s.roomName ? ` · P.${s.roomName}` : ''}
                                    {s.hw !== null ? ` · BTVN: ${s.hw}` : ''}
                                  </span>
                                </div>
                                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${badge[1]}`}>{badge[0]}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: HỌC PHÍ & BIÊN LAI */}
        {tab === 'tuition' && (
          <div className="space-y-6">
            <section className="space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900">Chi tiết học phí theo từng lớp đăng ký</h2>
              {!enrollments.length ? (
                <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                  Chưa có khoản học phí nào. Hãy đăng ký lớp học để xem bảng tính học phí chi tiết.
                </p>
              ) : (
                enrollments.map((e) => (
                  <div key={e.id} className="rounded-3xl border border-[#dfe8f8] bg-white p-6 shadow-soft">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-[#132347] px-2.5 py-1 text-xs font-extrabold text-white">{e.cls.code}</span>
                          <b className="text-lg text-slate-900">{e.course.name}</b>
                          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${STATUS_BADGE[e.status] || ''}`}>
                            {e.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {e.branch.name} · {e.cls.schedule} · {e.totalSessions} buổi
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-semibold text-slate-500">Còn phải đóng</span>
                        <b className={`block text-2xl font-extrabold ${e.due > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {vnd(e.due)}
                        </b>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-4 sm:grid-cols-4">
                      <div className="rounded-2xl bg-slate-50 p-3.5">
                        <span className="text-xs text-slate-500">Học phí niêm yết</span>
                        <b className="mt-0.5 block text-base text-slate-900">{vnd(e.listFee)}</b>
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-3.5">
                        <span className="text-xs text-slate-500">Học bổng / Giảm phí</span>
                        <b className="mt-0.5 block text-base text-emerald-700">{e.discount ? `−${vnd(e.discount.amount)}` : '0 ₫'}</b>
                        {e.discount && <span className="text-[11px] text-slate-500">{e.discount.reason}</span>}
                      </div>
                      <div className="rounded-2xl bg-slate-50 p-3.5">
                        <span className="text-xs text-slate-500">Học phí thực đóng</span>
                        <b className="mt-0.5 block text-base text-slate-900">{vnd(e.fee)}</b>
                      </div>
                      <div className="rounded-2xl bg-emerald-50/70 p-3.5">
                        <span className="text-xs text-emerald-800">Đã thanh toán</span>
                        <b className="mt-0.5 block text-base text-emerald-700">{vnd(e.paid)}</b>
                      </div>
                    </div>

                    {e.plan?.length > 0 && (
                      <div className="mt-4 rounded-2xl border border-slate-200 p-4">
                        <h4 className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-600">
                          Lịch đóng học phí theo đợt
                        </h4>
                        <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                          {e.plan.map((p) => (
                            <div key={p.no} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                              <span>
                                <b>Đợt {p.no}:</b> {vnd(p.amount)}
                                <span className="block text-[11px] text-slate-500">Hạn: {dmy(p.due)}</span>
                              </span>
                              <span className={`rounded-full px-2.5 py-0.5 font-bold ${p.state === 'Đã đóng' ? 'bg-emerald-100 text-emerald-800' : p.state === 'Quá hạn' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>
                                {p.state}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {e.canCollect && e.due > 0 && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-4">
                        <div className="text-xs leading-relaxed text-slate-700">
                          <b className="text-sm text-blue-950">Hướng dẫn đóng học phí</b>
                          <p className="mt-0.5">
                            Đóng trực tiếp tại quầy Kế toán cơ sở <b>{e.branch.name}</b> hoặc chuyển khoản nội dung:{' '}
                            <code className="rounded bg-white px-2 py-0.5 font-extrabold text-blue-700">
                              {student.code} {e.cls.code}
                            </code>
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {e.minConfirmRemaining > 0 && e.minConfirmRemaining < e.due && (
                            <button
                              type="button"
                              onClick={() => handlePayDemo(e.id, e.minConfirmRemaining)}
                              className="abc-secondary !rounded-xl !border-blue-300 !px-4 !py-2.5 text-xs !font-extrabold !text-blue-800"
                            >
                              Đóng cọc {CFG.minPaidPct * 100}% giữ chỗ ({vnd(e.minConfirmRemaining)})
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handlePayDemo(e.id, e.due)}
                            className="abc-primary !rounded-xl !px-4 !py-2.5 text-xs"
                          >
                            <Icon name="credit-card" /> Thanh toán trực tuyến đủ ({vnd(e.due)})
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </section>

            {/* Lịch sử phiếu thu */}
            <section className="rounded-3xl border border-[#dfe8f8] bg-white p-6 shadow-soft">
              <h3 className="mb-4 text-base font-extrabold text-slate-900">Lịch sử biên lai đóng học phí</h3>
              {!payments.length ? (
                <p className="text-sm text-slate-500">Chưa có biên lai thanh toán nào được ghi nhận.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        <th className="pb-3 pr-4">Số biên lai</th>
                        <th className="pb-3 pr-4">Ngày thu</th>
                        <th className="pb-3 pr-4">Lớp / Khóa học</th>
                        <th className="pb-3 pr-4">Hình thức</th>
                        <th className="pb-3 pr-4 text-right">Số tiền</th>
                        <th className="pb-3">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((p) => (
                        <tr key={p.id} className="border-b border-slate-100 last:border-0">
                          <td className="py-3 pr-4 font-extrabold text-blue-700">{p.no}</td>
                          <td className="py-3 pr-4">{dmy(p.date)}</td>
                          <td className="py-3 pr-4">
                            <b>{p.classCode}</b> <span className="text-xs text-slate-500">· {p.courseName}</span>
                          </td>
                          <td className="py-3 pr-4">{p.method}</td>
                          <td className={`py-3 pr-4 text-right font-extrabold ${p.voided ? 'text-slate-400 line-through' : 'text-emerald-700'}`}>
                            {vnd(p.amount)}
                          </td>
                          <td className="py-3">
                            {p.voided ? (
                              <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">Đã hủy</span>
                            ) : (
                              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">Hợp lệ</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: ĐĂNG KÝ THÊM LỚP MỚI */}
        {tab === 'browse' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Các lớp đang mở nhận học viên</h2>
                <p className="text-xs text-slate-600">
                  Hệ thống tự động kiểm tra sĩ số trống và cảnh báo nếu lịch học trùng với lớp bạn đang theo học.
                </p>
              </div>
              {branches.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBranchFilter('')}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold ${!branchFilter ? 'bg-[#132347] text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
                  >
                    Tất cả cơ sở
                  </button>
                  {branches.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setBranchFilter(b.id)}
                      className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold ${branchFilter === b.id ? 'bg-[#132347] text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {filteredOpen.map((c) => {
                const disabled = c.alreadyEnrolled || !c.seats || !!c.conflict;
                return (
                  <article key={c.id} className="flex flex-col justify-between rounded-3xl border border-[#dfe8f8] bg-white p-6 shadow-soft">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-extrabold text-blue-700">
                          {c.code} · {c.sessions} buổi
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${c.seats > 5 ? 'bg-emerald-50 text-emerald-700' : c.seats > 0 ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}>
                          {c.seats > 0 ? `Còn ${c.seats}/${c.maxStudents} chỗ` : 'Hết chỗ'}
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-xl font-extrabold text-slate-900">{c.courseName}</h3>
                      <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                        <p><Icon name="location-dot" className="mr-1.5 text-blue-600" /><b>{c.branchName}</b> {c.roomName ? `· Phòng ${c.roomName}` : ''}</p>
                        <p><Icon name="calendar-days" className="mr-1.5 text-blue-600" /><b>{c.schedule}</b> · Khai giảng {dmy(c.startDate)}</p>
                        <p><Icon name="chalkboard-user" className="mr-1.5 text-blue-600" />Giáo viên: <b>{c.teacherName}</b></p>
                      </div>
                    </div>

                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <div className="flex items-end justify-between gap-3">
                        <div>
                          <span className="text-[11px] font-bold uppercase text-slate-400">Học phí trọn khóa</span>
                          <b className="block text-xl font-extrabold text-slate-900">{vnd(c.fee)}</b>
                          <span className="text-[11px] text-slate-500">Xác nhận chỗ từ {vnd(c.minConfirmFee)}</span>
                        </div>
                        {c.alreadyEnrolled ? (
                          <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-extrabold text-emerald-700">
                            <Icon name="circle-check" weight="fill" /> Đã đăng ký
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => handleEnrollMore(c.id)}
                            className="abc-primary !rounded-xl !px-5 !py-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            Đăng ký giữ chỗ
                          </button>
                        )}
                      </div>
                      {c.conflict && (
                        <p className="mt-2.5 rounded-xl bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-800">
                          <Icon name="triangle-exclamation" className="mr-1" /> {c.conflict}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
