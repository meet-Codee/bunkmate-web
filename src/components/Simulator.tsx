import { useEffect, useState } from 'react'
import { AlertOctagon, Calculator, CheckCircle2, RotateCcw, Sliders, Sparkles } from 'lucide-react'
import type { Subject } from '../types/bunkmate'
import { analyzeAttendance } from '../utils/attendanceMath'

interface SimulatorProps {
  subjects: Subject[]
  selectedSubjectId: string | null
  getRemaining: (s: Subject) => number
}

export function Simulator({ subjects, selectedSubjectId, getRemaining }: SimulatorProps) {
  const [attended, setAttended] = useState(24)
  const [conducted, setConducted] = useState(28)
  const [remaining, setRemaining] = useState(12)
  const [targetPct, setTargetPct] = useState(75)

  // What-If Sliders
  const [simSkip, setSimSkip] = useState(0)
  const [simAttend, setSimAttend] = useState(0)

  useEffect(() => {
    if (!selectedSubjectId) return
    const sub = subjects.find((s) => s.id === selectedSubjectId)
    if (sub) {
      setAttended(sub.attended)
      setConducted(sub.conducted)
      setRemaining(getRemaining(sub))
      setTargetPct(sub.targetPct)
      setSimSkip(0)
      setSimAttend(0)
    }
  }, [selectedSubjectId, subjects, getRemaining])

  const invalid = attended < 0 || conducted < 0 || remaining < 0 || attended > conducted
  const base = analyzeAttendance(
    invalid ? 0 : attended,
    invalid ? 0 : conducted,
    invalid ? 0 : remaining,
    targetPct
  )

  const simConducted = conducted + simSkip + simAttend
  const simAttended = attended + simAttend
  const simRemaining = Math.max(0, remaining - simSkip - simAttend)
  const projected = analyzeAttendance(
    invalid ? 0 : simAttended,
    invalid ? 0 : simConducted,
    invalid ? 0 : simRemaining,
    targetPct
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/25">
            <Sliders className="h-3 w-3" /> Exact Integer Engine · &lt; 1ms
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-2 text-white">
            Can I Skip? / What-If Simulator
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Load any subject or enter custom numbers — drag sliders to test future bunks before risking debarment.
          </p>
        </div>

        {/* Subject Preset Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {subjects.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setAttended(s.attended)
                setConducted(s.conducted)
                setRemaining(getRemaining(s))
                setTargetPct(s.targetPct)
                setSimSkip(0)
                setSimAttend(0)
              }}
              className="px-3 py-1.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer transition flex items-center gap-1.5"
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
              {s.code}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Input Controls */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
              <Calculator className="h-4 w-4 text-[var(--accent-1)]" /> Current Attendance Inputs
            </h2>
            <button
              onClick={() => {
                setSimSkip(0)
                setSimAttend(0)
              }}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" /> Reset Sim
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-400">Classes Attended</label>
              <input
                type="number"
                min={0}
                value={attended}
                onChange={(e) => setAttended(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl bg-black/45 border border-white/12 px-3.5 py-2.5 text-lg font-mono-num font-bold text-white focus:border-[var(--accent-1)] outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400">Classes Conducted</label>
              <input
                type="number"
                min={0}
                value={conducted}
                onChange={(e) => setConducted(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl bg-black/45 border border-white/12 px-3.5 py-2.5 text-lg font-mono-num font-bold text-white focus:border-[var(--accent-1)] outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400">Classes Remaining</label>
              <input
                type="number"
                min={0}
                value={remaining}
                onChange={(e) => setRemaining(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl bg-black/45 border border-white/12 px-3.5 py-2.5 text-lg font-mono-num font-bold text-white focus:border-[var(--accent-1)] outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400">Target % (Default 75)</label>
              <input
                type="number"
                min={50}
                max={99}
                value={targetPct}
                onChange={(e) => setTargetPct(Math.min(99, Math.max(50, Number(e.target.value) || 75)))}
                className="mt-1.5 w-full rounded-xl bg-black/45 border border-white/12 px-3.5 py-2.5 text-lg font-mono-num font-bold text-white focus:border-[var(--accent-1)] outline-none"
              />
            </div>
          </div>

          {invalid && (
            <div className="rounded-2xl bg-rose-500/15 border border-rose-500/35 p-3.5 text-xs text-rose-200 flex items-start gap-2.5">
              <AlertOctagon className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
              <span>
                <strong>InvalidInput:</strong> Classes attended cannot exceed classes conducted, and all values must be non-negative integers.
              </span>
            </div>
          )}

          {/* What-If Sliders */}
          <div className="pt-4 border-t border-white/10 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-2)]" />
              Interactive What-If Sliders
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-rose-300 font-semibold">If I bunk next upcoming classes:</span>
                <span className="font-mono-num font-bold text-white">+{simSkip} bunked</span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(15, remaining)}
                value={simSkip}
                onChange={(e) => setSimSkip(Number(e.target.value))}
                className="w-full cyber-slider"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-emerald-300 font-semibold">If I attend next upcoming classes:</span>
                <span className="font-mono-num font-bold text-white">+{simAttend} attended</span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(20, remaining)}
                value={simAttend}
                onChange={(e) => setSimAttend(Number(e.target.value))}
                className="w-full cyber-slider"
              />
            </div>
          </div>
        </div>

        {/* Right: Live Results Dashboard */}
        <div className="lg:col-span-7 space-y-5">
          {/* Projected Result Banner */}
          <div
            className={`glass-card rounded-3xl p-6 border ${
              projected.status === 'safe'
                ? 'border-emerald-500/35'
                : projected.status === 'edge'
                ? 'border-amber-500/35'
                : 'border-rose-500/45'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {simSkip > 0 || simAttend > 0 ? 'Simulated Future Standing' : 'Current Exact Standing'}
                </div>
                <div className="flex items-baseline gap-3 mt-1">
                  <span className="font-mono-num text-5xl font-bold text-white">
                    {invalid ? '—' : `${projected.percentage.toFixed(2)}%`}
                  </span>
                  {(simSkip > 0 || simAttend > 0) && !invalid && (
                    <span
                      className={`font-mono-num text-sm font-bold ${
                        projected.percentage >= base.percentage ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      ({projected.percentage >= base.percentage ? '+' : ''}
                      {(projected.percentage - base.percentage).toFixed(2)}%)
                    </span>
                  )}
                </div>
              </div>
              <div className="text-right">
                <span className="inline-block px-3.5 py-2 rounded-2xl bg-white/8 border border-white/12 text-sm font-bold text-white">
                  {projected.vibeEmoji} {projected.vibeBadge}
                </span>
                <div className="text-xs font-mono-num text-slate-400 mt-1.5">
                  {simAttended} / {simConducted} classes ({simRemaining} left)
                </div>
              </div>
            </div>

            {/* Visual Threshold Bar */}
            <div className="mt-5">
              <div className="relative h-3.5 rounded-full bg-white/8 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    projected.isEligible
                      ? 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                      : 'bg-gradient-to-r from-rose-500 to-amber-500'
                  }`}
                  style={{ width: `${invalid ? 0 : Math.min(100, projected.percentage)}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 w-1 bg-white shadow"
                  style={{ left: `${targetPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-mono-num text-slate-400 mt-1.5">
                <span>0%</span>
                <span className="text-white font-semibold">Cut-off: {targetPct}%</span>
                <span>100%</span>
              </div>
            </div>
          </div>

          {/* 3 Exact Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-card rounded-2xl p-5">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Safe Skips Now
              </div>
              <div className="font-mono-num text-3xl font-bold text-emerald-300 mt-2">
                {invalid ? '—' : projected.safeSkipsNow}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Immediate whole-class buffer</div>
            </div>

            <div className="glass-card rounded-2xl p-5">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Semester Safe Skips
              </div>
              <div className="font-mono-num text-3xl font-bold text-cyan-300 mt-2">
                {invalid ? '—' : projected.safeSkipsSemester}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Across rest of semester</div>
            </div>

            <div className="glass-card rounded-2xl p-5">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Must Attend In A Row
              </div>
              <div className="font-mono-num text-3xl font-bold text-amber-300 mt-2">
                {invalid ? '—' : projected.classesToRecover}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {projected.classesToRecover === 0
                  ? 'Already eligible'
                  : projected.canRecover
                  ? 'Possible before finals ✓'
                  : 'Impossible in time ✗'}
              </div>
            </div>
          </div>

          {/* Readable Output Label (NFR6) */}
          <div className="glass-card rounded-2xl p-4 flex items-start gap-3">
            {projected.warningText ? (
              <AlertOctagon className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                BunkMate CLI Output Label (NFR6)
              </div>
              <code className="block font-mono-num text-xs text-slate-200 mt-1">
                {invalid ? 'ERROR: InvalidInput raised' : projected.readableLabel}
              </code>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
