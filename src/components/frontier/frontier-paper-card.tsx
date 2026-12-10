"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import {
  Accessibility,
  Cable,
  ChevronDown,
  ChevronRight,
  Columns3,
  Dumbbell,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Timer,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatFrontierChange, getCurrentFrontierChange } from "@/lib/frontier-utils"
import { getFrontierLastTried, getFrontierRecency } from "@/lib/frontier-attempts"
import { getFrontierExerciseStructure } from "@/lib/frontier-structure"
import { FrontierBodyPart, FrontierCard, FrontierExercise } from "@/types/frontier"

const RECENCY_DOT_COLORS = {
  recent: "bg-emerald-600",
  aging: "bg-amber-500",
  stale: "bg-rose-400",
  unknown: "bg-slate-400",
}

interface FrontierPaperCardProps {
  card: FrontierCard
  onViewExercise: (exercise: FrontierExercise) => void
  onEditExercise: (exercise: FrontierExercise) => void
  onAddExercise: () => void
  onOpenCardMenu: () => void
  onOpenTimer: () => void
  timerInUse: boolean
  onSwipe: (direction: "previous" | "next") => void
}

export function FrontierPaperCard({
  card,
  onViewExercise,
  onEditExercise,
  onAddExercise,
  onOpenCardMenu,
  onOpenTimer,
  timerInUse,
  onSwipe,
}: FrontierPaperCardProps) {
  const touchStart = useRef<React.Touch | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState("")
  const [station, setStation] = useState("")
  const [collapsedEquipment, setCollapsedEquipment] = useState<Set<string>>(new Set())
  const equipmentGroups = useMemo(() => groupExercises(card.exercises), [card.exercises])
  const selectedStation = equipmentGroups.length > 1 && equipmentGroups.some((group) => group.name === station) ? station : ""
  const filtering = Boolean(selectedStation || query.trim())
  const visibleGroups = useMemo(
    () => filterGroups(equipmentGroups, selectedStation, query),
    [equipmentGroups, selectedStation, query]
  )
  const today = useLocalToday()

  const resetListScroll = () => {
    if (listRef.current) listRef.current.scrollTop = 0
  }

  const handleTouchStart = (event: React.TouchEvent) => {
    const inFilter = event.target instanceof Element && event.target.closest("input, select")
    touchStart.current = inFilter ? null : event.changedTouches[0]
  }

  const handleTouchEnd = (event: React.TouchEvent) => {
    const start = touchStart.current
    touchStart.current = null
    if (!start) return
    const end = event.changedTouches[0]
    const distance = end.clientX - start.clientX
    if (Math.abs(distance) < 55 || Math.abs(distance) <= Math.abs(end.clientY - start.clientY)) return
    event.preventDefault()
    onSwipe(distance > 0 ? "previous" : "next")
  }

  return (
    <div className="relative mx-auto w-full max-w-xl px-0 sm:px-4">
      <div className="absolute inset-x-6 top-2 h-full rotate-2 rounded-[26px] border border-slate-300/70 bg-[#f5f0e5] shadow-sm sm:inset-x-9" />
      <div className="absolute inset-x-4 top-1 h-full -rotate-1 rounded-[26px] border border-slate-300/80 bg-[#faf6ed] shadow-sm sm:inset-x-7" />

      <article
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative flex max-h-[72dvh] min-h-[clamp(24rem,72dvh,32rem)] touch-pan-y flex-col overflow-hidden rounded-[26px] border border-slate-300 bg-[#fffdf7] shadow-[0_22px_60px_-28px_rgba(15,23,42,0.6)] sm:max-h-[68dvh] sm:min-h-[clamp(24rem,68dvh,32rem)]"
      >
        <div className="border-b-2 border-indigo-300/70 px-5 pb-3 pt-5">
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 flex-1 text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-500">
              Spline Fitness · Frontier Card
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenTimer}
              className="shrink-0 border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50"
              aria-label={timerInUse ? "Open active timer" : "Open timer"}
            >
              <Timer aria-hidden="true" className="mr-1.5 h-4 w-4" />
              Timer
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onOpenCardMenu}
              className="shrink-0 text-slate-500 hover:bg-indigo-50"
              aria-label={`Card settings for ${card.name}`}
            >
              <MoreHorizontal className="h-5 w-5" />
            </Button>
          </div>
          <h2 className="mt-2 break-words font-serif text-2xl font-bold leading-tight text-slate-900">{card.name}</h2>
        </div>

        {card.exercises.length > 0 && (
          <div className="flex shrink-0 items-center gap-2 border-b border-indigo-100 px-3 py-2 sm:px-5">
            {equipmentGroups.length > 1 && (
              <div className="relative max-w-[46%]">
                <select
                  aria-label="Filter by station"
                  value={selectedStation}
                  onChange={(event) => {
                    setStation(event.target.value)
                    resetListScroll()
                  }}
                  className="h-11 max-w-full appearance-none truncate rounded-md border border-indigo-200 bg-indigo-50 py-1 pl-3 pr-7 text-base font-medium text-indigo-800 focus-visible:outline-indigo-500 sm:text-sm"
                >
                  <option value="">All stations</option>
                  {equipmentGroups.map((group) => <option key={group.name} value={group.name}>{group.name}</option>)}
                </select>
                <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-600" />
              </div>
            )}
            <div className="relative min-w-0 flex-1">
              <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                aria-label="Search exercises"
                placeholder="Find exercise"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  resetListScroll()
                }}
                onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur() }}
                enterKeyHint="done"
                autoComplete="off"
                className="h-11 bg-white pl-8"
              />
            </div>
          </div>
        )}

        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {card.exercises.length === 0 ? (
            <button
              type="button"
              onClick={onAddExercise}
              className="flex min-h-56 w-full flex-col items-center justify-center px-8 text-center"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed border-indigo-300 bg-indigo-50 text-indigo-600">
                <Plus className="h-5 w-5" />
              </span>
              <span className="mt-3 text-sm font-semibold text-slate-700">Add the first exercise</span>
              <span className="mt-1 max-w-xs text-xs leading-relaxed text-slate-400">
                This card only changes when an exercise moves forward.
              </span>
            </button>
          ) : (
            <div>
              {visibleGroups.length === 0 && (
                <div className="px-4 py-8 text-center">
                  <p role="status" className="text-sm text-slate-600">No matching exercises.</p>
                  <Button variant="link" className="text-indigo-700" onClick={() => {
                    setQuery("")
                    setStation("")
                    resetListScroll()
                  }}>
                    Clear filters
                  </Button>
                </div>
              )}
              {visibleGroups.map((equipmentGroup, equipmentIndex) => {
                const collapsed = !filtering && collapsedEquipment.has(equipmentGroup.name)
                const Heading = filtering ? "h3" : "button"
                const equipmentId = `frontier-equipment-${toDomId(equipmentGroup.name)}-${equipmentIndex}`

                return (
                  <section key={equipmentGroup.name} className="border-b border-indigo-200/80 last:border-b-0">
                    <Heading
                      type={filtering ? undefined : "button"}
                      onClick={filtering ? undefined : () => {
                        setCollapsedEquipment((current) => {
                          const next = new Set(current)
                          if (next.has(equipmentGroup.name)) next.delete(equipmentGroup.name)
                          else next.add(equipmentGroup.name)
                          return next
                        })
                      }}
                      aria-expanded={filtering ? undefined : !collapsed}
                      aria-controls={filtering ? undefined : equipmentId}
                      aria-label={`${equipmentGroup.name}, ${equipmentGroup.exerciseCount} exercise${equipmentGroup.exerciseCount === 1 ? "" : "s"}`}
                      className="flex w-full items-center gap-2 bg-indigo-50/70 px-3 py-2 text-left text-indigo-950 transition-colors enabled:hover:bg-indigo-100/70 sm:px-5"
                    >
                      <EquipmentIcon name={equipmentGroup.name} />
                      <span className="min-w-0 flex-1 truncate text-xs font-bold uppercase tracking-[0.12em]">
                        {equipmentGroup.name}
                      </span>
                      <span className="text-[10px] font-semibold text-indigo-400">
                        {equipmentGroup.exerciseCount}
                      </span>
                      {!filtering && <ChevronDown
                        aria-hidden="true"
                        className={`h-3.5 w-3.5 shrink-0 text-indigo-400 transition-transform ${collapsed ? "-rotate-90" : ""}`}
                      />}
                    </Heading>

                    {!collapsed && (
                      <div id={equipmentId}>
                        {equipmentGroup.bodyPartGroups.map((bodyPartGroup) => (
                          <section key={bodyPartGroup.name}>
                            <div className="flex items-center gap-2 px-3 pb-1 pt-2.5 sm:px-5">
                              <p className="shrink-0 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                                {bodyPartGroup.name}
                              </p>
                              <span className="h-px flex-1 bg-slate-200/80" />
                            </div>

                            <ol>
                              {bodyPartGroup.exercises.map(({ exercise, displayName }) => {
                                const currentChange = getCurrentFrontierChange(exercise.metric, exercise.changes)
                                const lastTried = getFrontierLastTried(exercise)
                                const recency = getFrontierRecency(lastTried, today)

                                return (
                                  <li key={exercise.id} className="border-b border-sky-200/80">
                                    <div className="grid grid-cols-[minmax(0,1fr)_2.75rem] items-stretch">
                                      <button
                                        type="button"
                                        onClick={(event) => {
                                          event.currentTarget.focus({ preventScroll: true })
                                          onViewExercise(exercise)
                                        }}
                                        aria-haspopup="dialog"
                                        className="group grid min-h-14 min-w-0 grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-center gap-2 py-2.5 pl-3 pr-1 text-left transition-colors hover:bg-indigo-50/60 focus-visible:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400 sm:pl-5"
                                      >
                                        <span className="flex min-w-0 items-start gap-2" title={recency.description}>
                                          <span aria-hidden="true" className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${RECENCY_DOT_COLORS[recency.tone]}`} />
                                          <span className="min-w-0">
                                            <span className="block break-words text-sm font-semibold leading-snug text-slate-800">{displayName}</span>
                                            <span className="mt-0.5 block text-[11px] font-medium tabular-nums leading-snug text-slate-500">
                                              {exercise.unilateral && <span className="font-semibold text-indigo-700">Unilateral · </span>}
                                              <span aria-hidden="true">{recency.shortLabel}</span>
                                              <span className="sr-only">{recency.description}</span>
                                            </span>
                                          </span>
                                        </span>
                                        <span className="flex min-w-0 items-center justify-end gap-1.5">
                                          <span className="min-w-0 break-words text-right font-mono text-sm font-bold text-indigo-950 transition-colors group-hover:text-indigo-700">
                                            {formatFrontierChange(exercise.metric, currentChange, exercise.loadBasis)}
                                          </span>
                                          <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                        </span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onEditExercise(exercise)}
                                        aria-label={`Edit ${displayName}`}
                                        className="flex min-h-11 items-center justify-center text-indigo-500 transition-colors hover:bg-indigo-50 hover:text-indigo-800 focus-visible:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400"
                                      >
                                        <Pencil aria-hidden="true" className="h-4 w-4" />
                                      </button>
                                    </div>
                                  </li>
                                )
                              })}
                            </ol>
                          </section>
                        ))}
                      </div>
                    )}
                  </section>
                )
              })}
            </div>
          )}
        </div>

        {card.exercises.length > 0 && (
          <button
            type="button"
            onClick={onAddExercise}
            className="flex min-h-14 items-center justify-center gap-2 border-t border-indigo-200 bg-indigo-50/50 px-5 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-100/70"
          >
            <Plus className="h-4 w-4" />
            Add exercise
          </button>
        )}
      </article>
    </div>
  )
}

/** Refresh dates at local midnight and when returning to an open card. */
function useLocalToday() {
  const [today, setToday] = useState(() => new Date())
  useEffect(() => {
    let timeout: number
    const schedule = () => {
      const now = new Date()
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      timeout = window.setTimeout(refresh, midnight.getTime() - now.getTime() + 100)
    }
    const refresh = () => {
      window.clearTimeout(timeout)
      setToday(new Date())
      schedule()
    }
    const onVisible = () => { if (document.visibilityState === "visible") refresh() }
    schedule()
    window.addEventListener("focus", refresh)
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      window.clearTimeout(timeout)
      window.removeEventListener("focus", refresh)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [])
  return today
}

interface ExerciseDisplay {
  exercise: FrontierExercise
  displayName: string
}

interface BodyPartGroup {
  name: FrontierBodyPart | "Uncategorized"
  exercises: ExerciseDisplay[]
}

interface EquipmentGroup {
  name: string
  bodyPartGroups: BodyPartGroup[]
  exerciseCount: number
}

function groupExercises(exercises: FrontierExercise[]): EquipmentGroup[] {
  const groups = new Map<string, EquipmentGroup>()

  Array.from(exercises)
    .sort((a, b) => a.order - b.order)
    .forEach((exercise) => {
      const structure = getFrontierExerciseStructure(exercise)
      const equipmentName = structure.equipment ?? "Unassigned station"
      const bodyPartName = structure.bodyPart ?? "Uncategorized"
      const equipmentKey = equipmentName.toLocaleLowerCase()
      let equipmentGroup = groups.get(equipmentKey)
      if (!equipmentGroup) {
        equipmentGroup = { name: equipmentName, bodyPartGroups: [], exerciseCount: 0 }
        groups.set(equipmentKey, equipmentGroup)
      }

      let bodyPartGroup = equipmentGroup.bodyPartGroups.find(
        (candidate) => candidate.name === bodyPartName
      )
      if (!bodyPartGroup) {
        bodyPartGroup = { name: bodyPartName, exercises: [] }
        equipmentGroup.bodyPartGroups.push(bodyPartGroup)
      }

      bodyPartGroup.exercises.push({ exercise, displayName: structure.name })
      equipmentGroup.exerciseCount += 1
    })

  return [...groups.values()]
}

function filterGroups(groups: EquipmentGroup[], station: string, query: string): EquipmentGroup[] {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
  const stations = station ? groups.filter((group) => group.name === station) : groups
  if (!terms.length) return stations

  return stations.flatMap((group) => {
    const bodyPartGroups = group.bodyPartGroups.flatMap((bodyPart) => {
      const exercises = bodyPart.exercises.filter(({ displayName }) => {
        const text = `${group.name} ${bodyPart.name} ${displayName}`.toLocaleLowerCase()
        return terms.every((term) => text.includes(term))
      })
      return exercises.length ? [{ ...bodyPart, exercises }] : []
    })
    const exerciseCount = bodyPartGroups.reduce((count, part) => count + part.exercises.length, 0)
    return exerciseCount ? [{ ...group, bodyPartGroups, exerciseCount }] : []
  })
}

function EquipmentIcon({ name }: { name: string }) {
  const normalized = name.toLocaleLowerCase()
  const Icon = normalized.includes("bodyweight")
    ? Accessibility
    : normalized.includes("cable")
      ? Cable
      : normalized.includes("rack")
        ? Columns3
        : Dumbbell

  return <Icon aria-hidden="true" className="h-4 w-4 shrink-0 text-indigo-500" />
}

function toDomId(value: string): string {
  return value.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}
