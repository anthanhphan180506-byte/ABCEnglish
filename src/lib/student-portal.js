import { R, U, CFG, fail } from './rules.js';

export const normStudentPhone = (value) => {
  const digits = String(value || '').replace(/[^\d]/g, '');
  if (/^84\d{9,10}$/.test(digits)) return '0' + digits.slice(2);
  if (/^[1-9]\d{8}$/.test(digits)) return '0' + digits;
  return digits;
};

export function demoStudents(db) {
  const picks = [
    ['HV0001', 'Đang học · Đã đóng đủ phí'],
    ['HV0011', 'Đang học 2 lớp · Còn học phí chờ đóng'],
    ['HV0018', 'Mới giữ chỗ · Chờ đóng học phí'],
  ];
  return picks
    .map(([code, hint]) => {
      const st = (db.students || []).find((s) => s.status === 'Hoạt động' && String(s.code || '').toUpperCase() === code);
      return st ? { id: st.id, code: st.code, name: st.name, phone: st.phone, hasCustomPw: !!st.portalPw, hint } : null;
    })
    .filter(Boolean);
}

export function authenticateStudent(db, identifier, password) {
  const raw = String(identifier || '').trim();
  const pw = String(password || '');
  if (!raw || !pw) fail('Vui lòng nhập số điện thoại (hoặc mã học viên) và mật khẩu.');
  const codeKey = raw.toLowerCase();
  const phoneKey = normStudentPhone(raw);
  const candidates = (db.students || []).filter(
    (s) => s.status === 'Hoạt động' && (String(s.code || '').trim().toLowerCase() === codeKey || (phoneKey.length >= 9 && normStudentPhone(s.phone) === phoneKey)),
  );
  if (!candidates.length) fail('Không tìm thấy hồ sơ học viên với số điện thoại hoặc mã HV này.');
  const match = candidates.find((s) => (s.portalPw ? s.portalPw === pw : pw === '123456'));
  if (!match) fail('Mật khẩu chưa chính xác. (Học viên mẫu dùng mật khẩu mặc định 123456).');
  return match;
}

export function registerAndEnrollStudent(db, raw) {
  const name = String(raw?.name || '').trim();
  const phone = normStudentPhone(raw?.phone);
  const password = String(raw?.password || '').trim();
  const email = String(raw?.email || '').trim();
  const dob = String(raw?.dob || '').trim() || '2005-01-01';
  if (name.length < 2) fail('Vui lòng nhập họ và tên học viên (tối thiểu 2 ký tự).');
  if (!/^0\d{9,10}$/.test(phone)) fail('Số điện thoại chưa đúng định dạng (ví dụ 0912345678).');
  if (password.length < 4) fail('Mật khẩu tra cứu cần tối thiểu 4 ký tự.');
  if (email && !/^\S+@\S+\.\S+$/.test(email)) fail('Địa chỉ email chưa hợp lệ.');

  const existing = (db.students || []).find((s) => s.status === 'Hoạt động' && normStudentPhone(s.phone) === phone);
  if (existing) {
    fail(`Số điện thoại này đã có hồ sơ học viên (${existing.code} – ${existing.name}). Vui lòng chuyển sang mục "Đăng nhập học viên" để xem lớp và học phí.`);
  }

  return R.atomic(db, () => {
    const cls = raw?.classId ? R.must(db, 'classes', raw.classId, 'lớp học') : null;
    if (cls && cls.status !== 'Mở đăng ký') fail('Lớp này hiện không còn mở đăng ký trực tuyến. Vui lòng chọn lớp khác.');
    const course = cls ? R.by(db, 'courses', cls.courseId) : raw?.courseId ? R.by(db, 'courses', raw.courseId) : null;
    const branch = cls ? R.by(db, 'branches', cls.branchId) : raw?.branchId ? R.by(db, 'branches', raw.branchId) : db.branches[0] || null;
    const levelMap = ['A1', 'A1', 'A2', 'B1', 'B2'];
    const level = levelMap[course?.level] || 'A1';

    R.saveMaster(db, { id: 'portal', name: 'Cổng học viên', role: 'manager' }, 'students', null, {
      code: '',
      name,
      dob,
      phone,
      email,
      level,
      status: 'Hoạt động',
      ...(branch ? { branchId: branch.id } : {}),
    });
    const student = db.students.at(-1);
    student.portalPw = password;

    const lead = {
      id: U.id('ld'),
      status: 'Đã tạo hồ sơ',
      createdAt: U.today(),
      name,
      phone,
      branch: branch ? branch.name : '',
      branchId: branch ? branch.id : '',
      course: course ? course.name : '',
      courseId: course ? course.id : '',
      ownerId: '',
      source: 'Cổng học viên',
      need: cls ? 'Học thử' : 'Tư vấn lộ trình',
      note: [cls ? `Đăng ký trực tuyến lớp ${cls.code}` : 'Đăng ký tài khoản học viên trực tuyến', String(raw?.note || '').trim()]
        .filter(Boolean)
        .join(' · ')
        .slice(0, 500),
      studentId: student.id,
    };
    db.leads.push(lead);

    const enrollment = cls ? R._enroll(db, student.id, cls.id, { leadId: lead.id }) : null;
    return { student, enrollment };
  });
}

export function enrollExistingStudent(db, studentId, classId) {
  const cls = R.must(db, 'classes', classId, 'lớp học');
  if (cls.status !== 'Mở đăng ký') fail('Lớp này hiện không còn mở đăng ký trực tuyến.');
  return R.atomic(db, () => R._enroll(db, studentId, classId));
}

export function payStudentTuition(db, studentId, enrollmentId, amount) {
  const st = R.must(db, 'students', studentId, 'học viên');
  const e = R.must(db, 'enrollments', enrollmentId, 'đăng ký học');
  if (e.studentId !== studentId) fail('Đăng ký học không thuộc tài khoản của bạn.');
  const cls = R.by(db, 'classes', e.classId);
  if (e.status === 'Chờ đóng phí' && e.fee > 0 && cls?.status === 'Mở đăng ký' && U.addDays(e.createdAt || U.today(), CFG.holdDays) < U.today()) {
    fail('Đăng ký đã quá hạn giữ chỗ. Vui lòng đăng ký lại lớp mới.');
  }
  if (!R.canCollect(e)) fail('Đăng ký này hiện không cần đóng thêm học phí.');
  const amt = Math.round(Number(amount));
  const due = R.due(db, e);
  if (!Number.isFinite(amt) || amt <= 0) fail('Số tiền thanh toán phải lớn hơn 0.');
  if (amt > due) fail(`Số tiền vượt quá khoản còn phải đóng (${U.vnd(due)}).`);
  return R.atomic(db, () => R._pay(db, e, amt, 'Chuyển khoản', 'Thu', 'Thanh toán trực tuyến qua Cổng học viên', st.name));
}

export function buildStudentPortalView(db, studentId) {
  const st = (db.students || []).find((s) => s.id === studentId && s.status === 'Hoạt động');
  if (!st) return null;
  const today = U.today();
  const madeUpSet = new Set(
    (db.requests || [])
      .filter((r) => r.type === 'makeup' && r.status === 'Đã duyệt' && r.studentId === st.id && r.data?.done)
      .map((r) => `${r.data.enrollmentId}:${r.data.missedSessionId}`),
  );

  const enrollments = (db.enrollments || [])
    .filter((e) => e.studentId === st.id)
    .slice()
    .reverse()
    .map((e) => {
      const cls = R.by(db, 'classes', e.classId) || {};
      const course = R.by(db, 'courses', cls.courseId) || {};
      const branch = R.by(db, 'branches', cls.branchId) || {};
      const room = R.by(db, 'rooms', cls.roomId) || {};
      const teacher = R.by(db, 'teachers', cls.teacherId) || {};
      const term = R.by(db, 'terms', cls.termId) || {};
      const sessions = R.sessions(db, cls.id).map((s) => {
        const att = (db.attendance || []).find((a) => a.sessionId === s.id && a.enrollmentId === e.id && !a.makeupReq);
        const madeUp = !!(att && R.isAbsent(att.status) && madeUpSet.has(`${e.id}:${s.id}`));
        const sRoom = R.by(db, 'rooms', s.roomId) || room;
        return {
          id: s.id,
          no: s.no,
          date: s.date,
          start: s.start,
          end: s.end,
          held: !!s.held,
          roomName: sRoom?.name || '',
          status: att?.status || '',
          madeUp,
          hw: att?.hw ?? null,
        };
      });
      const heldCount = sessions.filter((s) => s.held).length;
      const myHeld = R.heldFor(db, e);
      const presentCount = sessions.filter((s) => R.isPresent(s.status) || s.madeUp).length;
      const absentCount = sessions.filter((s) => R.isAbsent(s.status) && !s.madeUp).length;
      const hwScores = sessions.filter((s) => s.hw !== null).map((s) => s.hw);
      const paid = R.paid(db, e.id);
      const fee = R.feeToCollect(e);
      const due = R.due(db, e);
      const minConfirmFee = Math.ceil(e.fee * CFG.minPaidPct);
      const minConfirmRemaining = Math.max(0, minConfirmFee - paid);
      const holdDeadline = e.status === 'Chờ đóng phí' && cls.status === 'Mở đăng ký' ? U.addDays(e.createdAt || today, CFG.holdDays) : '';
      return {
        id: e.id,
        status: e.status,
        createdAt: e.createdAt,
        confirmedAt: e.confirmedAt || '',
        cancelNote: e.cancelNote || '',
        cls: {
          id: cls.id,
          code: cls.code || '',
          status: cls.status || '',
          schedule: R.scheduleText(cls),
          startDate: cls.startDate || '',
          endDate: cls.endDate || '',
        },
        course: {
          id: course.id,
          code: course.code || '',
          name: course.name || '',
          sessions: course.sessions || sessions.length,
          fee: course.fee || e.fee,
          desc: course.desc || '',
        },
        branch: { id: branch.id, name: branch.name || '', address: branch.address || '', phone: branch.phone || '' },
        roomName: room.name || '',
        teacher: { name: teacher.name || 'Đang phân công', specialty: teacher.specialty || '', ielts: teacher.ielts || '', degree: teacher.degree || '' },
        termName: term.name || '',
        listFee: e.listFee || e.fee,
        discount: e.discount || null,
        fee,
        paid,
        due,
        canCollect: R.canCollect(e),
        minConfirmFee,
        minConfirmRemaining,
        holdDeadline,
        plan: R.planStatus(db, e, today),
        sessions,
        totalSessions: sessions.length || course.sessions || 0,
        heldCount,
        presentCount,
        absentCount,
        attendanceRate: myHeld ? Math.min(100, Math.round((presentCount / myHeld) * 100)) : null,
        hwAvg: hwScores.length ? Math.round((hwScores.reduce((a, b) => a + b, 0) / hwScores.length) * 100) / 100 : null,
        entryScore: e.entryScore ?? null,
        finalScore: e.finalScore ?? null,
        remark: e.remark || null,
      };
    });

  const payments = (db.payments || [])
    .filter((p) => p.studentId === st.id)
    .slice()
    .reverse()
    .map((p) => {
      const en = R.by(db, 'enrollments', p.enrollmentId) || {};
      const cls = R.by(db, 'classes', en.classId) || {};
      const co = R.by(db, 'courses', cls.courseId) || {};
      return {
        id: p.id,
        no: p.no,
        date: p.date,
        amount: p.amount,
        method: p.method,
        type: p.type,
        note: p.note || '',
        voided: !!p.voided,
        voidReason: p.voidReason || '',
        classCode: cls.code || '',
        courseName: co.name || '',
      };
    });

  const openClasses = (db.classes || [])
    .filter((c) => c.status === 'Mở đăng ký')
    .map((c) => {
      const course = R.by(db, 'courses', c.courseId) || {};
      const branch = R.by(db, 'branches', c.branchId) || {};
      const teacher = R.by(db, 'teachers', c.teacherId) || {};
      const room = R.by(db, 'rooms', c.roomId) || {};
      const liveCount = R.live(db, c.id).length;
      const maxStudents = R.classMax(c);
      const seats = Math.max(0, maxStudents - liveCount);
      const alreadyEnrolled = (db.enrollments || []).some((e) => e.studentId === st.id && e.classId === c.id && R.LIVE.includes(e.status));
      const sameCourseTerm = !alreadyEnrolled && (db.enrollments || []).some((e) => {
        if (e.studentId !== st.id || !R.LIVE.includes(e.status)) return false;
        const other = R.by(db, 'classes', e.classId);
        return other && other.courseId === c.courseId && other.termId === c.termId;
      });
      const conflict = !alreadyEnrolled && !sameCourseTerm ? R.studentConflict(db, st.id, c.id) : sameCourseTerm ? 'Đã đăng ký khóa này trong cùng đợt học.' : null;
      return {
        id: c.id,
        code: c.code,
        courseId: c.courseId,
        courseName: course.name || '',
        courseCode: course.code || '',
        sessions: course.sessions || 24,
        fee: course.fee || 0,
        minConfirmFee: Math.ceil((course.fee || 0) * CFG.minPaidPct),
        branchId: c.branchId,
        branchName: branch.name || '',
        branchAddress: branch.address || '',
        teacherName: teacher.name || 'Đang phân công',
        roomName: room.name || '',
        schedule: R.scheduleText(c),
        startDate: c.startDate || '',
        maxStudents,
        seats,
        alreadyEnrolled,
        conflict,
      };
    });

  const totalFee = enrollments.filter((e) => R.LIVE.includes(e.status) || e.canCollect).reduce((s, e) => s + e.fee, 0);
  const totalPaid = enrollments.filter((e) => R.LIVE.includes(e.status) || e.canCollect).reduce((s, e) => s + e.paid, 0);
  const totalDue = enrollments.filter((e) => e.canCollect).reduce((s, e) => s + e.due, 0);

  return {
    student: {
      id: st.id,
      code: st.code,
      name: st.name,
      dob: st.dob || '',
      phone: st.phone || '',
      email: st.email || '',
      level: st.level || 'A1',
      balance: st.balance || 0,
    },
    summary: {
      activeClasses: enrollments.filter((e) => ['Chờ đóng phí', 'Đã xác nhận'].includes(e.status)).length,
      completedClasses: enrollments.filter((e) => e.status === 'Hoàn thành').length,
      totalFee,
      totalPaid,
      totalDue,
    },
    enrollments,
    payments,
    openClasses,
  };
}
