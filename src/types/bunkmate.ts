export type VibeTheme = 'cyber' | 'acid' | 'sunset'

export type Weekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat'

export interface Subject {
  id: string
  code: string
  name: string
  faculty: string
  attended: number
  conducted: number
  manualRemaining: number
  targetPct: number
  color: string
  useTimetableRemaining: boolean
}

export interface TimetableSlot {
  id: string
  day: Weekday
  slotLabel: string // e.g., "09:00 AM"
  subjectId: string
  classesCount: number
}

export interface CalendarException {
  id: string
  date: string // YYYY-MM-DD
  type: 'holiday' | 'teacher-leave' | 'cancelled'
  label: string
  subjectId?: string // undefined = affects all subjects on that date
}

export interface SquadMember {
  id: string
  alias: string
  avatar: string
  safeSkipsNow: number
  semesterBuffer: number
  attendancePct: number
  vibeNote: string
  // Day+Slot keys where they have a class (optional; default shares all)
  busySlots?: string[]
}

export interface SquadConfig {
  groupName: string
  token: string
  permission: 'view' | 'edit'
  expiresInHours: number
  createdAt: number
  version: number // optimistic locking (NFR5)
  members: SquadMember[]
}

export interface AlertLog {
  id: string
  timestamp: string
  channel: 'In-App' | 'Email' | 'SMS'
  severity: 'critical' | 'warning' | 'info'
  subjectName: string
  message: string
}

export interface StudentProfile {
  name: string
  regNo: string
  semester: string
  semesterStart: string // YYYY-MM-DD
  semesterEnd: string // YYYY-MM-DD
  streakDays: number
  email: string
  phone: string
}

export interface AppState {
  profile: StudentProfile
  vibe: VibeTheme
  subjects: Subject[]
  timetable: TimetableSlot[]
  exceptions: CalendarException[]
  squad: SquadConfig
  alertLogs: AlertLog[]
}
