import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Download,
  FlaskConical,
  Mail,
  MessageSquare,
  RotateCcw,
  Send,
  Upload,
} from 'lucide-react'
import type { AlertLog, AppState, Subject } from '../types/bunkmate'
import { analyzeAttendance, runBuiltInTestSuite } from '../utils/attendanceMath'

interface AlertsAndTestsProps {
  state: AppState
  getRemaining: (s: Subject) => number
  onDispatchAlert: (log: Omit<AlertLog, 'id'>) => void
  onImportState: (newState: AppState) => void
  onResetDemo: () => void
}

export function AlertsAndTests({
  state,
  getRemaining,
  onDispatchAlert,
  onImportState,
  onResetDemo,
}: AlertsAndTestsProps) {
  const [testRunCount, setTestRunCount] = useState(0)
  const [importMsg, setImportMsg] = useState<string | null>(null)

  const suite = useMemo(() => {
    void testRunCount
    return runBuiltInTestSuite()
  }, [testRunCount])

  // Live automatic warnings (FR5)
  const activeWarnings = state.subjects
    .map((s) => ({
      subject: s,
      analysis: analyzeAttendance(s.attended, s.conducted, getRemaining(s), s.targetPct),
    }))
    .filter((item) => item.analysis.warningText !== null)

  const sendTestAlert = (channel: 'Email' | 'SMS') => {
    const first = activeWarnings[0]
    onDispatchAlert({
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      channel,
      severity: first ? (first.analysis.isEligible ? 'warning' : 'critical') : 'info',
      subjectName: first ? first.subject.name : 'All Subjects',
      message: first
        ? `Dispatched ${channel} to ${channel === 'Email' ? state.profile.email : state.profile.phone}: ${first.analysis.warningText}`
        : `All subjects are safely above 75%! Sent summary via ${channel}.`,
    })
  }

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `bunkmate-backup-${state.profile.regNo}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportCsv = () => {
    const rows = [
      ['Code', 'Subject', 'Attended', 'Conducted', 'Remaining', 'Percentage', 'SafeSkipsNow', 'SafeSkipsSem', 'RecoveryNeeded'],
      ...state.subjects.map((s) => {
        const rem = getRemaining(s)
        const a = analyzeAttendance(s.attended, s.conducted, rem, s.targetPct)
        return [
          s.code,
          `"${s.name}"`,
          s.attended,
          s.conducted,
          rem,
          a.percentage,
          a.safeSkipsNow,
          a.safeSkipsSemester,
          a.classesToRecover,
        ]
      }),
    ]
    const csv = rows.map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `bunkmate-report-${state.profile.regNo}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState
        if (parsed.subjects && parsed.profile) {
          onImportState(parsed)
          setImportMsg('Backup restored successfully!')
        } else {
          setImportMsg('Invalid BunkMate JSON file.')
        }
      } catch {
        setImportMsg('Could not parse JSON file.')
      }
      setTimeout(() => setImportMsg(null), 3000)
    }
    reader.readAsText(file)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/25">
            <Bell className="h-3 w-3" /> Auto-Alerts (FR5) &amp; Self-Verification Suite
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-2 text-white">
            Risk Radar, Notifications &amp; Test Suite
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Live threshold monitoring, Email/SMS alert dispatch log, data export, and all 17 SDF test cases verified live.
          </p>
        </div>

        {/* Export / Import Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-emerald-400" /> Export CSV
          </button>
          <button
            onClick={exportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-cyan-400" /> Backup JSON
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer">
            <Upload className="h-3.5 w-3.5 text-violet-400" /> Restore
            <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
          </label>
          <button
            onClick={onResetDemo}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/25 text-xs font-semibold text-rose-200 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Demo
          </button>
        </div>
      </div>

      {importMsg && (
        <div className="rounded-xl bg-cyan-500/15 border border-cyan-500/30 px-4 py-2.5 text-xs text-cyan-200 font-semibold">
          {importMsg}
        </div>
      )}

      {/* Alerts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 glass-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-400" /> Active Auto-Warnings ({activeWarnings.length})
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => sendTestAlert('Email')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 text-violet-200 text-[11px] font-semibold cursor-pointer"
              >
                <Mail className="h-3 w-3" /> Test Email
              </button>
              <button
                onClick={() => sendTestAlert('SMS')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 text-[11px] font-semibold cursor-pointer"
              >
                <MessageSquare className="h-3 w-3" /> Test SMS
              </button>
            </div>
          </div>

          {activeWarnings.length === 0 ? (
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 p-4 text-xs text-emerald-200 flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
              No active warnings! Every subject has a positive safe-skip buffer.
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeWarnings.map(({ subject, analysis }) => (
                <div
                  key={subject.id}
                  className={`rounded-2xl p-3.5 border text-xs ${
                    analysis.isEligible
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                      : 'bg-rose-500/12 border-rose-500/35 text-rose-200'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>
                      {subject.code} · {subject.name}
                    </span>
                    <span className="font-mono-num">{analysis.percentage.toFixed(2)}%</span>
                  </div>
                  <p className="mt-1 opacity-90">{analysis.warningText}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Dispatch History Log */}
        <div className="lg:col-span-6 glass-card rounded-3xl p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Send className="h-4 w-4 text-cyan-400" /> Notification Dispatch Log
          </h2>
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {state.alertLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-2xl bg-black/35 border border-white/8 p-3 text-xs flex items-start justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-white/8 text-[10px] font-mono-num text-cyan-300 font-semibold">
                      {log.channel}
                    </span>
                    <span className="font-semibold text-white">{log.subjectName}</span>
                  </div>
                  <p className="text-slate-300 mt-1">{log.message}</p>
                </div>
                <span className="text-[10px] font-mono-num text-slate-500 whitespace-nowrap">
                  {log.timestamp}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Built-in Verification Suite (TC01-TC17) */}
      <div className="glass-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-emerald-400" />
              Live Automated Test Suite (TC01–TC17)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              All {suite.results.length} test cases (including 496-pair brute-force check) executed in{' '}
              <span className="font-mono-num text-emerald-300 font-bold">{suite.durationMs} ms</span>{' '}
              (NFR2 target: &lt; 100 ms)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-mono-num font-bold">
              {suite.results.filter((r) => r.passed).length}/{suite.results.length} PASSED
            </span>
            <button
              onClick={() => setTestRunCount((c) => c + 1)}
              className="accent-btn px-3.5 py-1.5 rounded-xl text-xs cursor-pointer"
            >
              Re-Run Tests
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="py-2.5 px-3">ID</th>
                <th className="py-2.5 px-3">Req</th>
                <th className="py-2.5 px-3">Scenario</th>
                <th className="py-2.5 px-3">Expected</th>
                <th className="py-2.5 px-3">Actual</th>
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {suite.results.map((r) => (
                <tr key={r.id} className="hover:bg-white/[0.03]">
                  <td className="py-2 px-3 font-mono-num font-bold text-white">{r.id}</td>
                  <td className="py-2 px-3 font-mono-num text-cyan-300">{r.req}</td>
                  <td className="py-2 px-3 text-slate-200">{r.scenario}</td>
                  <td className="py-2 px-3 font-mono-num text-slate-400">{r.expected}</td>
                  <td className="py-2 px-3 font-mono-num text-slate-200">{r.actual}</td>
                  <td className="py-2 px-3 text-right">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md font-mono-num font-bold text-[10px] ${
                        r.passed
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {r.passed ? 'PASS' : 'FAIL'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
