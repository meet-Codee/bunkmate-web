import { useCallback, useEffect, useState } from 'react'
import { AlertsAndTests } from './components/AlertsAndTests'
import { Dashboard } from './components/Dashboard'
import { Navbar, type NavTab } from './components/Navbar'
import { Simulator } from './components/Simulator'
import { SquadBunk } from './components/SquadBunk'
import { Timetable } from './components/Timetable'
import { DEFAULT_STATE } from './data/defaults'
import type {
  AlertLog,
  AppState,
  CalendarException,
  SquadConfig,
  Subject,
  TimetableSlot,
  VibeTheme,
} from './types/bunkmate'
import { analyzeAttendance, countRemainingFromTimetable } from './utils/attendanceMath'

const STORAGE_KEY = 'bunkmate_os_v2_state'

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppState
      if (parsed.subjects && parsed.profile && parsed.squad) {
        return parsed
      }
    }
  } catch {
    // fallback to default
  }
  return DEFAULT_STATE
}

export default function App() {
  const [state, setState] = useState<AppState>(loadInitialState)
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard')
  const [simSubjectId, setSimSubjectId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  useEffect(() => {
    document.documentElement.setAttribute('data-vibe', state.vibe)
  }, [state.vibe])

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2600)
  }

  const todayIso = new Date().toISOString().slice(0, 10)

  const getRemaining = useCallback(
    (sub: Subject) => {
      if (!sub.useTimetableRemaining) return sub.manualRemaining
      const computed = countRemainingFromTimetable(
        sub.id,
        state.timetable,
        state.exceptions,
        todayIso,
        state.profile.semesterEnd
      )
      return computed > 0 ? computed : sub.manualRemaining
    },
    [state.timetable, state.exceptions, state.profile.semesterEnd, todayIso]
  )

  const handleLogClass = (subjectId: string, action: 'attend' | 'bunk' | 'cancel') => {
    setState((prev) => {
      let alertToAdd: AlertLog | null = null
      const updatedSubjects = prev.subjects.map((s) => {
        if (s.id !== subjectId) return s
        if (action === 'cancel') return s
        const nextConducted = s.conducted + 1
        const nextAttended = action === 'attend' ? s.attended + 1 : s.attended
        const nextRem = Math.max(0, s.manualRemaining - 1)
        const analysis = analyzeAttendance(nextAttended, nextConducted, nextRem, s.targetPct)
        if (action === 'bunk' && (!analysis.isEligible || analysis.safeSkipsNow === 0)) {
          alertToAdd = {
            id: 'al-' + Date.now(),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            channel: 'In-App',
            severity: analysis.isEligible ? 'warning' : 'critical',
            subjectName: s.name,
            message: analysis.warningText || 'Attendance threshold alert triggered.',
          }
        }
        return {
          ...s,
          attended: nextAttended,
          conducted: nextConducted,
          manualRemaining: nextRem,
        }
      })

      // Sync Meet's overall safe skips into Squad member 0
      const totA = updatedSubjects.reduce((a, s) => a + s.attended, 0)
      const totC = updatedSubjects.reduce((a, s) => a + s.conducted, 0)
      const totR = updatedSubjects.reduce((a, s) => a + getRemaining(s), 0)
      const overall = analyzeAttendance(totA, totC, totR, 75)

      return {
        ...prev,
        profile: {
          ...prev.profile,
          streakDays: action === 'attend' ? prev.profile.streakDays + 1 : prev.profile.streakDays,
        },
        subjects: updatedSubjects,
        squad: {
          ...prev.squad,
          members: prev.squad.members.map((m) =>
            m.id === 'sq-1'
              ? {
                  ...m,
                  safeSkipsNow: overall.safeSkipsNow,
                  semesterBuffer: overall.safeSkipsSemester,
                  attendancePct: overall.percentage,
                }
              : m
          ),
        },
        alertLogs: alertToAdd ? [alertToAdd, ...prev.alertLogs] : prev.alertLogs,
      }
    })

    showToast(
      action === 'attend'
        ? 'Logged +1 Present ✓ Buffers updated!'
        : 'Logged +1 Bunk — recalculated safe skips!'
    )
  }

  const handleAddSubject = (sub: Omit<Subject, 'id'>) => {
    setState((prev) => ({
      ...prev,
      subjects: [...prev.subjects, { ...sub, id: 'sub-' + Date.now() }],
    }))
    showToast(`Added ${sub.code} (${sub.name})`)
  }

  const handleDeleteSubject = (id: string) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== id),
      timetable: prev.timetable.filter((t) => t.subjectId !== id),
    }))
    showToast('Subject removed')
  }

  const handleUpdateDates = (start: string, end: string) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, semesterStart: start, semesterEnd: end },
    }))
  }

  const handleAddSlot = (slot: Omit<TimetableSlot, 'id'>) => {
    setState((prev) => ({
      ...prev,
      timetable: [...prev.timetable, { ...slot, id: 'tt-' + Date.now() }],
    }))
    showToast(`Added ${slot.day} ${slot.slotLabel} slot`)
  }

  const handleDeleteSlot = (id: string) => {
    setState((prev) => ({
      ...prev,
      timetable: prev.timetable.filter((t) => t.id !== id),
    }))
  }

  const handleAddException = (ex: Omit<CalendarException, 'id'>) => {
    setState((prev) => ({
      ...prev,
      exceptions: [{ ...ex, id: 'ex-' + Date.now() }, ...prev.exceptions],
    }))
    showToast('Calendar exception logged — buffers recalculated!')
  }

  const handleDeleteException = (id: string) => {
    setState((prev) => ({
      ...prev,
      exceptions: prev.exceptions.filter((e) => e.id !== id),
    }))
  }

  const handleUpdateSquad = (updater: (prev: SquadConfig) => SquadConfig) => {
    setState((prev) => ({ ...prev, squad: updater(prev.squad) }))
  }

  const handleDispatchAlert = (log: Omit<AlertLog, 'id'>) => {
    setState((prev) => ({
      ...prev,
      alertLogs: [{ ...log, id: 'al-' + Date.now() }, ...prev.alertLogs],
    }))
    showToast(`Dispatched ${log.channel} notification ✓`)
  }

  const activeAlertCount = state.subjects.filter((s) => {
    const a = analyzeAttendance(s.attended, s.conducted, getRemaining(s), s.targetPct)
    return a.warningText !== null
  }).length

  return (
    <div className="min-h-screen relative flex flex-col">
      <div className="ambient-bg" />
      <div className="grid-overlay" />

      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        vibe={state.vibe}
        setVibe={(v: VibeTheme) => setState((prev) => ({ ...prev, vibe: v }))}
        alertCount={activeAlertCount}
        profile={state.profile}
      />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6">
        {activeTab === 'dashboard' && (
          <Dashboard
            profile={state.profile}
            subjects={state.subjects}
            timetable={state.timetable}
            exceptions={state.exceptions}
            getRemaining={getRemaining}
            onLogClass={handleLogClass}
            onAddSubject={handleAddSubject}
            onDeleteSubject={handleDeleteSubject}
            onOpenInSimulator={(id) => {
              setSimSubjectId(id)
              setActiveTab('simulator')
            }}
          />
        )}

        {activeTab === 'simulator' && (
          <Simulator
            subjects={state.subjects}
            selectedSubjectId={simSubjectId}
            getRemaining={getRemaining}
          />
        )}

        {activeTab === 'timetable' && (
          <Timetable
            profile={state.profile}
            subjects={state.subjects}
            timetable={state.timetable}
            exceptions={state.exceptions}
            getRemaining={getRemaining}
            onUpdateDates={handleUpdateDates}
            onAddSlot={handleAddSlot}
            onDeleteSlot={handleDeleteSlot}
            onAddException={handleAddException}
            onDeleteException={handleDeleteException}
          />
        )}

        {activeTab === 'squad' && (
          <SquadBunk
            squad={state.squad}
            subjects={state.subjects}
            timetable={state.timetable}
            onUpdateSquad={handleUpdateSquad}
          />
        )}

        {activeTab === 'alerts' && (
          <AlertsAndTests
            state={state}
            getRemaining={getRemaining}
            onDispatchAlert={handleDispatchAlert}
            onImportState={(newState) => {
              setState(newState)
              showToast('Backup imported ✓')
            }}
            onResetDemo={() => {
              setState(DEFAULT_STATE)
              showToast('Reset to demo data')
            }}
          />
        )}
      </main>

      <footer className="mx-auto w-full max-w-7xl px-4 py-5 border-t border-white/8 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div>
          <strong className="text-slate-300">BunkMate OS</strong> · Built by{' '}
          <span className="text-slate-300">{state.profile.name}</span> ({state.profile.regNo}) ·
          CSC203B Software Development Fundamentals
        </div>
        <div className="font-mono-num">100% Exact Integer Math · Privacy-First Local Storage</div>
      </footer>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 glass-card rounded-2xl px-4 py-3 text-xs font-semibold text-white border border-white/15 shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  )
}
