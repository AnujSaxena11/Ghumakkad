import { useState, useMemo } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  MapPin,
  ArrowRight,
  CheckCircle2,
  Clock,
  Users,
  Send,
  Inbox,
} from 'lucide-react'
import { parseTripDates } from '../services/communityService'

/**
 * CalendarTripWidget
 *
 * Fully synchronized with the active user's own hosted, joined, and completed trips.
 * Older dates strictly show ONLY completed trips that were successfully finished.
 */
export default function CalendarTripWidget({
  userTrips = [],
  onViewTrip,
  onOpenRequests,
  sentRequestCount = 0,
  receivedRequestCount = 0,
  className = '',
}) {
  // Real live system date
  const now = useMemo(() => new Date(), [])
  const realCurrentYear = now.getFullYear()
  const realCurrentMonth = now.getMonth()
  const realCurrentDay = now.getDate()

  // Selected calendar day and active viewing month/year
  const [currentMonthIdx, setCurrentMonthIdx] = useState(realCurrentMonth)
  const [currentYear, setCurrentYear] = useState(realCurrentYear)
  const [selectedDay, setSelectedDay] = useState(realCurrentDay)

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ]

  const monthName = monthNames[currentMonthIdx]

  // Exact date-keyed trip map (YYYY-M-D) built strictly from the active user's own trips
  const tripsByDate = useMemo(() => {
    const map = {}
    const todayMidnight = new Date(realCurrentYear, realCurrentMonth, realCurrentDay)

    for (const t of userTrips || []) {
      if (!t) continue
      const parsed = parseTripDates(t)
      if (!parsed || !parsed.isValid) continue

      const start = new Date(parsed.start.getFullYear(), parsed.start.getMonth(), parsed.start.getDate())
      const end = new Date(parsed.end.getFullYear(), parsed.end.getMonth(), parsed.end.getDate())
      if (end < start) continue

      const code = t.code || t.id || 'EXP'
      const route = t.route || t.fromTo || t.destination || 'Planned Expedition'
      const explorers = t.memberCount || t.members?.length || t.members || 4
      const isTripCompleted = Boolean(t.isCompleted || t.status === 'completed' || end < todayMidnight)

      const cursor = new Date(start)
      const totalDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1)
      const dateSpan = `${start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
      let guard = 0
      while (cursor <= end && guard < 31) {
        const yr = cursor.getFullYear()
        const mo = cursor.getMonth()
        const dy = cursor.getDate()
        const isPastDay = cursor < todayMidnight
        const isToday = cursor.getTime() === todayMidnight.getTime()

        map[`${yr}-${mo}-${dy}`] = {
          code,
          title: t.title || t.name || 'Expedition',
          route,
          time: isTripCompleted || isPastDay ? 'Completed' : isToday ? 'Active Today' : 'Scheduled Departure',
          category: t.category || (t.userRole === 'Admin' ? 'Hosted Trip' : 'Joined Trip'),
          status: isTripCompleted || isPastDay ? 'Completed' : isToday ? 'Active Today' : 'Scheduled',
          explorers,
          dayNumber: guard + 1,
          totalDays,
          dateSpan,
          isCompleted: isTripCompleted || isPastDay,
        }

        cursor.setDate(cursor.getDate() + 1)
        guard += 1
      }
    }

    return map
  }, [userTrips, realCurrentYear, realCurrentMonth, realCurrentDay])

  // Look up trip on the exact selected date
  const rawTrip = tripsByDate[`${currentYear}-${currentMonthIdx}-${selectedDay}`] || null

  // Ensure strict status: ANY date in the past is STRICTLY 'Completed'
  const currentTrip = useMemo(() => {
    if (!rawTrip) return null
    const selectedDateMidnight = new Date(currentYear, currentMonthIdx, selectedDay)
    const todayMidnight = new Date(realCurrentYear, realCurrentMonth, realCurrentDay)
    const isPast = selectedDateMidnight < todayMidnight
    const isToday = selectedDateMidnight.getTime() === todayMidnight.getTime()

    return {
      ...rawTrip,
      isCompleted: isPast,
      status: isPast ? 'Completed' : isToday ? 'Active Today' : 'Upcoming',
    }
  }, [rawTrip, currentYear, currentMonthIdx, selectedDay, realCurrentYear, realCurrentMonth, realCurrentDay])

  // Dynamically compute the 7x5 or 7x6 calendar cells
  const calendarCells = useMemo(() => {
    const daysInMonth = new Date(currentYear, currentMonthIdx + 1, 0).getDate()
    const firstDayOfWeek = new Date(currentYear, currentMonthIdx, 1).getDay()
    // Adjust for Monday start (0=Mon, 6=Sun)
    const startOffset = (firstDayOfWeek + 6) % 7
    const daysInPrevMonth = new Date(currentYear, currentMonthIdx, 0).getDate()

    const cells = []
    const todayMidnight = new Date(realCurrentYear, realCurrentMonth, realCurrentDay)

    // 1. Previous month trailing days
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i
      cells.push({
        day: d,
        isPrev: true,
        hatched: true,
        isPast: true,
        isClickable: false,
      })
    }

    // 2. Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const cellDate = new Date(currentYear, currentMonthIdx, d)
      const isPast = cellDate < todayMidnight
      const isToday =
        currentYear === realCurrentYear &&
        currentMonthIdx === realCurrentMonth &&
        d === realCurrentDay
      const trip = tripsByDate[`${currentYear}-${currentMonthIdx}-${d}`]

      // Past days are only clickable if they had a recorded completed trip
      const isClickable = !isPast || !!trip

      cells.push({
        day: d,
        isCurrent: true,
        isPast,
        isToday,
        isClickable,
        hasTrip: !!trip,
        isCompletedTrip: isPast && !!trip,
        dot: isToday ? 'gold' : trip ? (isPast ? 'emerald' : 'purple') : null,
      })
    }

    // 3. Next month leading days to complete grid
    const totalSlots = cells.length <= 35 ? 35 : 42
    const remaining = totalSlots - cells.length
    for (let d = 1; d <= remaining; d++) {
      cells.push({
        day: d,
        isNext: true,
        hatched: true,
        isPast: false,
        isClickable: false,
      })
    }

    return cells
  }, [currentYear, currentMonthIdx, realCurrentYear, realCurrentMonth, realCurrentDay, tripsByDate])

  const weekDays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']

  const handlePrevMonth = () => {
    let nextM = currentMonthIdx - 1
    let nextY = currentYear
    if (nextM < 0) {
      nextM = 11
      nextY -= 1
    }
    setCurrentMonthIdx(nextM)
    setCurrentYear(nextY)
    setSelectedDay(1)
  }

  const handleNextMonth = () => {
    let nextM = currentMonthIdx + 1
    let nextY = currentYear
    if (nextM > 11) {
      nextM = 0
      nextY += 1
    }
    setCurrentMonthIdx(nextM)
    setCurrentYear(nextY)
    setSelectedDay(1)
  }

  const handleResetToday = () => {
    setCurrentMonthIdx(realCurrentMonth)
    setCurrentYear(realCurrentYear)
    setSelectedDay(realCurrentDay)
  }

  const handleDayClick = (cell) => {
    if (!cell.isClickable) return
    setSelectedDay(cell.day)
  }

  // Warm Ivory / Cream Sandstone palette (default brand theme)
  const styles = {
    cardBg: 'bg-gradient-to-br from-[#FFFDF8] via-[#FAF3E5] to-[#F5E7CE] text-[#1A1816] border-[#C1121F]/20',
    weekdayCapsule: 'bg-[#FAF0DD] text-[#1A1816]/75 border border-[#1A1816]/8 shadow-2xs',
    hatchedTile: 'opacity-35 bg-[repeating-linear-gradient(135deg,rgba(193,18,31,0.08)_0px,rgba(193,18,31,0.08)_2px,transparent_2px,transparent_6px)] text-[#1A1816]/35',
    pastNonClickableTile: 'opacity-40 bg-[#F5ECE0]/60 text-[#1A1816]/40 border-[#C1121F]/8 cursor-default',
    pastWithTripTile: 'bg-[#F2F7F2] hover:bg-[#EBF3EB] text-emerald-800 border border-emerald-600/30 cursor-pointer shadow-2xs',
    normalTile: 'bg-[#FFFDF9] hover:bg-[#FFF8EE] text-[#1A1816] border-[#C1121F]/14 shadow-[0_1px_3px_rgba(120,0,0,0.04)] cursor-pointer hover:scale-105 active:scale-95',
    scheduledTile: 'bg-[#F6EEFF] hover:bg-[#EDE0FF] text-[#1A1816] border-[#8B5CF6]/35 shadow-[0_1px_3px_rgba(139,92,246,0.08)] cursor-pointer hover:scale-105 active:scale-95',
    todayTile: 'border-2 border-[#C1121F] bg-[#FFF5E5] text-[#C1121F] font-black shadow-xs ring-1 ring-[#C1121F]/20',
    activeTile: 'bg-gradient-to-br from-[#C1121F] via-[#A8101C] to-[#780000] text-[#FDF0D5] font-black shadow-md ring-2 ring-[#C1121F]/30',
    drawerBg: 'bg-[#FFFDF9] border-[#C1121F]/25 text-[#1A1816] shadow-xs',
  }

  return (
    <div
      className={`rounded-3xl p-4 sm:p-5 flex flex-col justify-between border shadow-sm transition-all relative overflow-hidden ${styles.cardBg} ${className}`}
      style={{
        boxShadow: '0 8px 24px -8px rgba(120, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
      }}
    >
      <div>
        {/* Memories-Style Cursive Heading */}
        <div className="mb-2">
          <h2
            className="text-white text-4xl sm:text-5xl font-bold tracking-wide select-none leading-none"
            style={{
              fontFamily: "'Caveat', cursive",
              WebkitTextStroke: '1.3px #000000',
              paintOrder: 'stroke fill',
              textShadow: '1px 1px 0px #000, 2px 2px 0px #000, 3px 3px 0px #000, 4px 4px 0px #000, 5px 5px 0px #000, 0 8px 16px rgba(0,0,0,0.45)',
            }}
          >
            Calendar
          </h2>
        </div>

        {/* Sub-Header: Month Title + Today + Nav Arrows */}
        <div className="flex items-center justify-between pb-3 border-b mb-3 border-black/8">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-[#C1121F]/10 flex items-center justify-center text-[#C1121F]">
              <CalendarIcon className="w-3.5 h-3.5" />
            </div>
            <h3 className="font-brand font-black text-sm sm:text-base tracking-tight leading-none">
              {monthName}, {currentYear}
            </h3>
            <button
              type="button"
              onClick={handleResetToday}
              className="px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-all cursor-pointer bg-[#FFFDF9] hover:bg-[#FFF7E8] text-[#1A1816] border border-[#C1121F]/20 shadow-2xs"
            >
              Today
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer hover:bg-[#C1121F]/10 text-[#1A1816]"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              className="w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer hover:bg-[#C1121F]/10 text-[#1A1816]"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Weekday Capsules Row */}
        <div className="grid grid-cols-7 gap-1.5 mb-2">
          {weekDays.map((wd) => (
            <div
              key={wd}
              className={`py-1.5 rounded-xl text-center font-mono text-[9.5px] font-bold tracking-wider uppercase ${styles.weekdayCapsule}`}
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Elongated Calendar Day Squircle Grid */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2 my-1.5">
          {calendarCells.map((cell, idx) => {
            const isSelected = cell.day === selectedDay && cell.isCurrent
            const isToday = cell.isToday && !isSelected

            let tileClass = `${cell.hasTrip ? styles.scheduledTile : styles.normalTile} border`
            if (cell.hatched) {
              tileClass = styles.hatchedTile
            } else if (isSelected) {
              tileClass = styles.activeTile
            } else if (isToday) {
              tileClass = styles.todayTile
            } else if (cell.isPast) {
              tileClass = cell.hasTrip ? styles.pastWithTripTile : styles.pastNonClickableTile
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={!cell.isClickable}
                onClick={() => handleDayClick(cell)}
                className={`h-9 sm:h-10 rounded-xl flex items-center justify-center relative transition-all group ${tileClass}`}
                title={
                  cell.isToday
                    ? 'Today'
                    : cell.isCompletedTrip
                    ? `Completed expedition on day ${cell.day}`
                    : cell.hasTrip
                    ? `Expedition on day ${cell.day}`
                    : `Day ${cell.day}`
                }
              >
                <span className="text-[11px] font-bold leading-none">
                  {cell.day}
                </span>

                {/* Event status indicator dots */}
                {cell.dot === 'purple' && (
                  <span className="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-[#8B5CF6] shadow-xs" />
                )}
                {cell.dot === 'gold' && (
                  <span className="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-[#F5B82E] shadow-xs" />
                )}
                {cell.dot === 'emerald' && (
                  <span className="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-600 shadow-xs" />
                )}
              </button>
            )
          })}
        </div>

        <div className="mt-2 pt-2 border-t grid grid-cols-2 gap-2 border-black/8">
          <button
            type="button"
            onClick={() => onOpenRequests?.('sent')}
            className="min-w-0 flex items-center justify-center gap-1.5 rounded-xl border border-[#C1121F]/20 bg-white/80 px-2 py-2 text-[10px] font-bold text-[#C1121F] hover:bg-white transition-colors"
          >
            <Send className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Sent Requests</span>
            <span className="rounded-full bg-[#C1121F]/10 px-1.5 py-0.5 text-[9px]">{sentRequestCount}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenRequests?.('received')}
            className="min-w-0 flex items-center justify-center gap-1.5 rounded-xl bg-[#C1121F] px-2 py-2 text-[10px] font-bold text-[#FDF0D5] hover:bg-[#9E1B32] transition-colors"
          >
            <Inbox className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Incoming</span>
            <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[9px]">{receivedRequestCount}</span>
          </button>
        </div>
      </div>

      {/* Selected-day expedition details */}
      <div className="mt-2 shrink-0">
        <div className={`p-2.5 rounded-xl border ${styles.drawerBg} animate-in fade-in duration-200`}>
          {currentTrip ? (
            <div className="space-y-1.5">
                {/* Header row: Day + Status + Explorers */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="px-2 py-0.5 rounded-full bg-[#C1121F] text-[#FDF0D5] text-[9px] font-black uppercase tracking-wider shrink-0">
                      {selectedDay} {monthName.slice(0, 3)}
                    </span>
                    <span
                      className={`text-[10px] font-bold flex items-center gap-1 truncate ${
                        currentTrip.isCompleted ? 'text-emerald-700' : 'text-[#C1121F]'
                      }`}
                    >
                      {currentTrip.isCompleted ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 stroke-[2.5] shrink-0" />
                          <span>Completed</span>
                        </>
                      ) : (
                        <span>
                          ● {currentTrip.status}
                          {currentTrip.totalDays > 1 ? ` · Day ${currentTrip.dayNumber}/${currentTrip.totalDays}` : ''}
                        </span>
                      )}
                    </span>
                  </div>
                  <span className="text-[9.5px] font-mono font-semibold flex items-center gap-1 shrink-0 text-[#1A1816]/75">
                    <Users className="w-2.5 h-2.5 text-[#C1121F]" />
                    <span>{currentTrip.explorers}</span>
                  </span>
                </div>

                {/* Expedition Title */}
                <div>
                  <h4 className="font-brand font-black text-xs sm:text-[13px] leading-snug truncate text-[#1A1816]">
                    {currentTrip.title}
                  </h4>
                  <p className="text-[10px] flex items-center gap-1 mt-0.5 font-medium text-[#1A1816]/75">
                    <MapPin className="w-2.5 h-2.5 text-[#C1121F] shrink-0" />
                    <span className="truncate">{currentTrip.route}</span>
                  </p>
                </div>

                {/* Status / View Trip Action */}
                <div className="pt-2 border-t flex items-center justify-between gap-2 border-black/8">
                  <span className="text-[9.5px] font-bold font-mono flex items-center gap-1 truncate text-[#C1121F]">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span className="truncate">
                      {currentTrip.isCompleted ? 'Concluded & Documented' : currentTrip.dateSpan || currentTrip.time}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={() => onViewTrip && onViewTrip(currentTrip)}
                    className="px-3.5 py-1 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] text-[#FDF0D5] text-[10.5px] font-bold tracking-wide shadow-2xs hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center gap-1 shrink-0"
                  >
                    <span>{currentTrip.isCompleted ? 'View Logged Trip' : 'View Trip'}</span>
                    <ArrowRight className="w-3 h-3 stroke-[2.5]" />
                  </button>
                </div>
            </div>
          ) : (
            <div className="py-2 px-2 text-center">
              <p className="text-[11px] font-bold text-[#1A1816]">
                No expeditions on {selectedDay} {monthName}
              </p>
              <p className="text-[9.5px] mt-0.5 text-[#1A1816]/65">
                Free day with no scheduled travel.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
