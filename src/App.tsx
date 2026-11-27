import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  ArrowCounterClockwise,
  ArrowLeft,
  ArrowRight,
  Buildings,
  CalendarBlank,
  ChartBar,
  Check,
  Clock,
  FolderSimple,
  Globe,
  House,
  ListChecks,
  MapPin,
  Plus,
  Trash,
  Users,
} from '@phosphor-icons/react'
import { detectLang, useDict, type Lang } from './i18n'

type View = 'studio' | 'planner' | 'calendar' | 'tasks' | 'projects' | 'team' | 'reports'
type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri'
type EventType = 'review' | 'deadline' | 'siteVisit'

interface Task {
  id: string
  title: string
  project: string
  day: DayKey
  assignee: string
  done: boolean
}

interface Project {
  name: string
  progress: number
  lead: string
  status: 'onTrack' | 'atRisk'
  deadline: string
}

interface TeamMember {
  name: string
  role: string
  status: 'inOffice' | 'remote'
  work: string
}

interface CalEvent {
  title: string
  type: EventType
  time: string
}

const DAYS: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri']
const STATE_KEY = 'talmo-state-v1'
const LANG_KEY = 'talmo-lang'

const PROJECTS: Project[] = [
  { name: 'Riverside Library', progress: 68, lead: 'Mara Ellison', status: 'onTrack', deadline: '12 Dec 2026' },
  { name: 'Northgate Housing', progress: 42, lead: 'Jonas Beck', status: 'onTrack', deadline: '28 Jan 2027' },
  { name: 'Harbor Pavilion', progress: 81, lead: 'Priya Nair', status: 'onTrack', deadline: '05 Dec 2026' },
  { name: 'Old Mill Conversion', progress: 23, lead: 'Tomás Rivera', status: 'atRisk', deadline: '19 Feb 2027' },
]

const TEAM: TeamMember[] = [
  { name: 'Mara Ellison', role: 'Principal', status: 'inOffice', work: 'Riverside Library' },
  { name: 'Jonas Beck', role: 'Architect', status: 'inOffice', work: 'Northgate Housing' },
  { name: 'Priya Nair', role: 'Architect', status: 'remote', work: 'Harbor Pavilion' },
  { name: 'Tomás Rivera', role: 'Interior Designer', status: 'inOffice', work: 'Old Mill Conversion' },
  { name: 'Sofia Lindqvist', role: 'Visualizer', status: 'remote', work: 'Riverside Library' },
  { name: 'Omar Haddad', role: 'Architect', status: 'inOffice', work: 'Harbor Pavilion' },
]

const HOURS: { project: string; hours: number }[] = [
  { project: 'Riverside Library', hours: 46 },
  { project: 'Northgate Housing', hours: 38 },
  { project: 'Harbor Pavilion', hours: 29 },
  { project: 'Old Mill Conversion', hours: 17 },
]

const CAL_EVENTS: Record<number, CalEvent[]> = {
  2: [{ title: 'Riverside Library — client call', type: 'review', time: '10:00' }],
  4: [{ title: 'Harbor Pavilion — structural review', type: 'review', time: '14:00' }],
  6: [{ title: 'Northgate Housing — planning submission', type: 'deadline', time: '17:00' }],
  9: [{ title: 'Old Mill — site visit', type: 'siteVisit', time: '09:30' }],
  11: [{ title: 'Riverside Library — facade review', type: 'review', time: '11:00' }],
  13: [{ title: 'Harbor Pavilion — model photos due', type: 'deadline', time: '16:00' }],
  16: [{ title: 'Northgate Housing — site visit', type: 'siteVisit', time: '10:00' }],
  18: [{ title: 'Old Mill Conversion — heritage review', type: 'review', time: '13:00' }],
  20: [{ title: 'Riverside Library — cost plan deadline', type: 'deadline', time: '17:00' }],
  23: [{ title: 'Harbor Pavilion — client presentation', type: 'review', time: '15:00' }],
  25: [{ title: 'Northgate Housing — site report due', type: 'deadline', time: '12:00' }],
  27: [{ title: 'Riverside Library — massing model due', type: 'deadline', time: '16:00' }],
  30: [{ title: 'Library massing review', type: 'review', time: '10:00' }],
}

const DEFAULT_TASKS: Task[] = [
  { id: 't1', title: 'Finalise facade material board', project: 'Riverside Library', day: 'mon', assignee: 'Mara Ellison', done: true },
  { id: 't2', title: 'Update sun study for the reading room', project: 'Riverside Library', day: 'mon', assignee: 'Sofia Lindqvist', done: false },
  { id: 't3', title: 'Coordinate structural grid with engineer', project: 'Harbor Pavilion', day: 'tue', assignee: 'Priya Nair', done: false },
  { id: 't4', title: 'Prepare planning submission pack', project: 'Northgate Housing', day: 'tue', assignee: 'Jonas Beck', done: true },
  { id: 't5', title: 'Model the courtyard in 1:200', project: 'Harbor Pavilion', day: 'wed', assignee: 'Omar Haddad', done: false },
  { id: 't6', title: 'Survey notes — Old Mill roof structure', project: 'Old Mill Conversion', day: 'wed', assignee: 'Tomás Rivera', done: false },
  { id: 't7', title: 'Client presentation deck, v3', project: 'Harbor Pavilion', day: 'thu', assignee: 'Priya Nair', done: false },
  { id: 't8', title: 'Unit mix spreadsheet for Northgate', project: 'Northgate Housing', day: 'thu', assignee: 'Jonas Beck', done: false },
  { id: 't9', title: 'Massing model for library review', project: 'Riverside Library', day: 'fri', assignee: 'Mara Ellison', done: false },
  { id: 't10', title: 'Interior palette for the mill apartments', project: 'Old Mill Conversion', day: 'fri', assignee: 'Tomás Rivera', done: false },
  { id: 't11', title: 'Render the pavilion at dusk', project: 'Harbor Pavilion', day: 'fri', assignee: 'Sofia Lindqvist', done: true },
  { id: 't12', title: 'Check fire strategy with consultant', project: 'Northgate Housing', day: 'wed', assignee: 'Jonas Beck', done: false },
]

function loadTasks(): Task[] {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Task[]
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // fall through to defaults
  }
  return DEFAULT_TASKS
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => detectLang())
  const { t } = useDict(lang)
  const [view, setView] = useState<View>('studio')
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks())
  const [selectedDay, setSelectedDay] = useState<number>(27)
  const [showNextDetail, setShowNextDetail] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newProject, setNewProject] = useState(PROJECTS[0].name)
  const [newDay, setNewDay] = useState<DayKey>('mon')
  const [newAssignee, setNewAssignee] = useState(TEAM[0].name)

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, lang)
      localStorage.setItem(STATE_KEY, JSON.stringify(tasks))
    } catch {
      // storage unavailable
    }
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang, tasks])

  const inToday = useMemo(() => TEAM.filter((m) => m.status === 'inOffice').length, [])
  const deadlinesThisWeek = useMemo(
    () =>
      Object.entries(CAL_EVENTS).filter(
        ([d, evs]) => Number(d) >= 23 && Number(d) <= 30 && evs.some((e) => e.type === 'deadline'),
      ).length,
    [],
  )
  const completedCount = tasks.filter((x) => x.done).length

  const moveTask = (id: string, dir: -1 | 1) => {
    setTasks((prev) =>
      prev.map((x) => {
        if (x.id !== id) return x
        const idx = DAYS.indexOf(x.day)
        const next = idx + dir
        if (next < 0 || next >= DAYS.length) return x
        return { ...x, day: DAYS[next] }
      }),
    )
  }

  const moveTaskTo = (id: string, day: DayKey) => {
    setTasks((prev) => prev.map((x) => (x.id === id ? { ...x, day } : x)))
  }

  const toggleTask = (id: string) => {
    setTasks((prev) => prev.map((x) => (x.id === id ? { ...x, done: !x.done } : x)))
  }

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((x) => x.id !== id))
  }

  const addTask = () => {
    const title = newTitle.trim()
    if (!title) return
    const task: Task = {
      id: `t-${Date.now()}`,
      title,
      project: newProject,
      day: newDay,
      assignee: newAssignee,
      done: false,
    }
    setTasks((prev) => [task, ...prev])
    setNewTitle('')
  }

  const resetDemo = () => setTasks(DEFAULT_TASKS)

  const switchLang = (l: Lang) => setLang(l)

  const navItems: { id: View; label: string; icon: ReactNode }[] = [
    { id: 'studio', label: t('nav.studio'), icon: <House size={20} /> },
    { id: 'planner', label: t('nav.planner'), icon: <CalendarBlank size={20} /> },
    { id: 'calendar', label: t('nav.calendar'), icon: <CalendarBlank size={20} /> },
    { id: 'tasks', label: t('nav.tasks'), icon: <ListChecks size={20} /> },
    { id: 'projects', label: t('nav.projects'), icon: <FolderSimple size={20} /> },
    { id: 'team', label: t('nav.team'), icon: <Users size={20} /> },
    { id: 'reports', label: t('nav.reports'), icon: <ChartBar size={20} /> },
  ]

  const eventTypeLabel = (type: EventType) =>
    type === 'review' ? t('common.review') : type === 'deadline' ? t('common.deadline') : t('common.siteVisit')

  const eventTypeColor = (type: EventType) =>
    type === 'review'
      ? 'bg-[#1A1A1A] text-white'
      : type === 'deadline'
        ? 'bg-[#8A6D4B] text-white'
        : 'bg-[#D8D2C4] text-[#1A1A1A]'

  const maxHours = Math.max(...HOURS.map((h) => h.hours))
  const upcomingDeadlines = Object.entries(CAL_EVENTS)
    .flatMap(([d, evs]) => evs.filter((e) => e.type === 'deadline').map((e) => ({ day: Number(d), ...e })))
    .sort((a, b) => a.day - b.day)

  const novFirstWeekday = 0 // 1 November 2026 is a Sunday
  const calCells: (number | null)[] = [
    ...Array.from({ length: novFirstWeekday }, () => null),
    ...Array.from({ length: 30 }, (_, i) => i + 1),
  ]
  const weekdayKeys = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const

  return (
    <div className="min-h-screen bg-[#EDE8DF] text-[#1A1A1A] flex">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 bg-[#F5F2EC] border-e border-[#D8D2C4] flex flex-col min-h-screen sticky top-0 h-screen">
        <div className="px-5 pt-6 pb-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#1A1A1A] text-[#EDE8DF] flex items-center justify-center font-extrabold text-lg">
              T
            </span>
            <div>
              <p className="font-extrabold text-lg leading-tight">{t('app.name')}</p>
              <p className="text-xs text-[#6B6560]">{t('app.tagline')}</p>
            </div>
          </div>
          <span className="inline-block mt-4 text-[11px] font-bold uppercase tracking-wide bg-[#D8D2C4] text-[#1A1A1A] rounded-full px-2.5 py-1">
            {t('app.demo')}
          </span>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-start transition-colors ${
                view === item.id ? 'bg-[#1A1A1A] text-white' : 'hover:bg-[#EDE8DF] text-[#1A1A1A]'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6B6560]">
            <Globe size={16} />
            {t('common.language')}
          </div>
          <div className="flex rounded-lg overflow-hidden border border-[#D8D2C4]">
            <button
              onClick={() => switchLang('en')}
              className={`flex-1 py-1.5 text-xs font-bold ${lang === 'en' ? 'bg-[#1A1A1A] text-white' : 'bg-white'}`}
            >
              {t('common.english')}
            </button>
            <button
              onClick={() => switchLang('ar')}
              className={`flex-1 py-1.5 text-xs font-bold ${lang === 'ar' ? 'bg-[#1A1A1A] text-white' : 'bg-white'}`}
            >
              {t('common.arabic')}
            </button>
          </div>
          <button
            onClick={resetDemo}
            className="w-full flex items-center justify-center gap-2 text-xs font-semibold text-[#6B6560] hover:text-[#1A1A1A] py-1.5"
          >
            <ArrowCounterClockwise size={14} />
            {t('common.resetDemo')}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 px-8 py-8">
        {view === 'studio' && (
          <section>
            <h1 className="text-2xl font-extrabold">{t('studio.title')}</h1>
            <p className="text-sm text-[#6B6560] mt-1">{t('studio.subtitle')}</p>

            <div className="grid grid-cols-3 gap-4 mt-6">
              {[
                { label: t('studio.statsActive'), value: PROJECTS.length },
                { label: t('studio.statsInToday'), value: inToday },
                { label: t('studio.statsDeadlines'), value: deadlinesThisWeek },
              ].map((s) => (
                <div key={s.label} className="bg-white rounded-2xl border border-[#D8D2C4] p-5">
                  <p className="text-3xl font-extrabold">{s.value}</p>
                  <p className="text-sm text-[#6B6560] mt-1">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-5 gap-4 mt-4">
              <div className="col-span-3 bg-white rounded-2xl border border-[#D8D2C4] p-5">
                <h2 className="font-bold text-lg">{t('studio.todayTitle')}</h2>
                <table className="w-full mt-4 text-sm">
                  <thead>
                    <tr className="text-start text-[#6B6560] border-b border-[#EDE8DF]">
                      <th className="text-start font-semibold py-2 pe-3">{t('studio.tableName')}</th>
                      <th className="text-start font-semibold py-2 pe-3">{t('studio.tableWork')}</th>
                      <th className="text-start font-semibold py-2">{t('studio.tableStatus')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TEAM.map((m) => (
                      <tr key={m.name} className="border-b border-[#F5F2EC] last:border-0">
                        <td className="py-3 pe-3 font-semibold">{m.name}</td>
                        <td className="py-3 pe-3 text-[#6B6560]">{m.work}</td>
                        <td className="py-3">
                          <span
                            className={`text-xs font-bold rounded-full px-2.5 py-1 ${
                              m.status === 'inOffice' ? 'bg-[#1A1A1A] text-white' : 'bg-[#D8D2C4] text-[#1A1A1A]'
                            }`}
                          >
                            {m.status === 'inOffice' ? t('common.inOffice') : t('common.remote')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="col-span-2 space-y-4">
                <div className="bg-white rounded-2xl border border-[#D8D2C4] p-5">
                  <h2 className="font-bold text-lg">{t('studio.portfolioTitle')}</h2>
                  <div className="space-y-4 mt-4">
                    {PROJECTS.map((p) => (
                      <div key={p.name}>
                        <div className="flex justify-between text-sm">
                          <span className="font-semibold">{p.name}</span>
                          <span className="font-bold">{p.progress}%</span>
                        </div>
                        <div className="h-2 bg-[#EDE8DF] rounded-full mt-1.5 overflow-hidden">
                          <div className="h-full bg-[#1A1A1A] rounded-full" style={{ width: `${p.progress}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#1A1A1A] text-white rounded-2xl p-5">
                  <h2 className="font-bold text-lg">{t('studio.nextTitle')}</h2>
                  <p className="flex items-center gap-2 text-sm text-[#D8D2C4] mt-3">
                    <CalendarBlank size={16} />
                    {t('studio.nextDate')}
                  </p>
                  <p className="flex items-center gap-2 text-sm text-[#D8D2C4] mt-1">
                    <Clock size={16} />
                    {t('studio.nextTime')}
                  </p>
                  <button
                    onClick={() => setShowNextDetail((v) => !v)}
                    className="mt-4 bg-white text-[#1A1A1A] text-sm font-bold rounded-lg px-4 py-2 hover:bg-[#EDE8DF]"
                  >
                    {t('studio.nextButton')}
                  </button>
                  {showNextDetail && (
                    <div className="mt-4 bg-white/10 rounded-xl p-4 text-sm leading-relaxed">
                      <p>{t('studio.nextDesc')}</p>
                      <ul className="mt-3 space-y-1.5 text-[#D8D2C4]">
                        <li>· Riverside Library — massing model 1:200</li>
                        <li>· Facade options A, B and C</li>
                        <li>· Sun study for the reading room</li>
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {view === 'planner' && (
          <section>
            <h1 className="text-2xl font-extrabold">{t('planner.title')}</h1>
            <p className="text-sm text-[#6B6560] mt-1">{t('planner.subtitle')}</p>
            <div className="grid grid-cols-5 gap-4 mt-6 items-start">
              {DAYS.map((day) => (
                <div key={day} className="bg-[#F5F2EC] rounded-2xl border border-[#D8D2C4] p-3 min-h-64">
                  <h2 className="font-bold text-sm px-1 pb-3">{t(`days.${day}`)}</h2>
                  <div className="space-y-3">
                    {tasks.filter((x) => x.day === day).length === 0 && (
                      <p className="text-xs text-[#6B6560] px-1 py-2">{t('planner.noTasks')}</p>
                    )}
                    {tasks
                      .filter((x) => x.day === day)
                      .map((task) => (
                        <article
                          key={task.id}
                          className={`bg-white rounded-xl border border-[#D8D2C4] p-3 ${task.done ? 'opacity-60' : ''}`}
                        >
                          <p className={`text-sm font-semibold leading-snug ${task.done ? 'line-through' : ''}`}>
                            {task.title}
                          </p>
                          <p className="text-xs text-[#6B6560] mt-1">{task.project}</p>
                          <p className="text-xs text-[#6B6560]">{task.assignee}</p>
                          <div className="flex items-center gap-1.5 mt-3">
                            <button
                              onClick={() => moveTask(task.id, -1)}
                              disabled={DAYS.indexOf(day) === 0}
                              aria-label={t('common.moveLeft')}
                              className="w-7 h-7 rounded-lg bg-[#EDE8DF] hover:bg-[#D8D2C4] flex items-center justify-center disabled:opacity-30"
                            >
                              <ArrowLeft size={14} />
                            </button>
                            <button
                              onClick={() => moveTask(task.id, 1)}
                              disabled={DAYS.indexOf(day) === DAYS.length - 1}
                              aria-label={t('common.moveRight')}
                              className="w-7 h-7 rounded-lg bg-[#EDE8DF] hover:bg-[#D8D2C4] flex items-center justify-center disabled:opacity-30"
                            >
                              <ArrowRight size={14} />
                            </button>
                            <select
                              value={task.day}
                              onChange={(e) => moveTaskTo(task.id, e.target.value as DayKey)}
                              aria-label={t('common.moveTo')}
                              className="flex-1 min-w-0 text-xs font-semibold bg-[#EDE8DF] rounded-lg px-2 py-1.5 border border-transparent"
                            >
                              {DAYS.map((d) => (
                                <option key={d} value={d}>
                                  {t('common.moveTo')} · {t(`days.${d}`)}
                                </option>
                              ))}
                            </select>
                          </div>
                        </article>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {view === 'calendar' && (
          <section>
            <h1 className="text-2xl font-extrabold">{t('calendar.title')}</h1>
            <p className="text-sm text-[#6B6560] mt-1">{t('calendar.subtitle')}</p>
            <div className="bg-white rounded-2xl border border-[#D8D2C4] p-5 mt-6">
              <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-[#6B6560] pb-3">
                {weekdayKeys.map((w) => (
                  <div key={w}>{t(`weekdays.${w}`)}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {calCells.map((day, i) =>
                  day === null ? (
                    <div key={`blank-${i}`} />
                  ) : (
                    <button
                      key={day}
                      onClick={() => setSelectedDay(day)}
                      className={`aspect-square rounded-xl border text-sm font-bold flex flex-col items-center justify-center gap-1 ${
                        selectedDay === day
                          ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                          : 'bg-[#F5F2EC] border-[#EDE8DF] hover:border-[#1A1A1A]'
                      }`}
                    >
                      {day}
                      {CAL_EVENTS[day] && (
                        <span className="flex gap-1">
                          {CAL_EVENTS[day].map((e, j) => (
                            <span
                              key={j}
                              className={`w-2 h-2 rounded-full ${
                                e.type === 'review' ? 'bg-[#8A6D4B]' : e.type === 'deadline' ? 'bg-[#B3402E]' : 'bg-[#6B8A6D]'
                              } ${selectedDay === day ? 'ring-1 ring-white' : ''}`}
                            />
                          ))}
                        </span>
                      )}
                    </button>
                  ),
                )}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#D8D2C4] p-5 mt-4">
              <h2 className="font-bold text-lg">
                {t('calendar.eventsTitle')} — {selectedDay} Nov 2026
              </h2>
              {CAL_EVENTS[selectedDay] ? (
                <ul className="mt-3 space-y-2">
                  {CAL_EVENTS[selectedDay].map((e, i) => (
                    <li key={i} className="flex items-center gap-3 text-sm">
                      <span className={`text-xs font-bold rounded-full px-2.5 py-1 ${eventTypeColor(e.type)}`}>
                        {eventTypeLabel(e.type)}
                      </span>
                      <span className="font-semibold">{e.title}</span>
                      <span className="text-[#6B6560] ms-auto flex items-center gap-1">
                        <Clock size={14} />
                        {e.time}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#6B6560] mt-3">{t('calendar.noEvents')}</p>
              )}
            </div>
          </section>
        )}

        {view === 'tasks' && (
          <section>
            <h1 className="text-2xl font-extrabold">{t('tasks.title')}</h1>
            <p className="text-sm text-[#6B6560] mt-1">{t('tasks.subtitle')}</p>

            <div className="bg-white rounded-2xl border border-[#D8D2C4] p-5 mt-6">
              <h2 className="font-bold">{t('tasks.formTitle')}</h2>
              <div className="grid grid-cols-4 gap-3 mt-4">
                <label className="col-span-2 block">
                  <span className="text-xs font-bold text-[#6B6560]">{t('tasks.formTitleLabel')}</span>
                  <input
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addTask()}
                    placeholder={t('tasks.formTitlePlaceholder')}
                    className="mt-1 w-full rounded-lg border border-[#D8D2C4] bg-[#F5F2EC] px-3 py-2 text-sm outline-none focus:border-[#1A1A1A]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-bold text-[#6B6560]">{t('tasks.formProject')}</span>
                  <select
                    value={newProject}
                    onChange={(e) => setNewProject(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D8D2C4] bg-[#F5F2EC] px-3 py-2 text-sm"
                  >
                    {PROJECTS.map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-bold text-[#6B6560]">{t('tasks.formDay')}</span>
                  <select
                    value={newDay}
                    onChange={(e) => setNewDay(e.target.value as DayKey)}
                    className="mt-1 w-full rounded-lg border border-[#D8D2C4] bg-[#F5F2EC] px-3 py-2 text-sm"
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>
                        {t(`days.${d}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-bold text-[#6B6560]">{t('tasks.formAssignee')}</span>
                  <select
                    value={newAssignee}
                    onChange={(e) => setNewAssignee(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D8D2C4] bg-[#F5F2EC] px-3 py-2 text-sm"
                  >
                    {TEAM.map((m) => (
                      <option key={m.name} value={m.name}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex items-end">
                  <button
                    onClick={addTask}
                    disabled={!newTitle.trim()}
                    className="w-full flex items-center justify-center gap-2 bg-[#1A1A1A] text-white text-sm font-bold rounded-lg px-4 py-2 disabled:opacity-40"
                  >
                    <Plus size={16} />
                    {t('tasks.addButton')}
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#D8D2C4] p-5 mt-4">
              <p className="text-sm font-bold">
                {completedCount} / {tasks.length} {t('tasks.completed')}
              </p>
              {tasks.length === 0 ? (
                <p className="text-sm text-[#6B6560] mt-3">{t('tasks.empty')}</p>
              ) : (
                <ul className="mt-3 divide-y divide-[#F5F2EC]">
                  {tasks.map((task) => (
                    <li key={task.id} className="flex items-center gap-3 py-3">
                      <button
                        onClick={() => toggleTask(task.id)}
                        aria-label={task.done ? t('tasks.markUndone') : t('tasks.markDone')}
                        className={`w-6 h-6 shrink-0 rounded-md border-2 flex items-center justify-center ${
                          task.done ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white' : 'border-[#D8D2C4] bg-white'
                        }`}
                      >
                        {task.done && <Check size={14} weight="bold" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-semibold ${task.done ? 'line-through text-[#6B6560]' : ''}`}>
                          {task.title}
                        </p>
                        <p className="text-xs text-[#6B6560]">
                          {task.project} · {t(`days.${task.day}`)} · {task.assignee}
                        </p>
                      </div>
                      <button
                        onClick={() => deleteTask(task.id)}
                        aria-label={t('common.delete')}
                        className="w-8 h-8 rounded-lg bg-[#EDE8DF] hover:bg-[#D8D2C4] flex items-center justify-center shrink-0"
                      >
                        <Trash size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {view === 'projects' && (
          <section>
            <h1 className="text-2xl font-extrabold">{t('projects.title')}</h1>
            <p className="text-sm text-[#6B6560] mt-1">{t('projects.subtitle')}</p>
            <div className="grid grid-cols-2 gap-4 mt-6">
              {PROJECTS.map((p) => (
                <article key={p.name} className="bg-white rounded-2xl border border-[#D8D2C4] p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-bold text-lg flex items-center gap-2">
                      <Buildings size={20} />
                      {p.name}
                    </h2>
                    <span
                      className={`text-xs font-bold rounded-full px-2.5 py-1 shrink-0 ${
                        p.status === 'onTrack' ? 'bg-[#1A1A1A] text-white' : 'bg-[#B3402E] text-white'
                      }`}
                    >
                      {p.status === 'onTrack' ? t('common.onTrack') : t('common.atRisk')}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm mt-4">
                    <span className="font-semibold">{t('projects.progress')}</span>
                    <span className="font-bold">{p.progress}%</span>
                  </div>
                  <div className="h-2 bg-[#EDE8DF] rounded-full mt-1.5 overflow-hidden">
                    <div className="h-full bg-[#1A1A1A] rounded-full" style={{ width: `${p.progress}%` }} />
                  </div>
                  <dl className="grid grid-cols-2 gap-3 mt-4 text-sm">
                    <div>
                      <dt className="text-xs text-[#6B6560] font-bold">{t('projects.lead')}</dt>
                      <dd className="font-semibold mt-0.5">{p.lead}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#6B6560] font-bold">{t('projects.deadline')}</dt>
                      <dd className="font-semibold mt-0.5">{p.deadline}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          </section>
        )}

        {view === 'team' && (
          <section>
            <h1 className="text-2xl font-extrabold">{t('team.title')}</h1>
            <p className="text-sm text-[#6B6560] mt-1">{t('team.subtitle')}</p>
            <div className="bg-white rounded-2xl border border-[#D8D2C4] p-5 mt-6">
              <ul className="divide-y divide-[#F5F2EC]">
                {TEAM.map((m) => (
                  <li key={m.name} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
                    <span className="w-11 h-11 rounded-full bg-[#1A1A1A] text-white flex items-center justify-center font-extrabold shrink-0">
                      {m.name.split(' ').map((w) => w[0]).join('')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{m.name}</p>
                      <p className="text-sm text-[#6B6560]">{m.work}</p>
                    </div>
                    <span className="text-sm font-semibold text-[#6B6560] hidden sm:block">{m.role}</span>
                    <span
                      className={`text-xs font-bold rounded-full px-2.5 py-1 shrink-0 ${
                        m.status === 'inOffice' ? 'bg-[#1A1A1A] text-white' : 'bg-[#D8D2C4] text-[#1A1A1A]'
                      }`}
                    >
                      {m.status === 'inOffice' ? t('common.inOffice') : t('common.remote')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {view === 'reports' && (
          <section>
            <h1 className="text-2xl font-extrabold">{t('reports.title')}</h1>
            <p className="text-sm text-[#6B6560] mt-1">{t('reports.subtitle')}</p>
            <div className="grid grid-cols-2 gap-4 mt-6">
              <div className="bg-white rounded-2xl border border-[#D8D2C4] p-5">
                <h2 className="font-bold text-lg">{t('reports.hoursTitle')}</h2>
                <div className="space-y-4 mt-4">
                  {HOURS.map((h) => (
                    <div key={h.project}>
                      <div className="flex justify-between text-sm">
                        <span className="font-semibold">{h.project}</span>
                        <span className="font-bold">
                          {h.hours} {t('reports.hoursUnit')}
                        </span>
                      </div>
                      <div className="h-3 bg-[#EDE8DF] rounded-full mt-1.5 overflow-hidden">
                        <div
                          className="h-full bg-[#1A1A1A] rounded-full"
                          style={{ width: `${Math.round((h.hours / maxHours) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-[#D8D2C4] p-5">
                  <h2 className="font-bold text-lg">{t('reports.completedTitle')}</h2>
                  <p className="text-4xl font-extrabold mt-3">
                    {completedCount}
                    <span className="text-lg text-[#6B6560] font-bold"> / {tasks.length}</span>
                  </p>
                  <p className="text-sm text-[#6B6560] mt-1">{t('tasks.completed')}</p>
                </div>
                <div className="bg-white rounded-2xl border border-[#D8D2C4] p-5">
                  <h2 className="font-bold text-lg">{t('reports.deadlinesTitle')}</h2>
                  <ul className="mt-3 space-y-2">
                    {upcomingDeadlines.map((d, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm">
                        <MapPin size={15} className="text-[#6B6560] shrink-0" />
                        <span className="font-semibold">{d.title}</span>
                        <span className="text-[#6B6560] ms-auto shrink-0">{d.day} Nov · {d.time}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
