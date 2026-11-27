import {
  Activity,
  Bell,
  CalendarDays,
  Flame,
  LayoutDashboard,
  Palette,
  Sliders,
  Users,
} from 'lucide-react'
import type { StudentProfile, VibeTheme } from '../types/bunkmate'

export type NavTab = 'dashboard' | 'simulator' | 'timetable' | 'squad' | 'alerts'

interface NavbarProps {
  activeTab: NavTab
  setActiveTab: (tab: NavTab) => void
  vibe: VibeTheme
  setVibe: (v: VibeTheme) => void
  alertCount: number
  profile: StudentProfile
}

const TABS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Command', icon: LayoutDashboard },
  { id: 'simulator', label: 'What-If Lab', icon: Sliders },
  { id: 'timetable', label: 'Timetable', icon: CalendarDays },
  { id: 'squad', label: 'Squad Bunk', icon: Users },
  { id: 'alerts', label: 'Alerts & Tests', icon: Bell },
]

const VIBES: { id: VibeTheme; name: string; swatch: string }[] = [
  { id: 'cyber', name: 'Cyber Violet', swatch: 'from-violet-500 to-cyan-400' },
  { id: 'acid', name: 'Acid Mint', swatch: 'from-lime-400 to-cyan-300' },
  { id: 'sunset', name: 'Sunset Neon', swatch: 'from-rose-500 to-amber-400' },
]

export function Navbar({
  activeTab,
  setActiveTab,
  vibe,
  setVibe,
  alertCount,
  profile,
}: NavbarProps) {
  const nextVibe = () => {
    const idx = VIBES.findIndex((v) => v.id === vibe)
    setVibe(VIBES[(idx + 1) % VIBES.length].id)
  }

  const currentVibeObj = VIBES.find((v) => v.id === vibe) || VIBES[0]

  return (
    <header className="sticky top-0 z-40 px-4 pt-4 pb-2">
      <div className="mx-auto max-w-7xl glass-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Brand */}
        <button
          onClick={() => setActiveTab('dashboard')}
          className="flex items-center gap-3 group cursor-pointer text-left"
        >
          <div className="relative h-10 w-10 rounded-xl bg-gradient-to-br from-[var(--accent-1)] to-[var(--accent-2)] flex items-center justify-center shadow-lg shadow-violet-500/20 group-hover:scale-105 transition-transform">
            <Activity className="h-5 w-5 text-slate-950 stroke-[2.6]" />
            <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#07080d]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold tracking-tight text-white">
                BunkMate
              </span>
              <span className="text-[10px] font-mono-num uppercase tracking-widest px-2 py-0.5 rounded-full bg-white/8 text-slate-300 border border-white/10">
                OS v2.0
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-none mt-0.5">
              Zero-Debarment Attendance Engine
            </p>
          </div>
        </button>

        {/* Center Navigation Pills */}
        <nav className="flex items-center gap-1 bg-black/35 p-1 rounded-xl border border-white/8 overflow-x-auto max-w-full">
          {TABS.map((t) => {
            const Icon = t.icon
            const isActive = activeTab === t.id
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`relative flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-white/12 text-white shadow-inner border border-white/15'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
                {t.id === 'alerts' && alertCount > 0 && (
                  <span className="ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {alertCount}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Right Controls: Vibe Switcher + Streak + Profile */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={nextVibe}
            title="Switch Vibe Theme"
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 transition cursor-pointer"
          >
            <span className={`h-3 w-3 rounded-full bg-gradient-to-tr ${currentVibeObj.swatch}`} />
            <Palette className="h-3.5 w-3.5 text-slate-400" />
            <span className="hidden sm:inline">{currentVibeObj.name}</span>
          </button>

          <div className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-semibold font-mono-num">
            <Flame className="h-3.5 w-3.5 text-amber-400" />
            <span>{profile.streakDays}d</span>
          </div>

          <div className="hidden lg:flex items-center gap-2.5 pl-2 border-l border-white/10">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-xs font-bold text-slate-950">
              {profile.name
                .split(' ')
                .slice(0, 2)
                .map((s) => s[0])
                .join('')}
            </div>
            <div className="text-left leading-tight">
              <div className="text-xs font-semibold text-white">{profile.name}</div>
              <div className="text-[10px] font-mono-num text-slate-400">{profile.regNo}</div>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
