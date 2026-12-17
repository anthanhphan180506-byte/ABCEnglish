import { useState } from 'react';
import { useStore } from './store.jsx';
import { cx } from './lib/util.js';
import { confetti } from './fx.jsx';
import { Icon } from './icons.jsx';

const V = {
  pri: 'bg-[#3458c4] border border-[#2b4cb0] text-white hover:bg-[#2a49aa]',
  navy: 'fintora-btn',
  ghost: 'bg-white border border-[#d6e1f4] text-[#132347] hover:border-[#9ebbf5] hover:bg-[#f0f5ff]',
  ok: 'bg-[#238380] border border-[#1d6e6b] text-white hover:bg-[#1c6b68]',
  bad: 'bg-rose-600 border border-rose-700 text-white hover:bg-rose-700',
  warn: 'bg-amber-50 border border-amber-300 text-amber-900 hover:bg-amber-100',
  line: 'bg-white border border-[#c6d8f8] text-[#132347] hover:border-[#9bb9f5] hover:bg-[#f4f8ff]',
};
const btnCls = (v, sm, extra) => cx('inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50', sm ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm', V[v || 'pri'], extra);
export const Btn = ({ v, sm, className, type = 'button', ...p }) => <button type={type} {...p} className={btnCls(v, sm, className)} />;
export const LinkBtn = ({ v, sm, className, ...p }) => <a {...p} className={btnCls(v, sm, className)} />;

const BC = {
  'Mở đăng ký': 'blue', 'Đã hủy': 'red', 'Đang học': 'green', 'Chờ đóng phí': 'amber', 'Đã xác nhận': 'green', 'Bảo lưu': 'purple', 'Hoàn thành': 'teal',
  'Chờ xác nhận': 'amber', 'Chờ duyệt': 'amber', 'Đã duyệt': 'green', 'Từ chối': 'red', 'Hoạt động': 'green', 'Ngừng': 'red', 'Đang dạy': 'green', 'Đang làm': 'green', 'Nghỉ': 'red', 'Đang bảo lưu': 'purple',
  'Đã học lại': 'teal', 'Hết hạn': 'red', 'Mới': 'amber', 'Đã liên hệ': 'blue', 'Đã tạo hồ sơ': 'teal', 'Đã ghi danh': 'green',
  'Đã hẹn': 'blue', 'Không đến': 'red', 'Hồ sơ liên cơ sở': 'purple',
  'Có mặt': 'green', 'Đi muộn': 'amber', 'Nghỉ có phép': 'blue', 'Vắng': 'red', 'Học bù': 'purple', 'Đã học': 'green', 'Đủ điều kiện mở': 'green', 'Hôm nay': 'blue',
};
const BCL = {
  gray: 'bg-slate-100 text-slate-700 border border-slate-200/80',
  blue: 'bg-blue-50 text-blue-700 border border-blue-200/80',
  green: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
  amber: 'bg-amber-50 text-amber-800 border border-amber-200/80',
  red: 'bg-rose-50 text-rose-700 border border-rose-200/80',
  purple: 'bg-violet-50 text-violet-700 border border-violet-200/80',
  teal: 'bg-teal-50 text-teal-800 border border-teal-200/80',
};
const PENDING = ['Chờ duyệt', 'Mới', 'Chờ đóng phí', 'Chờ xác nhận'];
export const Badge = ({ t, c }) => (
  <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap', BCL[c || BC[t] || 'gray'])}>
    {PENDING.includes(t) && <i className="size-1.5 rounded-full bg-current" />}
    {t}
  </span>
);

export const Card = ({ className, ...p }) => <div {...p} className={cx('rounded-2xl border border-[#e2eaf6] bg-white p-5 shadow-soft', className)} />;
export const Note = ({ children }) => (
  <div className="mb-4 rounded-xl border border-[#d5e3fc] bg-[#f0f5ff] p-4 text-[13.5px] text-[#364769] flex items-start gap-2.5">
    <Icon name="lightbulb" className="text-[#3e63c9] mt-0.5 text-base flex-shrink-0" />
    <div className="flex-1 leading-relaxed">{children}</div>
  </div>
);
export const Empty = ({ children }) => <div className="p-8 text-center text-slate-400 font-medium">{children}</div>;
export const H3 = ({ children }) => <h3 className="font-display mb-3 text-lg font-bold text-[#132347] flex items-center gap-2">{children}</h3>;
export const Bar = ({ v, max, c }) => (
  <div className="h-2 min-w-[90px] overflow-hidden rounded-full bg-[#edf3ff] border border-[#dce7fb]">
    <i className={cx('block h-full rounded-full', c || 'bg-[#3e63c9]')} style={{ width: `${Math.min(100, max ? (v / max) * 100 : 0)}%` }} />
  </div>
);
export const Meter = ({ v, min }) => <Bar v={v} max={min} c={v >= min ? 'bg-teal-500' : 'bg-amber-400'} />;

export function Table({ head, rows, right = [] }) {
  return (
    <div className="table-card mb-5 overflow-hidden rounded-2xl border border-[#e2eaf6] bg-white shadow-soft">
      <div className="overflow-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-[#f5f8ff] border-b border-[#e4ecf8]">
              {head.map((h, i) => (
                <th key={i} className={cx('px-4 py-3 text-xs font-bold tracking-wider whitespace-nowrap text-[#6b7c9c] uppercase', right.includes(i) ? 'text-right' : 'text-left')}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#edf2fa] [&_td]:px-4 [&_td]:py-3 [&_td]:align-middle [&_td:first-child]:whitespace-nowrap [&_tr:hover]:bg-[#f6f9ff]">
            {rows.length ? rows : <tr><td colSpan={head.length}><Empty>Chưa có dữ liệu.</Empty></td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export const INP = 'w-full rounded-lg border border-[#d4dff2] bg-white px-3.5 py-2.5 text-sm font-medium text-[#132347] placeholder:text-[#98a6c0] focus:border-[#3458c4] focus:ring-3 focus:ring-[#dce8ff] focus:outline-none';
export const Fld = ({ label, children }) => <label className="mb-3 flex flex-col gap-1.5 text-[13.5px] font-semibold text-slate-600"><span>{label}</span>{children}</label>;
export const In = ({ className, ...p }) => <input {...p} className={cx(INP, className)} />;
export const Area = ({ className, ...p }) => <textarea rows={3} {...p} className={cx(INP, className)} />;
export const Sel = ({ options, ph, className, ...p }) => (
  <select {...p} className={cx(INP, className)}>
    {ph !== undefined && <option value="">{ph}</option>}
    {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
  </select>
);
export const Filter = ({ className, ...p }) => <Sel {...p} className={cx('!w-auto min-w-[160px]', className)} />;

/* Hộp thoại xác nhận */
export function Confirm({ title, message, ok = 'Xác nhận', danger, onConfirm }) {
  const { closeModal } = useStore();
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#132347]/35 p-4" onMouseDown={(e) => e.target === e.currentTarget && closeModal()}>
      <div role="alertdialog" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-[#e2eaf6]">
        <div className={cx('mb-3.5 grid size-12 place-items-center rounded-2xl text-xl shadow-inner', danger ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-blue-50 text-blue-600 border border-blue-100')}>
          {danger ? <Icon name="triangle-exclamation" /> : <Icon name="circle-question" />}
        </div>
        <h3 className="text-xl font-extrabold text-slate-900">{title}</h3>
        {message && <p className="mt-2 text-slate-600 leading-relaxed text-sm">{message}</p>}
        <div className="mt-6 flex justify-end gap-2.5">
          <Btn v="ghost" onClick={closeModal}>Hủy</Btn>
          <Btn autoFocus v={danger ? 'bad' : 'pri'} onClick={() => { closeModal(); onConfirm(); }}>{ok}</Btn>
        </div>
      </div>
    </div>
  );
}

export const useAsk = () => { const { openModal } = useStore(); return (o) => openModal(<Confirm {...o} />); };

/* Hộp thoại có biểu mẫu */
export function Form({ title, children, onSubmit, ok = 'Lưu', lg, confirm, celebrate, onDone, commitOpts }) {
  const { closeModal, commit, toast } = useStore();
  const [err, setErr] = useState(''), [asking, setAsking] = useState(false);
  const submit = (e) => {
    e.preventDefault(); if (!onSubmit) return;
    if (confirm && !asking) { setErr(''); setAsking(true); return; }
    try {
      const msg = onSubmit(new FormData(e.target));
      if (commit(msg || title, commitOpts)) {
        closeModal();
        toast(msg || 'Đã lưu', 'ok');
        if (celebrate) confetti();
        if (onDone) onDone();
      } else {
        setAsking(false);
      }
    } catch (x) {
      setErr(x.message);
      setAsking(false);
    }
  };
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#132347]/35 p-4" onMouseDown={(e) => e.target === e.currentTarget && closeModal()}>
      <div className={cx('flex max-h-[92vh] w-full flex-col rounded-2xl bg-white shadow-xl border border-[#e2eaf6] overflow-hidden', lg ? 'max-w-4xl' : 'max-w-xl')}>
        <div className="flex items-center justify-between border-b border-[#e8eef9] bg-[#f6f9ff] px-6 py-4">
          <h3 className="text-lg font-bold text-[#132347]">{title}</h3>
          <button type="button" aria-label="Đóng" onClick={closeModal} className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-[#e8f0ff] hover:text-[#132347] cursor-pointer text-xl">
            ×
          </button>
        </div>
        <form onSubmit={submit} className="flex min-h-0 flex-col">
          <div className="overflow-auto px-6 py-5">{children}</div>
          {err && <div className="px-6 pb-3 font-semibold whitespace-pre-wrap text-rose-600 text-sm bg-rose-50/70 py-2 mx-6 mb-3 rounded-xl border border-rose-200 flex items-center gap-2"><Icon name="triangle-exclamation" />{err}</div>}
          {asking ? (
            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-amber-200 bg-amber-50 px-6 py-4">
              <span className="mr-auto font-semibold text-amber-900 text-sm flex items-center gap-1.5"><Icon name="triangle-exclamation" className="text-amber-600" />{confirm}</span>
              <Btn v="ghost" onClick={() => setAsking(false)}>Quay lại</Btn>
              <Btn type="submit" autoFocus>Xác nhận</Btn>
            </div>
          ) : (
            <div className="flex justify-end gap-2.5 border-t border-[#e8eef9] bg-[#f8faff] px-6 py-4">
              <Btn v="ghost" onClick={closeModal}>{onSubmit ? 'Hủy' : 'Đóng'}</Btn>
              {onSubmit && <Btn type="submit">{ok}</Btn>}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

export const Row2 = ({ children }) => <div className="grid gap-x-4 sm:grid-cols-2">{children}</div>;

export const PAGE_SIZE = 15;
export function paginate(list, page, setPage, size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(list.length / size)), cur = Math.min(page, pages);
  const pager = (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
      <span>{list.length} bản ghi · trang {cur}/{pages}</span>
      <div className="flex gap-1.5">
        <Btn v="ghost" sm disabled={cur <= 1} onClick={() => setPage(cur - 1)}>‹ Trước</Btn>
        <Btn v="ghost" sm disabled={cur >= pages} onClick={() => setPage(cur + 1)}>Sau ›</Btn>
      </div>
    </div>
  );
  return { rows: list.slice((cur - 1) * size, cur * size), pager };
}
