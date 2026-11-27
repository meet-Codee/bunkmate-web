import type { CalendarException, TimetableSlot, Weekday } from '../types/bunkmate'

export interface AttendanceAnalysis {
  percentage: number
  safeSkipsNow: number
  safeSkipsSemester: number
  classesToRecover: number
  canRecover: boolean
  isEligible: boolean
  status: 'safe' | 'edge' | 'recover' | 'critical'
  vibeBadge: string
  vibeEmoji: string
  readableLabel: string
  warningText: string | null
}

/**
 * Exact attendance percentage, safe when conducted === 0 (NFR1).
 */
export function calculatePercentage(attended: number, conducted: number): number {
  if (conducted <= 0) return 100.0
  return Math.round((attended / conducted) * 10000) / 100
}

/**
 * Exact integer math for immediate safe skips ("Can I Skip?" — FR3, NFR1).
 * For targetPct = 75: max(0, floor((4 * attended) / 3) - conducted)
 * General exact integer form: attended * 100 >= targetPct * (conducted + k)
 * => k <= floor((attended * 100) / targetPct) - conducted
 */
export function safeSkipsNow(
  attended: number,
  conducted: number,
  targetPct = 75
): number {
  if (conducted < 0 || attended < 0 || attended > conducted) return 0
  if (conducted === 0) return 0
  if (targetPct === 75) {
    return Math.max(0, Math.floor((4 * attended) / 3) - conducted)
  }
  return Math.max(0, Math.floor((attended * 100) / targetPct) - conducted)
}

/**
 * Exact integer math for safe skips across the rest of the semester (FR3, NFR1).
 */
export function safeSkipsSemester(
  attended: number,
  conducted: number,
  remaining: number,
  targetPct = 75
): number {
  if (conducted < 0 || attended < 0 || remaining < 0 || attended > conducted) return 0
  const totalClasses = conducted + remaining
  if (totalClasses === 0) return 0
  const minNeeded =
    targetPct === 75
      ? Math.floor((3 * totalClasses + 3) / 4)
      : Math.ceil((targetPct * totalClasses) / 100)
  const buffer = attended + remaining - minNeeded
  return Math.max(0, Math.min(remaining, buffer))
}

/**
 * Consecutive classes required to reach targetPct ("Can I Fix It?" — FR4, NFR1).
 * For targetPct = 75: max(0, 3 * conducted - 4 * attended)
 * General exact integer form: (attended + k) * 100 >= targetPct * (conducted + k)
 * => k * (100 - targetPct) >= targetPct * conducted - 100 * attended
 */
export function classesToRecover(
  attended: number,
  conducted: number,
  targetPct = 75
): number {
  if (conducted <= 0 || attended < 0 || attended > conducted) return 0
  if (targetPct >= 100) return attended === conducted ? 0 : Infinity
  if (targetPct === 75) {
    return Math.max(0, 3 * conducted - 4 * attended)
  }
  const numerator = targetPct * conducted - 100 * attended
  if (numerator <= 0) return 0
  const denom = 100 - targetPct
  return Math.ceil(numerator / denom)
}

export function analyzeAttendance(
  attended: number,
  conducted: number,
  remaining: number,
  targetPct = 75
): AttendanceAnalysis {
  const pct = calculatePercentage(attended, conducted)
  const rawNow = safeSkipsNow(attended, conducted, targetPct)
  const cappedNow = remaining > 0 ? Math.min(rawNow, remaining) : rawNow
  const semSkips = safeSkipsSemester(attended, conducted, remaining, targetPct)
  const recover = classesToRecover(attended, conducted, targetPct)
  const canRecover = recover <= remaining
  const isEligible = pct >= targetPct

  let status: AttendanceAnalysis['status'] = 'safe'
  let vibeBadge = 'Certified Safe'
  let vibeEmoji = '✨'
  let warningText: string | null = null

  if (!isEligible && !canRecover) {
    status = 'critical'
    vibeBadge = 'Cooked — Impossible'
    vibeEmoji = '💀'
    warningText = `WARNING: Mathematically impossible to reach ${targetPct}% with only ${remaining} class(es) left (need ${recover} in a row).`
  } else if (!isEligible) {
    status = 'recover'
    vibeBadge = 'Lock-In Mode'
    vibeEmoji = '🔥'
    warningText = `WARNING: Below ${targetPct}%. Attend ${recover} consecutive class(es) to regain eligibility.`
  } else if (cappedNow === 0) {
    status = 'edge'
    vibeBadge = 'Zero Buffer'
    vibeEmoji = '⚡'
    warningText = `Heads up: 0 safe skips left right now — missing the next class drops you below ${targetPct}%.`
  } else if (pct >= 88) {
    status = 'safe'
    vibeBadge = 'Main Character Safe'
    vibeEmoji = '👑'
  }

  const readableLabel = warningText
    ? `safe skips left: ${cappedNow} | must attend in a row: ${recover} | ${warningText}`
    : `safe skips left: ${cappedNow} | must attend in a row: ${recover}`

  return {
    percentage: pct,
    safeSkipsNow: cappedNow,
    safeSkipsSemester: semSkips,
    classesToRecover: recover,
    canRecover,
    isEligible,
    status,
    vibeBadge,
    vibeEmoji,
    readableLabel,
    warningText,
  }
}

const JS_DAY_TO_WEEKDAY: Record<number, Weekday | null> = {
  0: null,
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
}

/**
 * Counts real remaining classes between tomorrow (or today) and semesterEnd,
 * excluding holidays, teacher leaves, and cancelled classes (FR1, NFR3).
 */
export function countRemainingFromTimetable(
  subjectId: string,
  timetable: TimetableSlot[],
  exceptions: CalendarException[],
  fromDateStr: string,
  toDateStr: string
): number {
  const start = new Date(fromDateStr + 'T00:00:00')
  const end = new Date(toDateStr + 'T00:00:00')
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return 0
  }

  const slotsByDay: Partial<Record<Weekday, number>> = {}
  for (const slot of timetable) {
    if (slot.subjectId === subjectId) {
      slotsByDay[slot.day] = (slotsByDay[slot.day] || 0) + slot.classesCount
    }
  }

  const cancelledDates = new Set<string>()
  for (const ex of exceptions) {
    if (!ex.subjectId || ex.subjectId === subjectId) {
      cancelledDates.add(ex.date)
    }
  }

  let total = 0
  const cur = new Date(start)
  let guard = 0
  while (cur <= end && guard < 400) {
    guard++
    const wd = JS_DAY_TO_WEEKDAY[cur.getDay()]
    if (wd && slotsByDay[wd]) {
      const iso = cur.toISOString().slice(0, 10)
      if (!cancelledDates.has(iso)) {
        total += slotsByDay[wd] || 0
      }
    }
    cur.setDate(cur.getDate() + 1)
  }
  return total
}

export interface TestCaseResult {
  id: string
  req: string
  scenario: string
  expected: string
  actual: string
  passed: boolean
}

/**
 * Live Verification Suite (TC01-TC17 from SDF Report) — runs in < 2ms (NFR2).
 */
export function runBuiltInTestSuite(): { results: TestCaseResult[]; durationMs: number } {
  const t0 = performance.now()
  const results: TestCaseResult[] = []

  const check = (
    id: string,
    req: string,
    scenario: string,
    expected: string,
    actual: string,
    passed: boolean
  ) => results.push({ id, req, scenario, expected, actual, passed })

  const p1 = calculatePercentage(18, 20)
  check('TC01', 'FR3', 'percentage(18, 20)', '90.0', String(p1), p1 === 90)

  const p0 = calculatePercentage(0, 0)
  const s0 = safeSkipsNow(0, 0)
  const a0 = analyzeAttendance(0, 0, 10)
  check('TC02', 'NFR1', 'Zero conducted: (0, 0, 10)', '100, 0, no crash', `${p0}, ${s0}, ok`, p0 === 100 && s0 === 0 && a0.isEligible)

  const s15 = safeSkipsNow(15, 20)
  check('TC03', 'FR3', 'safe_skips_now(15, 20) (at 75%)', '0', String(s15), s15 === 0)

  const s18 = safeSkipsNow(18, 20)
  const s9 = safeSkipsNow(9, 10)
  check('TC04', 'FR3', 'safe_skips_now(18,20) & (9,10)', '4 and 2', `${s18} and ${s9}`, s18 === 4 && s9 === 2)

  const s10 = safeSkipsNow(10, 20)
  check('TC05', 'FR3', 'safe_skips_now(10, 20) (under 75%)', '0', String(s10), s10 === 0)

  const sem1 = safeSkipsSemester(18, 20, 20)
  check('TC06', 'FR3', 'safe_skips_semester(18, 20, 20)', '8 (30/40)', String(sem1), sem1 === 8)

  const sem2 = safeSkipsSemester(20, 20, 2)
  check('TC07', 'FR3', 'safe_skips_semester(20, 20, 2)', '2 (capped)', String(sem2), sem2 === 2)

  const sem3 = safeSkipsSemester(5, 20, 3)
  check('TC08', 'FR3, FR4', 'safe_skips_semester(5, 20, 3)', '0', String(sem3), sem3 === 0)

  const r1 = classesToRecover(10, 20)
  check('TC09', 'FR4', 'classes_to_recover(10, 20)', '20 (30/40)', String(r1), r1 === 20)

  const r2 = classesToRecover(18, 20)
  check('TC10', 'FR4', 'classes_to_recover(18, 20)', '0', String(r2), r2 === 0)

  const a11 = analyzeAttendance(10, 20, 5)
  check('TC11', 'FR4', 'canRecover(10, 20, rem=5)', 'false', String(a11.canRecover), a11.canRecover === false)

  const a12 = analyzeAttendance(10, 20, 20)
  check('TC12', 'FR4', 'canRecover(10, 20, rem=20)', 'true', String(a12.canRecover), a12.canRecover === true)

  // Brute-force verification of all 496 (attended, conducted) pairs up to 30 conducted
  let bruteOk = true
  for (let c = 1; c <= 30; c++) {
    for (let a = 0; a <= c; a++) {
      let bruteSkips = 0
      while (a * 100 >= 75 * (c + bruteSkips + 1)) bruteSkips++
      if (bruteSkips !== safeSkipsNow(a, c)) bruteOk = false
    }
  }
  check('TC13', 'NFR1', '496 (att, cond) brute-force check', 'All 496 match', bruteOk ? 'All 496 match' : 'Mismatch', bruteOk)

  const badCheck = safeSkipsNow(-1, 10) === 0 && safeSkipsNow(15, 10) === 0
  check('TC14', 'NFR1, NFR6', 'Invalid/negative/att>cond guard', 'Safe 0 guard', badCheck ? 'Safe 0 guard' : 'Failed', badCheck)

  const lbl1 = analyzeAttendance(18, 20, 20).readableLabel
  check('TC15', 'NFR6', 'analyze(18, 20, 20).readableLabel', 'safe skips left: 4', lbl1.slice(0, 38), lbl1.includes('safe skips left: 4') && lbl1.includes('must attend in a row: 0'))

  const lbl2 = analyzeAttendance(5, 20, 3).readableLabel
  check('TC16', 'FR4, NFR6', 'analyze(5, 20, 3).readableLabel', 'Contains WARNING', lbl2.includes('WARNING') ? 'WARNING present' : 'Missing', lbl2.includes('WARNING'))

  const testSlots: TimetableSlot[] = [
    { id: 't1', day: 'Mon', slotLabel: '09:00', subjectId: 's1', classesCount: 2 },
    { id: 't2', day: 'Wed', slotLabel: '11:00', subjectId: 's1', classesCount: 1 },
  ]
  const planned = countRemainingFromTimetable('s1', testSlots, [], '2026-01-05', '2026-01-18')
  check('TC17', 'FR1', 'Jan 5–18 2026 (Mon×2, Wed×1)', '6 planned classes', `${planned} planned classes`, planned === 6)

  const durationMs = Math.round((performance.now() - t0) * 100) / 100
  return { results, durationMs }
}
