import { useState } from 'react'
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Flame,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  XCircle,
  Zap,
} from 'lucide-react'
import { BUNK_EXCUSES } from '../data/defaults'
import type {
  CalendarException,
  StudentProfile,
  Subject,
  TimetableSlot,
  Weekday,
} from '../types/bunkmate'
import { analyzeAttendance, calculatePercentage } from '../utils/attendanceMath'

interface DashboardProps {
  profile: StudentProfile
  subjects: Subject[]
  timetable: TimetableSlot[]
  exceptions: CalendarException[]
  getRemaining: (s: Subject) => number
  onLogClass: (subjectId: string, action: 'attend' | 'bunk' | 'cancel') => void
  onAddSubject: (sub: Omit<Subject, 'id'>) => void
  onDeleteSubject: (id: string) => void
  onOpenInSimulator: (subjectId: string) => void
}

const COLOR_SWATCHES = ['#8b5cf6', '#06b6d4', '#10b981', '#f43f5e', '#f59e0b', '#ec4899', '#3b82f6']

export function Dashboard({
  profile,
  subjects,
  timetable,
  getRemaining,
  onLogClass,
  onAddSubject,
  onDeleteSubject,
  onOpenInSimulator,
}: DashboardProps) {
  const [showAddModal, setShowAddModal] = useState(false)
  const [excuseIdx, setExcuseIdx] = useState(0)
  const [copiedExcuse, setCopiedExcuse] = useState(false)
  const [form, setForm] = useState({
    code: '',
    name: '',
    faculty: '',
    attended: 18,
    conducted: 20,
    manualRemaining: 10,
    targetPct: 75,
    color: '#8b5cf6',
  })

  // Aggregate overall stats
  const totalAttended = subjects.reduce((a, s) => a + s.attended, 0)
  const totalConducted = subjects.reduce((a, s) => a + s.conducted, 0)
  const totalRemaining = subjects.reduce((a, s) => a + getRemaining(s), 0)
  const overallPct = calculatePercentage(totalAttended, totalConducted)
  const overallAnalysis = analyzeAttendance(totalAttended, totalConducted, totalRemaining, 75)

  const subjectsAtRisk = subjects.filter((s) => {
    const a = analyzeAttendance(s.attended, s.conducted, getRemaining(s), s.targetPct)
    return !a.isEligible || a.safeSkipsNow === 0
  })

  // Days until semester end
  const daysLeft = Math.max(
    0,
    Math.ceil(
      (new Date(profile.semesterEnd + 'T00:00:00').getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    )
  )

  // Today's weekday slots
  const dayNames: (Weekday | null)[] = [null, 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const todayWd = dayNames[new Date().getDay()] || 'Fri'
  const todaySlots = timetable.filter((t) => t.day === todayWd)

  // SVG Gauge math
  const radius = 64
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (Math.min(100, overallPct) / 100) * circumference

  const handleCopyExcuse = () => {
    navigator.clipboard?.writeText(BUNK_EXCUSES[excuseIdx].text)
    setCopiedExcuse(true)
    setTimeout(() => setCopiedExcuse(false), 1800)
  }

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return
    const cond = Math.max(0, Number(form.conducted) || 0)
    const att = Math.min(cond, Math.max(0, Number(form.attended) || 0))
    onAddSubject({
      code: form.code.trim() || 'SUB101',
      name: form.name.trim(),
      faculty: form.faculty.trim() || 'TBA',
      attended: att,
      conducted: cond,
      manualRemaining: Math.max(0, Number(form.manualRemaining) || 0),
      targetPct: Math.min(99, Math.max(50, Number(form.targetPct) || 75)),
      color: form.color,
      useTimetableRemaining: false,
    })
    setForm({
      code: '',
      name: '',
      faculty: '',
      attended: 18,
      conducted: 20,
      manualRemaining: 10,
      targetPct: 75,
      color: COLOR_SWATCHES[(subjects.length + 1) % COLOR_SWATCHES.length],
    })
    setShowAddModal(false)
  }

  return (
    <div className="space-y-6">
      {/* HERO BENTO ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Overall Attendance Ring & Vibe Card */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[var(--accent-1)]/15 blur-3xl pointer-events-none" />
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest px-2.5 py-1 rounded-full bg-white/6 border border-white/10 text-slate-300">
                <Sparkles className="h-3 w-3 text-[var(--accent-2)]" />
                {profile.semester}
              </span>
              <h1 className="font-display text-2xl sm:text-3xl font-bold mt-3 leading-tight">
                Hey {profile.name.split(' ')[0]},{' '}
                <span className="accent-gradient-text">stay un-debarred.</span>
              </h1>
            </div>
            <div
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap ${
                overallAnalysis.status === 'safe'
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : overallAnalysis.status === 'edge'
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              }`}
            >
              {overallAnalysis.vibeEmoji} {overallAnalysis.vibeBadge}
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center gap-6">
            {/* Animated 4K Radial Gauge */}
            <div className="relative h-40 w-40 shrink-0 flex items-center justify-center">
              <svg className="h-40 w-40 -rotate-90" viewBox="0 0 160 160">
                <defs>
                  <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="var(--accent-1)" />
                    <stop offset="100%" stopColor="var(--accent-2)" />
                  </linearGradient>
                </defs>
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.07)"
                  strokeWidth="12"
                />
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke="url(#ringGrad)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono-num text-3xl font-bold text-white">
                  {overallPct.toFixed(1)}%
                </span>
                <span className="text-[11px] text-slate-400 font-medium mt-0.5">
                  {totalAttended} / {totalConducted} classes
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-3 w-full">
              <div className="rounded-2xl bg-black/35 border border-white/8 p-3.5">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">
                  Verdict Right Now
                </div>
                <div className="mt-1 text-sm font-semibold text-white">
                  {overallAnalysis.isEligible
                    ? overallAnalysis.safeSkipsNow > 0
                      ? `You can safely bunk ${overallAnalysis.safeSkipsNow} upcoming class(es) overall.`
                      : `Zero buffer — attend your next class to stay ≥ 75%.`
                    : `Attend ${overallAnalysis.classesToRecover} consecutive classes to recover 75%.`}
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                <span>75% Eligibility Cut-off</span>
                <span className="font-mono-num text-slate-200 font-semibold">
                  {daysLeft} days to finals
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: 4 Distinct KPI Bento Tiles */}
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-2 gap-4">
          {/* Tile 1: Safe Skips Now */}
          <div className="glass-card glass-card-hover rounded-3xl p-5 flex flex-col justify-between border-t-2 border-t-emerald-400/60">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Safe Skips Now
              </span>
              <div className="h-9 w-9 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <div className="font-mono-num text-4xl font-bold text-emerald-300">
                {overallAnalysis.safeSkipsNow}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Whole classes you can skip immediately without dropping &lt; 75%
              </p>
            </div>
          </div>

          {/* Tile 2: Semester Buffer */}
          <div className="glass-card glass-card-hover rounded-3xl p-5 flex flex-col justify-between border-t-2 border-t-cyan-400/60">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Semester Buffer
              </span>
              <div className="h-9 w-9 rounded-xl bg-cyan-500/15 flex items-center justify-center text-cyan-400">
                <CalendarClock className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <div className="font-mono-num text-4xl font-bold text-cyan-300">
                {overallAnalysis.safeSkipsSemester}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Total skips across {totalRemaining} remaining scheduled classes
              </p>
            </div>
          </div>

          {/* Tile 3: Subjects Needing Lock-In */}
          <div className="glass-card glass-card-hover rounded-3xl p-5 flex flex-col justify-between border-t-2 border-t-rose-400/60">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Watchlist / Risk
              </span>
              <div className="h-9 w-9 rounded-xl bg-rose-500/15 flex items-center justify-center text-rose-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <div className="font-mono-num text-4xl font-bold text-rose-300">
                {subjectsAtRisk.length}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {subjectsAtRisk.length === 0
                  ? 'All subjects have positive buffer ✨'
                  : `${subjectsAtRisk.map((s) => s.code).join(', ')} need attention`}
              </p>
            </div>
          </div>

          {/* Tile 4: Gen Z Excuse Generator */}
          <div className="glass-card glass-card-hover rounded-3xl p-5 flex flex-col justify-between border-t-2 border-t-violet-400/60">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-violet-400" />
                Excuse Engine
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300 font-semibold">
                {BUNK_EXCUSES[excuseIdx].tag}
              </span>
            </div>
            <p className="text-xs text-slate-200 italic mt-2 line-clamp-2">
              {BUNK_EXCUSES[excuseIdx].text}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={() => setExcuseIdx((i) => (i + 1) % BUNK_EXCUSES.length)}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-white/6 hover:bg-white/12 text-xs font-semibold text-slate-200 cursor-pointer transition"
              >
                <RefreshCw className="h-3 w-3" /> Spin
              </button>
              <button
                onClick={handleCopyExcuse}
                className="flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 text-xs font-semibold text-violet-200 cursor-pointer transition"
              >
                {copiedExcuse ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedExcuse ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* TODAY'S QUICK LOG STRIP */}
      <div className="glass-card rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <Flame className="h-4 w-4 text-[var(--accent-1)]" />
            <h2 className="font-display text-base font-bold text-white">
              Quick Check-In · {todayWd} Schedule
            </h2>
            <span className="text-xs text-slate-400">One tap updates exact math & alerts</span>
          </div>
        </div>
        {todaySlots.length === 0 ? (
          <p className="text-xs text-slate-400">
            No classes scheduled for {todayWd} — enjoy the free day!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {todaySlots.map((slot) => {
              const sub = subjects.find((s) => s.id === slot.subjectId)
              if (!sub) return null
              return (
                <div
                  key={slot.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-black/35 border border-white/8 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: sub.color }}
                      />
                      <span className="text-xs font-mono-num text-slate-400">{slot.slotLabel}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/8 text-slate-300 font-mono-num">
                        ×{slot.classesCount}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-white truncate mt-0.5">
                      {sub.name}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => onLogClass(sub.id, 'attend')}
                      title="Mark Attended"
                      className="p-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/25 cursor-pointer transition"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => onLogClass(sub.id, 'bunk')}
                      title="Mark Bunked"
                      className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 border border-rose-500/25 cursor-pointer transition"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* SUBJECTS GRID */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">Your Subjects</h2>
            <p className="text-xs text-slate-400">
              Individual exact integer calculations · zero-crash · auto-synced with timetable
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="accent-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Subject
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {subjects.map((sub) => {
            const remaining = getRemaining(sub)
            const a = analyzeAttendance(sub.attended, sub.conducted, remaining, sub.targetPct)
            const statusStyle =
              a.status === 'safe'
                ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30'
                : a.status === 'edge'
                ? 'text-amber-300 bg-amber-500/15 border-amber-500/30'
                : 'text-rose-300 bg-rose-500/15 border-rose-500/30'

            return (
              <div
                key={sub.id}
                className="glass-card glass-card-hover rounded-3xl p-5 flex flex-col justify-between relative overflow-hidden"
              >
                {/* Distinct subject neon bar */}
                <div
                  className="absolute top-0 left-0 right-0 h-1"
                  style={{ backgroundColor: sub.color }}
                />

                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="text-[11px] font-mono-num font-bold px-2 py-0.5 rounded-md border"
                          style={{
                            color: sub.color,
                            borderColor: `${sub.color}44`,
                            backgroundColor: `${sub.color}18`,
                          }}
                        >
                          {sub.code}
                        </span>
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${statusStyle}`}>
                          {a.vibeEmoji} {a.vibeBadge}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-white mt-2.5 leading-snug">
                        {sub.name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">{sub.faculty}</p>
                    </div>

                    <button
                      onClick={() => onDeleteSubject(sub.id)}
                      title="Remove Subject"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Progress & Percentage */}
                  <div className="mt-4">
                    <div className="flex items-baseline justify-between">
                      <span className="font-mono-num text-2xl font-bold text-white">
                        {a.percentage.toFixed(2)}%
                      </span>
                      <span className="font-mono-num text-xs text-slate-400">
                        {sub.attended}/{sub.conducted} held · {remaining} left
                      </span>
                    </div>
                    <div className="relative h-2.5 rounded-full bg-white/8 mt-2 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, a.percentage)}%`,
                          backgroundColor: sub.color,
                        }}
                      />
                      {/* Target threshold tick */}
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-white/80"
                        style={{ left: `${sub.targetPct}%` }}
                        title={`Target: ${sub.targetPct}%`}
                      />
                    </div>
                  </div>

                  {/* Exact Safe Skip / Recovery Chips */}
                  <div className="grid grid-cols-2 gap-2.5 mt-4">
                    <div className="rounded-xl bg-black/35 border border-white/8 p-2.5">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Can I Skip?
                      </div>
                      <div className="font-mono-num text-sm font-bold text-emerald-300 mt-0.5">
                        {a.safeSkipsNow} now · {a.safeSkipsSemester} sem
                      </div>
                    </div>
                    <div className="rounded-xl bg-black/35 border border-white/8 p-2.5">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Can I Fix It?
                      </div>
                      <div
                        className={`font-mono-num text-sm font-bold mt-0.5 ${
                          a.classesToRecover === 0
                            ? 'text-cyan-300'
                            : a.canRecover
                            ? 'text-amber-300'
                            : 'text-rose-400'
                        }`}
                      >
                        {a.classesToRecover === 0
                          ? 'Eligible ✓'
                          : a.canRecover
                          ? `Attend ${a.classesToRecover} in a row`
                          : `Impossible (${a.classesToRecover} req)`}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-4 pt-3 border-t border-white/8 flex items-center gap-2">
                  <button
                    onClick={() => onLogClass(sub.id, 'attend')}
                    className="flex-1 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/25 text-xs font-bold cursor-pointer transition"
                  >
                    + Present
                  </button>
                  <button
                    onClick={() => onLogClass(sub.id, 'bunk')}
                    className="flex-1 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/25 text-xs font-bold cursor-pointer transition"
                  >
                    + Bunk
                  </button>
                  <button
                    onClick={() => onOpenInSimulator(sub.id)}
                    className="px-3 py-2 rounded-xl bg-white/6 hover:bg-white/14 text-slate-200 border border-white/10 text-xs font-semibold cursor-pointer transition"
                  >
                    Sim →
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* ADD SUBJECT MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-card rounded-3xl max-w-md w-full p-6 border border-white/15">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-white">Add New Subject</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400 font-semibold">Code</label>
                  <input
                    type="text"
                    placeholder="CSC208B"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    className="mt-1 w-full rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-sm text-white focus:border-[var(--accent-1)] outline-none"
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-[11px] text-slate-400 font-semibold">Subject Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Operating Systems"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="mt-1 w-full rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-sm text-white focus:border-[var(--accent-1)] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 font-semibold">Faculty</label>
                <input
                  type="text"
                  placeholder="Prof. Name"
                  value={form.faculty}
                  onChange={(e) => setForm({ ...form, faculty: e.target.value })}
                  className="mt-1 w-full rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-sm text-white focus:border-[var(--accent-1)] outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] text-slate-400 font-semibold">Attended</label>
                  <input
                    type="number"
                    min={0}
                    value={form.attended}
                    onChange={(e) => setForm({ ...form, attended: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-sm font-mono-num text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 font-semibold">Conducted</label>
                  <input
                    type="number"
                    min={0}
                    value={form.conducted}
                    onChange={(e) => setForm({ ...form, conducted: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-sm font-mono-num text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-400 font-semibold">Remaining</label>
                  <input
                    type="number"
                    min={0}
                    value={form.manualRemaining}
                    onChange={(e) => setForm({ ...form, manualRemaining: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-sm font-mono-num text-white outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="text-[11px] text-slate-400 font-semibold">Accent Color</label>
                <div className="flex items-center gap-2">
                  {COLOR_SWATCHES.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setForm({ ...form, color: c })}
                      className={`h-6 w-6 rounded-full cursor-pointer transition-transform ${
                        form.color === c ? 'scale-125 ring-2 ring-white' : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="accent-btn w-full py-2.5 rounded-xl text-sm mt-2 cursor-pointer"
              >
                Add to BunkMate
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
