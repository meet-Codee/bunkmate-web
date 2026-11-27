import { useState } from 'react'
import { CalendarDays, CalendarOff, Plus, Trash2, Zap } from 'lucide-react'
import type {
  CalendarException,
  StudentProfile,
  Subject,
  TimetableSlot,
  Weekday,
} from '../types/bunkmate'

interface TimetableProps {
  profile: StudentProfile
  subjects: Subject[]
  timetable: TimetableSlot[]
  exceptions: CalendarException[]
  getRemaining: (s: Subject) => number
  onUpdateDates: (start: string, end: string) => void
  onAddSlot: (slot: Omit<TimetableSlot, 'id'>) => void
  onDeleteSlot: (id: string) => void
  onAddException: (ex: Omit<CalendarException, 'id'>) => void
  onDeleteException: (id: string) => void
}

const WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function Timetable({
  profile,
  subjects,
  timetable,
  exceptions,
  getRemaining,
  onUpdateDates,
  onAddSlot,
  onDeleteSlot,
  onAddException,
  onDeleteException,
}: TimetableProps) {
  const [slotDay, setSlotDay] = useState<Weekday>('Mon')
  const [slotTime, setSlotTime] = useState('10:00 AM')
  const [slotSubject, setSlotSubject] = useState(subjects[0]?.id || '')
  const [slotCount, setSlotCount] = useState(1)

  const [exDate, setExDate] = useState('2026-12-11')
  const [exType, setExType] = useState<CalendarException['type']>('holiday')
  const [exLabel, setExLabel] = useState('')
  const [exSubject, setExSubject] = useState<string>('')

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault()
    if (!slotSubject) return
    onAddSlot({
      day: slotDay,
      slotLabel: slotTime || '10:00 AM',
      subjectId: slotSubject,
      classesCount: Math.max(1, slotCount),
    })
  }

  const handleAddEx = (e: React.FormEvent) => {
    e.preventDefault()
    if (!exDate || !exLabel.trim()) return
    onAddException({
      date: exDate,
      type: exType,
      label: exLabel.trim(),
      subjectId: exSubject || undefined,
    })
    setExLabel('')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
            <CalendarDays className="h-3 w-3" /> Real Calendar Sync · FR1 &amp; NFR3
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-2 text-white">
            Smart Timetable &amp; Holiday Engine
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Add holidays, strikes, or faculty leaves — remaining classes and every student buffer recalculate instantly.
          </p>
        </div>

        {/* Semester Date Range */}
        <div className="glass-card rounded-2xl px-4 py-3 flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-slate-400">
              Sem Start
            </label>
            <input
              type="date"
              value={profile.semesterStart}
              onChange={(e) => onUpdateDates(e.target.value, profile.semesterEnd)}
              className="bg-transparent text-xs font-mono-num text-white outline-none mt-0.5"
            />
          </div>
          <span className="text-slate-600">→</span>
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-slate-400">
              Sem End (Exams)
            </label>
            <input
              type="date"
              value={profile.semesterEnd}
              onChange={(e) => onUpdateDates(profile.semesterStart, e.target.value)}
              className="bg-transparent text-xs font-mono-num text-white outline-none mt-0.5"
            />
          </div>
        </div>
      </div>

      {/* Live Auto-Recalculated Remaining Strip */}
      <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5 text-amber-400" /> Auto-Planned Remaining:
        </span>
        {subjects.map((s) => (
          <span
            key={s.id}
            className="text-xs font-mono-num px-2.5 py-1 rounded-lg bg-black/40 border border-white/10 text-slate-200 flex items-center gap-1.5"
          >
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
            {s.code}: <strong>{getRemaining(s)}</strong> left
          </span>
        ))}
      </div>

      {/* Weekly Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {WEEKDAYS.map((day) => {
          const daySlots = timetable.filter((t) => t.day === day)
          return (
            <div key={day} className="glass-card rounded-3xl p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-white/8">
                  <span className="font-display text-base font-bold text-white">{day}</span>
                  <span className="text-[11px] font-mono-num text-slate-400">
                    {daySlots.reduce((a, b) => a + b.classesCount, 0)} hrs
                  </span>
                </div>
                <div className="space-y-2">
                  {daySlots.length === 0 ? (
                    <div className="text-xs text-slate-500 py-4 text-center">No classes</div>
                  ) : (
                    daySlots.map((slot) => {
                      const sub = subjects.find((s) => s.id === slot.subjectId)
                      return (
                        <div
                          key={slot.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-black/35 border border-white/8 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: sub?.color || '#8b5cf6' }}
                              />
                              <span className="text-[11px] font-mono-num text-slate-400">
                                {slot.slotLabel}
                              </span>
                              <span className="text-[10px] px-1.5 rounded bg-white/8 text-slate-300 font-mono-num">
                                ×{slot.classesCount}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-white truncate mt-0.5">
                              {sub ? `${sub.code} · ${sub.name}` : 'Unknown'}
                            </div>
                          </div>
                          <button
                            onClick={() => onDeleteSlot(slot.id)}
                            className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Bottom 2 Forms: Add Class Slot + Holidays / Leaves */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Add Slot */}
        <form onSubmit={handleAddSlot} className="glass-card rounded-3xl p-5 space-y-4">
          <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Plus className="h-4 w-4 text-[var(--accent-1)]" /> Add Timetable Slot
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-400 font-semibold">Weekday</label>
              <select
                value={slotDay}
                onChange={(e) => setSlotDay(e.target.value as Weekday)}
                className="mt-1 w-full rounded-xl bg-[#0d101b] border border-white/12 px-3 py-2 text-xs text-white outline-none"
              >
                {WEEKDAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-400 font-semibold">Time Slot</label>
              <input
                type="text"
                value={slotTime}
                onChange={(e) => setSlotTime(e.target.value)}
                className="mt-1 w-full rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 font-semibold">Subject</label>
              <select
                value={slotSubject}
                onChange={(e) => setSlotSubject(e.target.value)}
                className="mt-1 w-full rounded-xl bg-[#0d101b] border border-white/12 px-3 py-2 text-xs text-white outline-none"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-400 font-semibold">Classes / Hours</label>
              <input
                type="number"
                min={1}
                max={4}
                value={slotCount}
                onChange={(e) => setSlotCount(Number(e.target.value))}
                className="mt-1 w-full rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs font-mono-num text-white outline-none"
              />
            </div>
          </div>
          <button type="submit" className="accent-btn w-full py-2.5 rounded-xl text-xs cursor-pointer">
            Add Slot to Weekly Schedule
          </button>
        </form>

        {/* Holidays, Teacher Leaves & Cancelled Classes */}
        <div className="glass-card rounded-3xl p-5 space-y-4">
          <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
            <CalendarOff className="h-4 w-4 text-rose-400" /> Holidays, Teacher Leaves &amp; Cancellations
          </h3>

          <form onSubmit={handleAddEx} className="grid grid-cols-2 gap-3">
            <input
              type="date"
              value={exDate}
              onChange={(e) => setExDate(e.target.value)}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs font-mono-num text-white outline-none"
            />
            <select
              value={exType}
              onChange={(e) => setExType(e.target.value as CalendarException['type'])}
              className="rounded-xl bg-[#0d101b] border border-white/12 px-3 py-2 text-xs text-white outline-none"
            >
              <option value="holiday">College Holiday</option>
              <option value="teacher-leave">Teacher Leave</option>
              <option value="cancelled">Cancelled / Strike</option>
            </select>
            <input
              type="text"
              required
              placeholder="Reason (e.g. Bandh / Prof on Leave)"
              value={exLabel}
              onChange={(e) => setExLabel(e.target.value)}
              className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white outline-none"
            />
            <select
              value={exSubject}
              onChange={(e) => setExSubject(e.target.value)}
              className="rounded-xl bg-[#0d101b] border border-white/12 px-3 py-2 text-xs text-white outline-none"
            >
              <option value="">All Subjects (Full Day)</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  Only {s.code}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="col-span-2 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/30 text-xs font-bold cursor-pointer transition"
            >
              + Log Exception &amp; Recalculate Buffers
            </button>
          </form>

          <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
            {exceptions.map((ex) => {
              const sub = subjects.find((s) => s.id === ex.subjectId)
              return (
                <div
                  key={ex.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-black/35 border border-white/8 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-mono-num text-rose-300 font-semibold">{ex.date}</span>
                    <span className="mx-2 text-slate-600">·</span>
                    <span className="text-white font-medium">{ex.label}</span>
                    {sub && (
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-white/8 text-slate-300">
                        {sub.code}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => onDeleteException(ex.id)}
                    className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
