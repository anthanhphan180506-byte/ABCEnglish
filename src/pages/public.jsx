import { useEffect, useRef, useState } from 'react';
import { lockout, fmtSecs, MAX_USER } from '../lib/lockout.js';
import { useStore } from '../store.jsx';
import { ROLE } from '../lib/util.js';
import { Icon } from '../icons.jsx';
import { Landing } from './landing.jsx';
import { QuickRegisterModal, StudentLoginBox } from './student.jsx';

export function Home() {
  const { publicSiteData, user, studentUser, addPublicLead } = useStore();
  const [regModal, setRegModal] = useState({ open: false, classId: '', courseId: '' });
  return (
    <>
      <Landing
        data={publicSiteData}
        user={user}
        studentUser={studentUser}
        onRegister={(opts = {}) => setRegModal({ open: true, classId: opts.classId || '', courseId: opts.courseId || '' })}
        saveLocal={addPublicLead}
        internal
      />
      <QuickRegisterModal
        open={regModal.open}
        data={publicSiteData}
        initialClassId={regModal.classId}
        initialCourseId={regModal.courseId}
        onClose={() => setRegModal({ open: false, classId: '', courseId: '' })}
      />
    </>
  );
}

const SHORT_ROLE = { manager: 'Quản lý đào tạo', enroll: 'Nhân viên ghi danh', accountant: 'Kế toán học vụ', teacher: 'Giảng viên', owner: 'Chủ trung tâm' };
const DEMO_PASSWORD = '123456';
const REMEMBERABLE_LOGIN = 'quanlycoso1';
const DEMO_LOGINS = new Map([['u1', 'quanly'], ['u2', 'ghidanh'], ['u3', 'ketoan'], ['u4', 'gv1'], ['u5', 'gv2']]);
const QUICK_LOGINS = [REMEMBERABLE_LOGIN, 'quanlycoso2', 'chutrungtam'];
const ACCOUNT_BUTTON =
  'group min-w-0 cursor-pointer rounded-xl border border-slate-300 bg-slate-50/80 px-3.5 py-2.5 text-left transition hover:border-[#0b1f47] hover:bg-blue-50/70 focus:outline-none';

export function Login({ quickCredential }) {
  const { db, setUser } = useStore();
  const quickUsers = QUICK_LOGINS.map((username) => db.users.find((u) => u.username === username && !u.pendingSetup && u.password)).filter(Boolean);
  const loginChoices = [
    ...db.users.filter((u) => !u.branchId && DEMO_LOGINS.get(u.id) === u.username && u.password === DEMO_PASSWORD),
    ...quickUsers,
  ];
  const accountLabel = (u) => {
    const branchName = db.branches.find((b) => b.id === u.branchId)?.name;
    if (branchName) return `QL · ${branchName}`;
    if (u.role === 'teacher' && u.name) return `GV · ${u.name}`;
    return SHORT_ROLE[u.role] || ROLE[u.role];
  };
  const usernameInput = useRef(null), passwordInput = useRef(null);
  const [err, setErr] = useState(''), [lock, setLock] = useState({ locked: false, secs: 0, user: '' }), [showPw, setShowPw] = useState(false);
  const [loginRole, setLoginRole] = useState('staff');
  const [selectedDemo, setSelectedDemo] = useState('');
  const rememberableUser = quickUsers.find((u) => u.username === REMEMBERABLE_LOGIN && u.password !== DEMO_PASSWORD);
  const recalled = (u) => {
    const saved = quickCredential.current;
    return saved && u?.username === REMEMBERABLE_LOGIN && saved.userId === u.id && saved.password === u.password ? saved.password : '';
  };

  useEffect(() => {
    if (!lock.locked) return undefined;
    const t = setInterval(() => {
      const st = lockout.status(lock.user);
      setLock((x) => ({ ...x, ...st }));
      if (!st.locked) setErr('');
    }, 1000);
    return () => clearInterval(t);
  }, [lock.locked, lock.user]);

  const submit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target), name = String(fd.get('u') || '').trim().toLowerCase(), password = fd.get('p');
    const st = lockout.status(name);
    if (st.locked) { setLock({ ...st, user: name }); return setErr(`Đăng nhập tạm khóa do nhập sai nhiều lần. Thử lại sau ${fmtSecs(st.secs)}.`); }
    const u = db.users.find((x) => !x.pendingSetup && x.password && x.username === name && x.password === password);
    if (!u) {
      const r = lockout.fail(name);
      if (r.locked) { setLock({ ...r, user: name }); return setErr(`Nhập sai quá ${MAX_USER} lần. Đăng nhập tạm khóa ${fmtSecs(r.secs)}.`); }
      return setErr(`Sai tên đăng nhập hoặc mật khẩu.${r.left <= 2 ? ` Còn ${r.left} lần thử trước khi bị khóa tạm.` : ''}`);
    }
    if (u.username === REMEMBERABLE_LOGIN) {
      quickCredential.current = password !== DEMO_PASSWORD && fd.has('rememberQuick') ? { userId: u.id, password } : null;
    }
    lockout.ok(name); setUser(u);
    location.hash = '#/app/dashboard';
  };

  const fill = (u) => {
    const password = u.password === DEMO_PASSWORD ? DEMO_PASSWORD : recalled(u);
    usernameInput.current.value = u.username;
    passwordInput.current.value = password;
    setSelectedDemo(u.username);
    setShowPw(false);
    const st = lockout.status(u.username); setLock({ ...st, user: u.username }); setErr('');
    if (!password) passwordInput.current.focus();
  };

  return (
    <main className="relative flex min-h-dvh items-center justify-center bg-[#eef2f8] px-4 py-8 sm:px-6">
      {/* Dải nền Oxford Navy phía trên tạo điểm nhấn học viện rõ ràng, tương phản mạnh với thẻ trắng */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-br from-[#071633] via-[#0b1f47] to-[#132f69]"
      />

      <section
        aria-labelledby="login-title"
        className="relative z-10 w-full max-w-[495px] overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-[0_24px_60px_-20px_rgba(11,31,71,0.32)]"
      >
        {/* Thanh điều hướng trên cùng rõ nét */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-6 py-3.5 sm:px-8">
          <a
            href="#/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-extrabold text-[#0b1f47] no-underline transition hover:border-[#0b1f47] hover:bg-[#0b1f47] hover:text-white"
          >
            <Icon name="arrow-left" size="1.05em" /> Về trang chủ
          </a>
          <a
            href="#/student"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#fecdca] bg-[#fff1f0] px-3 py-1.5 text-xs font-extrabold text-[#d92d20] no-underline transition hover:bg-[#d92d20] hover:text-white"
          >
            <Icon name="graduation-cap" weight="fill" /> Đăng ký học thử 0đ
          </a>
        </div>

        <div className="px-6 py-7 sm:px-8 sm:py-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 inline-flex items-center justify-center gap-2.5">
              <span aria-hidden="true" className="abc-logo">A</span>
              <div className="text-left leading-tight">
                <b className="block text-base font-extrabold tracking-tight text-[#0b1f47]">ABC ENGLISH</b>
                <small className="block text-[10px] font-extrabold uppercase tracking-wider text-[#d92d20]">
                  Cổng Quản trị & Học vụ
                </small>
              </div>
            </div>
            <h1 id="login-title" className="text-2xl font-extrabold tracking-tight text-[#0b1f47]">
              Đăng nhập hệ thống
            </h1>
            <p className="mt-1.5 text-[13.5px] font-medium text-slate-600">
              {loginRole === 'staff'
                ? 'Dành cho Ban Quản lý, Ghi danh, Kế toán và Giảng viên.'
                : 'Dành cho Học viên tra cứu lớp học, thời khóa biểu 24 buổi & học phí.'}
            </p>
          </div>

          {/* Chuyển đổi vai trò độ tương phản cao (Oxford Navy đậm trên nền sáng) */}
          <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1.5 text-[13px] font-extrabold">
            <button
              type="button"
              onClick={() => setLoginRole('staff')}
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2.5 transition ${
                loginRole === 'staff'
                  ? 'bg-[#0b1f47] text-white shadow-sm'
                  : 'bg-white/70 text-slate-700 hover:bg-white hover:text-[#0b1f47]'
              }`}
            >
              <Icon name="users-gear" weight="fill" /> Nội bộ (QL · NV · GV)
            </button>
            <button
              type="button"
              onClick={() => setLoginRole('student')}
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2.5 transition ${
                loginRole === 'student'
                  ? 'bg-[#0b1f47] text-white shadow-sm'
                  : 'bg-white/70 text-slate-700 hover:bg-white hover:text-[#0b1f47]'
              }`}
            >
              <Icon name="user-graduate" weight="fill" /> Cổng Học Viên
            </button>
          </div>

          {loginRole === 'student' ? (
            <div>
              <StudentLoginBox />
              <p className="mt-4 text-center text-xs font-medium text-slate-600">
                Học viên mới chưa có hồ sơ?{' '}
                <a href="#/student" className="font-extrabold text-[#d92d20] hover:underline">
                  Đăng ký học thử & chọn lớp ngay →
                </a>
              </p>
            </div>
          ) : (
            <>
              <form onSubmit={submit} className="space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-[13.5px] font-extrabold text-[#0b1f47]">Tên đăng nhập</span>
                  <input
                    required
                    ref={usernameInput}
                    name="u"
                    autoComplete="username"
                    autoFocus
                    placeholder="Ví dụ: quanly, ghidanh, ketoan, gv1..."
                    onChange={(e) => {
                      const n = e.target.value.trim().toLowerCase(), st = lockout.status(n);
                      setSelectedDemo(n);
                      setLock({ ...st, user: n });
                      if (!st.locked) setErr('');
                    }}
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-bold text-[#0b1f47] placeholder:font-normal placeholder:text-slate-400 focus:border-[#0b1f47] focus:ring-3 focus:ring-blue-100 focus:outline-none"
                  />
                </label>

                {rememberableUser && lock.user === REMEMBERABLE_LOGIN && (
                  <label className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50/70 p-2.5 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      name="rememberQuick"
                      defaultChecked={Boolean(recalled(rememberableUser))}
                      className="mt-0.5"
                    />
                    <span>Nhớ mật khẩu để chọn nhanh đến khi tải lại hoặc đóng tab.</span>
                  </label>
                )}

                <label className="block">
                  <span className="mb-1.5 block text-[13.5px] font-extrabold text-[#0b1f47]">Mật khẩu</span>
                  <div className="relative">
                    <input
                      required
                      ref={passwordInput}
                      name="p"
                      type={showPw ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Nhập mật khẩu đăng nhập"
                      className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-3.5 pr-11 text-sm font-bold text-[#0b1f47] placeholder:font-normal placeholder:text-slate-400 focus:border-[#0b1f47] focus:ring-3 focus:ring-blue-100 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#0b1f47]"
                    >
                      <Icon name={showPw ? 'eye-slash' : 'eye'} size="1.15em" />
                    </button>
                  </div>
                </label>

                {(err || lock.locked) && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700"
                  >
                    {lock.locked
                      ? `Đăng nhập tạm khóa do nhập sai nhiều lần. Thử lại sau ${fmtSecs(lock.secs)}.`
                      : err}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={lock.locked}
                  className="mt-1 flex h-11.5 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0b1f47] text-sm font-extrabold text-white shadow-md transition hover:bg-[#15316b] disabled:cursor-not-allowed disabled:opacity-55"
                >
                  <span>Đăng nhập vào hệ thống</span>
                  <Icon name="arrow-right" />
                </button>
              </form>

              {loginChoices.length > 0 && (
                <div className="mt-6 border-t border-slate-200 pt-5">
                  <details open className="group">
                    <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-100/80 px-3.5 py-2.5 text-[13px] font-extrabold text-[#0b1f47] hover:bg-slate-100 [&::-webkit-details-marker]:hidden">
                      <span className="flex items-center gap-2">
                        <Icon name="users-gear" weight="fill" size="1.15em" className="text-[#0b1f47]" />
                        <span>Chọn nhanh tài khoản nội bộ (Demo)</span>
                      </span>
                      {loginChoices.some((u) => u.password === DEMO_PASSWORD) && (
                        <span className="rounded-md border border-amber-300 bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-900">
                          Mật khẩu mẫu: {DEMO_PASSWORD}
                        </span>
                      )}
                    </summary>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {loginChoices.map((u) => {
                        const active = selectedDemo === u.username;
                        return (
                          <button
                            type="button"
                            key={u.id}
                            onClick={() => fill(u)}
                            title={`${u.username} · ${ROLE[u.role]}`}
                            className={`${ACCOUNT_BUTTON} ${
                              active ? '!border-[#0b1f47] !bg-blue-50 ring-2 ring-[#0b1f47]/15' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <b className="truncate text-[13.5px] font-extrabold text-[#0b1f47]">{u.username}</b>
                              {u.password === DEMO_PASSWORD && (
                                <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-500 border border-slate-200">
                                  123456
                                </span>
                              )}
                            </div>
                            <span className="mt-0.5 block truncate text-xs font-semibold text-slate-600">
                              {accountLabel(u)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </details>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
