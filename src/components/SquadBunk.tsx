import { useState } from 'react'
import {
  Check,
  Copy,
  Eye,
  Lock,
  PartyPopper,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react'
import type { SquadConfig, SquadMember, Subject, TimetableSlot } from '../types/bunkmate'

interface SquadBunkProps {
  squad: SquadConfig
  subjects: Subject[]
  timetable: TimetableSlot[]
  onUpdateSquad: (updater: (prev: SquadConfig) => SquadConfig) => void
}

export function SquadBunk({ squad, subjects, timetable, onUpdateSquad }: SquadBunkProps) {
  const [copied, setCopied] = useState(false)
  const [alias, setAlias] = useState('')
  const [safeNow, setSafeNow] = useState(2)
  const [semBuf, setSemBuf] = useState(5)
  const [vibeNote, setVibeNote] = useState('Ready to bunk responsibly ✨')

  // Build privacy-safe shareable URL (NFR4: only safe-margin numbers & token, NEVER roll numbers or history)
  const payload = btoa(
    JSON.stringify({
      g: squad.groupName,
      t: squad.token,
      p: squad.permission,
      v: squad.version,
      m: squad.members.map((m) => ({ a: m.alias, s: m.safeSkipsNow, b: m.semesterBuffer })),
    })
  )
  const shareUrl = `${window.location.origin}${window.location.pathname}#squad=${payload.slice(0, 64)}`

  const copyLink = () => {
    navigator.clipboard?.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const regenerateToken = () => {
    const newTok = 'BM-' + Math.random().toString(36).slice(2, 8).toUpperCase()
    onUpdateSquad((prev) => ({
      ...prev,
      token: newTok,
      createdAt: Date.now(),
      version: prev.version + 1,
    }))
  }

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault()
    if (!alias.trim()) return
    const newMember: SquadMember = {
      id: 'sq-' + Date.now(),
      alias: alias.trim(),
      avatar: alias.trim().slice(0, 2).toUpperCase(),
      safeSkipsNow: Math.max(0, safeNow),
      semesterBuffer: Math.max(0, semBuf),
      attendancePct: safeNow > 0 ? 80 : 75,
      vibeNote: vibeNote.trim() || 'In the squad',
    }
    onUpdateSquad((prev) => ({
      ...prev,
      version: prev.version + 1,
      members: [...prev.members, newMember],
    }))
    setAlias('')
  }

  const removeMember = (id: string) => {
    onUpdateSquad((prev) => ({
      ...prev,
      version: prev.version + 1,
      members: prev.members.filter((m) => m.id !== id),
    }))
  }

  const adjustMemberBuffer = (id: string, delta: number) => {
    if (squad.permission === 'view') return
    onUpdateSquad((prev) => ({
      ...prev,
      version: prev.version + 1,
      members: prev.members.map((m) =>
        m.id === id ? { ...m, safeSkipsNow: Math.max(0, m.safeSkipsNow + delta) } : m
      ),
    }))
  }

  // Group Bunk Finder: find minimum safeSkipsNow across all squad members
  const minGroupSkips =
    squad.members.length > 0 ? Math.min(...squad.members.map((m) => m.safeSkipsNow)) : 0
  const blockers = squad.members.filter((m) => m.safeSkipsNow <= 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/25">
            <Users className="h-3 w-3" /> Privacy-First Sharing · FR6, NFR4 &amp; NFR5
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-2 text-white">
            Squad Bunk · {squad.groupName}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Share ONLY safe-skip margins via random token links (never roll numbers or attendance history).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono-num px-3 py-1.5 rounded-xl bg-white/6 border border-white/10 text-cyan-300">
            Lock Sync v{squad.version}
          </span>
          <span className="text-xs font-mono-num px-3 py-1.5 rounded-xl bg-white/6 border border-white/10 text-slate-300 flex items-center gap-1.5">
            <Lock className="h-3 w-3 text-emerald-400" /> Token: {squad.token}
          </span>
        </div>
      </div>

      {/* Group Verdict Hero */}
      <div
        className={`glass-card rounded-3xl p-6 border ${
          minGroupSkips > 0 ? 'border-emerald-500/35' : 'border-amber-500/35'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`h-14 w-14 rounded-2xl flex items-center justify-center ${
                minGroupSkips > 0
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              {minGroupSkips > 0 ? (
                <PartyPopper className="h-7 w-7" />
              ) : (
                <ShieldAlert className="h-7 w-7" />
              )}
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                Group Bunk Verdict
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
                {minGroupSkips > 0
                  ? `ALL SAFE! Squad can bunk up to ${minGroupSkips} slot(s) together 🎉`
                  : `Hold up! ${blockers.map((b) => b.alias).join(', ')} has 0 safe skips right now ⚡`}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {minGroupSkips > 0
                  ? 'Every member stays ≥ 75% after skipping together.'
                  : 'Wait until everyone has at least 1 safe skip buffer — or adjust squad members below.'}
              </p>
            </div>
          </div>

          {/* Share Link Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() =>
                onUpdateSquad((p) => ({
                  ...p,
                  permission: p.permission === 'edit' ? 'view' : 'edit',
                  version: p.version + 1,
                }))
              }
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              {squad.permission === 'edit' ? (
                <>
                  <Pencil className="h-3.5 w-3.5 text-cyan-400" /> Mode: Edit
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5 text-amber-400" /> Mode: View Only
                </>
              )}
            </button>

            <select
              value={squad.expiresInHours}
              onChange={(e) =>
                onUpdateSquad((p) => ({
                  ...p,
                  expiresInHours: Number(e.target.value),
                  version: p.version + 1,
                }))
              }
              className="rounded-xl bg-[#0d101b] border border-white/12 px-3 py-2 text-xs text-slate-200 outline-none"
            >
              <option value={1}>Expires: 1 hr</option>
              <option value={24}>Expires: 24 hrs</option>
              <option value={168}>Expires: 7 days</option>
            </select>

            <button
              onClick={regenerateToken}
              title="Revoke & Reset Invite Link"
              className="p-2 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-slate-300 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            <button
              onClick={copyLink}
              className="accent-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Link Copied!' : 'Copy Invite Link'}
            </button>
          </div>
        </div>
      </div>

      {/* Squad Members + Group Bunk Slots */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Members List */}
        <div className="lg:col-span-7 space-y-4">
          <h3 className="font-display text-lg font-bold text-white">
            Squad Margins ({squad.members.length} members)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {squad.members.map((m) => (
              <div
                key={m.id}
                className="glass-card glass-card-hover rounded-2xl p-4 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[var(--accent-1)] to-[var(--accent-2)] flex items-center justify-center text-xs font-extrabold text-slate-950">
                      {m.avatar}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{m.alias}</div>
                      <div className="text-[11px] text-slate-400">{m.vibeNote}</div>
                    </div>
                  </div>
                  {m.id !== 'sq-1' && squad.permission === 'edit' && (
                    <button
                      onClick={() => removeMember(m.id)}
                      className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-black/35 border border-white/8 px-3 py-2.5">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Safe Skips Now
                    </div>
                    <div
                      className={`font-mono-num text-xl font-bold ${
                        m.safeSkipsNow > 0 ? 'text-emerald-300' : 'text-rose-400'
                      }`}
                    >
                      {m.safeSkipsNow}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Sem Buffer
                    </div>
                    <div className="font-mono-num text-sm font-semibold text-cyan-300">
                      {m.semesterBuffer} left
                    </div>
                  </div>
                  {squad.permission === 'edit' && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => adjustMemberBuffer(m.id, -1)}
                        className="h-7 w-7 rounded-lg bg-white/8 hover:bg-white/15 text-xs font-bold text-white cursor-pointer"
                      >
                        -
                      </button>
                      <button
                        onClick={() => adjustMemberBuffer(m.id, 1)}
                        className="h-7 w-7 rounded-lg bg-white/8 hover:bg-white/15 text-xs font-bold text-white cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Add Friend Form */}
          <form onSubmit={handleAddMember} className="glass-card rounded-2xl p-4 space-y-3">
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-[var(--accent-1)]" /> Add Classmate to Squad
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <input
                type="text"
                required
                placeholder="Friend's Nickname"
                value={alias}
                onChange={(e) => setAlias(e.target.value)}
                className="col-span-2 rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white outline-none"
              />
              <input
                type="number"
                min={0}
                placeholder="Safe now"
                value={safeNow}
                onChange={(e) => setSafeNow(Number(e.target.value))}
                className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs font-mono-num text-white outline-none"
                title="Safe skips now"
              />
              <input
                type="number"
                min={0}
                placeholder="Sem buffer"
                value={semBuf}
                onChange={(e) => setSemBuf(Number(e.target.value))}
                className="rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs font-mono-num text-white outline-none"
                title="Semester buffer"
              />
            </div>
            <div className="flex gap-2.5">
              <input
                type="text"
                placeholder="Status note (e.g. Ready for coffee run)"
                value={vibeNote}
                onChange={(e) => setVibeNote(e.target.value)}
                className="flex-1 rounded-xl bg-black/40 border border-white/12 px-3 py-2 text-xs text-white outline-none"
              />
              <button
                type="submit"
                disabled={squad.permission === 'view'}
                className="accent-btn px-4 py-2 rounded-xl text-xs cursor-pointer disabled:opacity-40"
              >
                Add
              </button>
            </div>
          </form>
        </div>

        {/* Right: Group Bunk Slot Matrix */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" /> Group Bunk Slots
            </h3>
            <span className="text-[11px] font-mono-num text-slate-400">
              Needs ≥ slot hrs buffer
            </span>
          </div>
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {timetable.map((slot) => {
              const sub = subjects.find((s) => s.id === slot.subjectId)
              const everyoneSafe = minGroupSkips >= slot.classesCount
              return (
                <div
                  key={slot.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl p-3 border ${
                    everyoneSafe
                      ? 'bg-emerald-500/10 border-emerald-500/25'
                      : 'bg-black/35 border-white/8'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{slot.day}</span>
                      <span className="text-[11px] font-mono-num text-slate-400">
                        {slot.slotLabel}
                      </span>
                      <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-white/8 text-slate-300">
                        {slot.classesCount} hr
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      {sub ? `${sub.code} · ${sub.name}` : 'Class'}
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-lg whitespace-nowrap ${
                      everyoneSafe
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    {everyoneSafe ? 'SAFE TO BUNK 🎉' : 'BLOCKED ⚡'}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
