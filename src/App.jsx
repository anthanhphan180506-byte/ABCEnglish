import { Component, useEffect, useRef, useState } from 'react';
import { StoreProvider, useStore, useHash } from './store.jsx';
import { Home, Login } from './pages/public.jsx';
import { StudentPortal } from './pages/student.jsx';
import { Dashboard, Classes, ClassDetail, Enrollments, Payments, Requests, Attendance, Timetable, Scores, Timekeeping, Reports, AuditPage } from './pages/pages.jsx';
import { Leads } from './pages/admission.jsx';
import { Finance, Remind } from './pages/ops.jsx';
import { R } from './lib/rules.js';
import { Students, Master, Staff } from './pages/master.jsx';
import { branchOfManager, isSystemManager, menuFor } from './lib/access.js';
import { ROLE } from './lib/util.js';
import { ChangePasswordForm, BackupCenter } from './forms.jsx';
import { useAsk } from './ui.jsx';
import { AmbientAura, ScrollProgress } from './fx.jsx';
import { Icon } from './icons.jsx';

const MENU = {
  dashboard: ['chart-pie', 'Tổng quan'],
  classes: ['chalkboard-user', 'Lớp học'],
  timetable: ['calendar-days', 'Thời khóa biểu'],
  students: ['user-graduate', 'Học viên'],
  enrollments: ['file-signature', 'Đăng ký học'],
  payments: ['credit-card', 'Học phí'],
  requests: ['arrows-rotate', 'Đơn yêu cầu'],
  attendance: ['clipboard-check', 'Điểm danh'],
  scores: ['star', 'Bảng điểm'],
  timekeeping: ['calendar-check', 'Chấm công GV'],
  staff: ['users-gear', 'Nhân viên'],
  master: ['sliders', 'Danh mục'],
  leads: ['bullseye', 'Tư vấn'],
  remind: ['bell', 'Nhắc phụ huynh'],
  finance: ['sack-dollar', 'Thu chi & lãi lỗ'],
  reports: ['chart-line', 'Báo cáo'],
  audit: ['list-check', 'Nhật ký']
};
const PAGES = {
  dashboard: Dashboard,
  classes: Classes,
  timetable: Timetable,
  students: Students,
  enrollments: Enrollments,
  payments: Payments,
  requests: Requests,
  attendance: Attendance,
  scores: Scores,
  timekeeping: Timekeeping,
  staff: Staff,
  master: Master,
  leads: Leads,
  remind: Remind,
  finance: Finance,
  reports: Reports,
  audit: AuditPage
};

function Shell({ page = 'dashboard', arg }) {
  const { db, user, setUser, reset, exportData, importData, openModal } = useStore(), ask = useAsk(), fileRef = useRef(null), [navOpen, setNavOpen] = useState(false);
  useEffect(() => { setNavOpen(false); }, [page, arg]);
  const key = page === 'class' ? 'classes' : page, menu = menuFor(user);
  const branchId = branchOfManager(user), branch = R.by(db, 'branches', branchId);
  useEffect(() => { if (!menu.includes(key)) location.hash = '#/app/dashboard'; }, [key, menu]);
  if (!menu.includes(key)) return null;
  const Page = page === 'class' ? ClassDetail : PAGES[page] || Dashboard;
  return (
    <div className="min-h-screen md:grid md:grid-cols-[260px_1fr] relative">
      <AmbientAura />
      <ScrollProgress />
      <div className="no-print sticky top-0 z-40 flex items-center justify-between gap-2 border-b border-[#e2eaf6] bg-white px-4 py-3 text-[#132347] md:hidden">
        <a href="#/app/dashboard" className="flex items-center gap-2.5 font-extrabold no-underline"><span className="abc-logo !size-9 !text-base">A</span>ABC English</a>
        <div className="flex items-center gap-2">
          <a
            href="#/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#c6d7fb] bg-[#eef4ff] px-2.5 py-1.5 text-xs font-extrabold text-[#132347] no-underline hover:bg-[#132347] hover:text-white"
          >
            <Icon name="arrow-left" /> Trang giới thiệu
          </a>
          <button type="button" aria-label="Mở menu" aria-expanded={navOpen} onClick={() => setNavOpen(!navOpen)} className="grid size-9 cursor-pointer place-items-center rounded-lg border border-[#dce4f2] bg-[#f5f8ff] text-lg text-[#132347] hover:bg-[#e8f0ff]"><Icon name={navOpen ? 'xmark' : 'bars'} /></button>
        </div>
      </div>
      <aside className={`no-print ${navOpen ? 'flex' : 'hidden'} flex-wrap gap-1 border-r border-[#e2eaf6] bg-white p-4 text-[#4e5f80] md:sticky md:top-0 md:!block md:h-screen md:overflow-auto md:px-4 md:py-5`}>
        <a href="#/app/dashboard" className="flex w-full items-center gap-3 px-2 pb-3.5 text-[#132347] no-underline">
          <span className="abc-logo shrink-0">A</span>
          <span className="leading-tight">
            <b className="font-display block text-[17px] font-extrabold tracking-tight text-[#132347]">ABC English</b>
            <small className="text-[11px] font-semibold tracking-wide text-[#6b7c9c] uppercase">{branch?.name || 'Quản lý đào tạo'}</small>
          </span>
        </a>

        {/* Nút Về trang giới thiệu đặt ngay đầu thanh bên — luôn nhìn thấy mà không cần cuộn */}
        <div className="mb-3 w-full px-1">
          <a
            href="#/"
            className="flex w-full items-center justify-between rounded-xl border border-[#c5d7fb] bg-[#eef4ff] px-3.5 py-2.5 text-xs font-extrabold text-[#132347] no-underline transition hover:border-[#132347] hover:bg-[#132347] hover:text-white"
          >
            <span className="flex items-center gap-2">
              <Icon name="globe" weight="fill" className="text-sm text-[#2b4cb0] group-hover:text-white" />
              <span>Về trang giới thiệu</span>
            </span>
            <Icon name="arrow-left" />
          </a>
        </div>
        <nav className="space-y-1 w-full" aria-label="Menu chính">
          {[["Tổng quan",["dashboard"]],["Tuyển sinh",["leads","students","enrollments","remind"]],["Đào tạo",["classes","timetable","attendance","scores","timekeeping","requests"]],["Tài chính",["payments","finance","reports"]],["Hệ thống",["staff","master","audit"]]].filter(([,keys])=>keys.some(k=>menu.includes(k))).map(([label,keys])=><div key={label} className="mb-3"><p className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-[#8d9cb8]">{label}</p>{keys.filter(k=>menu.includes(k)).map((k) => (
            <a
              key={k}
              href={`#/app/${k}`}
              aria-current={k === key ? 'page' : undefined}
              className={`nav-item flex items-center gap-3 rounded-lg px-3.5 py-2 text-sm ${
                k === key
                  ? 'fintora-nav-active font-bold'
                  : 'border border-transparent font-medium text-[#4e5f80] hover:bg-[#f2f6ff] hover:text-[#132347]'
              }`}
            >
              <Icon name={MENU[k][0]} size="1.2em" weight={k === key ? "fill" : "duotone"} className={k === key ? 'text-[#2b4cb0]' : 'text-[#8494b2]'} />
              <span className="flex-1">{k === 'timetable' && user.role === 'teacher' ? 'Lịch dạy' : MENU[k][1]}</span>
              {k === key && <span className="size-1.5 rounded-full bg-[#3458c4]" />}
            </a>
          ))}</div>)}
        </nav>
        <div className="mt-5 w-full border-t border-[#e8eef9] pt-4 text-[13px]">
          <div className="flex items-center gap-3 rounded-xl border border-[#e2eaf6] bg-[#f6f9ff] p-2.5">
            <i className="grid size-9 place-items-center rounded-lg bg-[#dce8ff] font-extrabold text-[#132347] not-italic">
              {user.name.split(' ').slice(-1)[0][0]}
            </i>
            <div className="min-w-0 flex-1">
              <b className="block truncate text-sm text-[#132347]">{user.name}</b>
              <span className="inline-block text-[11px] font-semibold text-[#6b7c9c]">{branchId ? 'Quản lý cơ sở' : ROLE[user.role]}</span>
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <a href="#/" className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-bold text-[#132347] hover:bg-[#f2f6ff]">
              <Icon name="globe" className="w-4 text-center text-[#3e63c9]" /> Về trang giới thiệu
            </a>
            <a href="#/student" className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#4e5f80] hover:bg-[#f2f6ff] hover:text-[#132347]">
              <Icon name="user-graduate" className="w-4 text-center text-[#7c8ba8]" /> Cổng học viên
            </a>
            <a href="#/app/dashboard" onClick={(e) => { e.preventDefault(); openModal(<ChangePasswordForm />); }} className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#4e5f80] hover:bg-[#f2f6ff] hover:text-[#132347]">
              <Icon name="key" className="w-4 text-center text-[#7c8ba8]" /> Đổi mật khẩu
            </a>
            <a href="#/login" onClick={() => setUser(null)} className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50">
              <Icon name="arrow-right-from-bracket" className="w-4 text-center" /> Đăng xuất
            </a>
            {isSystemManager(user) && (
              <>
                <div className="my-2 border-t border-[#e8eef9]" />
                <a href="#/app/dashboard" data-testid="open-backup" onClick={(e) => { e.preventDefault(); openModal(<BackupCenter />); }} className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#6b7c9c] hover:bg-[#f2f6ff] hover:text-[#132347]">
                  <Icon name="shield-halved" className="w-4 text-center" /> Sao lưu tự động
                </a>
                <a href="#/app/dashboard" onClick={(e) => { e.preventDefault(); exportData(); }} className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#6b7c9c] hover:bg-[#f2f6ff] hover:text-[#132347]">
                  <Icon name="download" className="w-4 text-center" /> Sao lưu dữ liệu (JSON)
                </a>
                <a href="#/app/dashboard" onClick={(e) => { e.preventDefault(); fileRef.current?.click(); }} className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#6b7c9c] hover:bg-[#f2f6ff] hover:text-[#132347]">
                  <Icon name="upload" className="w-4 text-center" /> Nạp bản sao lưu
                </a>
                <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) ask({ title: 'Nạp bản sao lưu?', message: 'Toàn bộ dữ liệu hiện tại sẽ được thay bằng nội dung tệp sao lưu.', ok: 'Nạp', danger: true, onConfirm: () => importData(f) }); }} />
                <a href="#/app/dashboard" onClick={(e) => { e.preventDefault(); ask({ title: 'Khôi phục dữ liệu demo?', message: 'Toàn bộ thay đổi bạn đã thực hiện sẽ bị xóa và dữ liệu demo ban đầu được nạp lại.', ok: 'Khôi phục', danger: true, onConfirm: reset }); }} className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50">
                  <Icon name="rotate-left" className="w-4 text-center" /> Khôi phục dữ liệu demo
                </a>
              </>
            )}
          </div>
        </div>
      </aside>
      <main className="work-bg min-w-0 bg-paper px-4 py-6 md:px-8 md:py-7 lg:px-12 md:pb-24">
        <div key={`${page}/${arg}`} className="page-in mx-auto max-w-[1440px]">
          {/* Thanh tiện ích nhanh đầu trang Quản lý: hiển thị vai trò & nút quay về Trang giới thiệu ngay tầm mắt */}
          <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dce6f7] bg-white px-4 py-2.5 shadow-2xs">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#4e5f80]">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#eef4ff] px-2.5 py-1 font-extrabold text-[#132347]">
                <Icon name="users-gear" weight="fill" className="text-[#3e63c9]" />
                <span>{user.name}</span>
              </span>
              <span>·</span>
              <span>{branchId ? `Quản lý cơ sở (${branch?.name || 'Chưa gán'})` : ROLE[user.role]}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href="#/"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#132347]/20 bg-[#f4f7fe] px-3 py-1.5 text-xs font-extrabold text-[#132347] no-underline transition hover:border-[#132347] hover:bg-[#132347] hover:text-white"
              >
                <Icon name="arrow-left" />
                <span>Về trang giới thiệu</span>
              </a>
              <a
                href="#/student"
                className="hidden items-center gap-1.5 rounded-lg border border-[#dce4f2] bg-white px-3 py-1.5 text-xs font-bold text-[#4e5f80] no-underline transition hover:border-[#132347] hover:text-[#132347] sm:inline-flex"
              >
                <Icon name="user-graduate" />
                <span>Cổng Học Viên</span>
              </a>
              <a
                href="#/login"
                onClick={() => setUser(null)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 no-underline transition hover:bg-rose-600 hover:text-white"
              >
                <Icon name="arrow-right-from-bracket" />
                <span>Đăng xuất</span>
              </a>
            </div>
          </div>

          {R.readOnly(user) && <p className="no-print mb-4 flex items-center gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm font-semibold text-sky-800"><Icon name="eye" /> Chế độ chỉ xem: bạn xem được mọi số liệu nhưng không thay đổi được dữ liệu.</p>}
          <Page id={arg} />
        </div>
      </main>
    </div>
  );
}

function Router() {
  const { user } = useStore();
  const [a, b, c] = useHash();
  const quickCredential = useRef(null);
  useEffect(() => { window.scrollTo(0, 0); }, [a]);
  if (a === 'student') return <StudentPortal subTab={b} />;
  if (!user) return a === 'login' || a === 'app' ? <Login quickCredential={quickCredential} /> : <Home />;
  if (!a || a === 'home') return <Home />;
  if (a === 'login') return <Login quickCredential={quickCredential} />;
  if (a === 'app') return <Shell page={b || undefined} arg={c} />;
  return <Shell />;
}

/* Chặn lỗi hiển thị */
class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(e) { console.error(e); }
  canRecover = () => {
    try {
      const id = sessionStorage.getItem('abc_center_user_react');
      const db = JSON.parse(localStorage.getItem('abc_center_db_react_v1') || '{}');
      return isSystemManager(db.users?.find((u) => u.id === id));
    } catch { return false; }
  };
  download = () => {
    if (!this.canRecover()) return;
    const raw = localStorage.getItem('abc_center_db_react_v1') || '{}', a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' })); a.download = 'abc-english-du-lieu-hien-tai.json'; a.click();
  };
  restore = () => {
    if (!this.canRecover()) return;
    const K = 'abc_center_db_react_v1', raw = localStorage.getItem(K);
    if (raw) localStorage.setItem(K + '_backup_' + Date.now(), raw);
    localStorage.removeItem(K); location.hash = '#/'; location.reload();
  };
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center bg-[#f4f7fe] p-6">
        <div className="max-w-lg rounded-2xl border border-[#e2eaf6] bg-white p-8 shadow-soft">
          <h1 className="flex items-center gap-2 text-xl font-bold text-rose-700"><Icon name="triangle-exclamation" /> Ứng dụng gặp lỗi khi hiển thị</h1>
          <p className="mt-2 text-sm text-[#4e5f80]">Hãy tải lại trang. Nếu lỗi vẫn còn, liên hệ quản lý toàn hệ thống.</p>
          <pre className="mt-3 max-h-32 overflow-auto rounded-xl border border-[#e2eaf6] bg-[#f6f9ff] p-3 text-xs whitespace-pre-wrap text-[#132347]">{String(this.state.error.message || this.state.error)}</pre>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button className="cursor-pointer rounded-lg border border-[#2b4cb0] bg-[#3458c4] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2a49aa]" onClick={() => location.reload()}>Tải lại trang</button>
            {this.canRecover() && <>
              <button className="cursor-pointer rounded-lg border border-[#d6e1f4] bg-white px-4 py-2 text-sm font-semibold text-[#132347] hover:bg-[#f0f5ff]" onClick={this.download}>Tải dữ liệu hiện tại</button>
              <button className="cursor-pointer rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100" onClick={() => confirm('Nạp lại dữ liệu demo? Bản dữ liệu hiện tại được sao lưu trong trình duyệt.') && this.restore()}>Nạp lại dữ liệu demo</button>
            </>}
          </div>
        </div>
      </div>
    );
  }
}

export default function App() { return <ErrorBoundary><StoreProvider><Router /></StoreProvider></ErrorBoundary>; }
