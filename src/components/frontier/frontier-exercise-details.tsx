"use client"

import { useLayoutEffect, useRef } from "react"
import { ChevronDown, Pencil, Timer, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatFrontierLastTried, getFrontierLastTried } from "@/lib/frontier-attempts"
import { getFrontierExerciseStructure } from "@/lib/frontier-structure"
import { formatFrontierChange, getCurrentFrontierChange } from "@/lib/frontier-utils"
import { FrontierExercise } from "@/types/frontier"
import { FrontierAttemptButton } from "./frontier-attempt-button"
import { FrontierEffortUndo } from "./frontier-effort-undo"
import { FrontierHistoryList } from "./frontier-history-list"

interface FrontierExerciseDetailsProps {
  exercise: FrontierExercise
  onClose: () => void
  onEdit: () => void
  onTime: () => void
  timerInUse: boolean
  restTimer: React.ReactNode
  onSetAttemptToday: (tried: boolean) => Promise<void>
  onUndoEffort: (attemptId: string) => Promise<void>
}

export function FrontierExerciseDetails({
  exercise, onClose, onEdit, onTime, timerInUse, restTimer, onSetAttemptToday, onUndoEffort,
}: FrontierExerciseDetailsProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    return () => dialog.close()
  }, [])

  const { name, equipment, bodyPart } = getFrontierExerciseStructure(exercise)
  const current = getCurrentFrontierChange(exercise.metric, exercise.changes)
  const lastTried = getFrontierLastTried(exercise)

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="frontier-details-title"
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none items-end justify-center overflow-hidden overscroll-contain bg-transparent p-0 text-slate-900 backdrop:bg-slate-950/45 backdrop:backdrop-blur-[2px] open:flex sm:items-center"
    >
      <section className="flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-[#fffdf7] shadow-2xl sm:rounded-3xl">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b-2 border-indigo-200 px-5 py-4">
          <div className="max-h-[35dvh] min-w-0 overflow-y-auto">
            <p className="break-words text-xs font-semibold text-indigo-600">
              {equipment ?? "Unassigned station"}{bodyPart && ` · ${bodyPart}`}{exercise.unilateral && " · Unilateral"}
            </p>
            <h2 id="frontier-details-title" className="mt-1 break-words font-serif text-2xl font-bold leading-tight">
              {name}
            </h2>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close exercise details" className="size-11 text-slate-500">
            <X aria-hidden="true" />
          </Button>
        </header>

        <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-500">{exercise.unilateral ? "Weaker-side frontier" : "Current frontier"}</p>
              <p className="mt-1 break-words font-mono text-xl font-bold text-indigo-950">
                {formatFrontierChange(exercise.metric, current, exercise.loadBasis)}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={onEdit} className="min-h-11 border-indigo-200 text-indigo-700">
              <Pencil aria-hidden="true" />Edit or add mark
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={onTime}
              disabled={timerInUse}
              className="h-11 flex-1 bg-indigo-600 text-white hover:bg-indigo-700"
            >
              <Timer aria-hidden="true" />{timerInUse ? "Timer in use" : "Time this exercise"}
            </Button>
            <FrontierAttemptButton exercise={exercise} onSetToday={onSetAttemptToday} />
          </div>
          <p className="text-xs text-slate-500">
            {formatFrontierLastTried(lastTried)}
            {lastTried && <time dateTime={lastTried}> · {new Date(lastTried).toLocaleDateString()}</time>}
          </p>
          {restTimer}
          <FrontierEffortUndo exercise={exercise} onUndo={onUndoEffort} />
          {exercise.changes.length > 0 && (
            <details className="group border-t border-indigo-100">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-semibold text-slate-700 [&::-webkit-details-marker]:hidden">
                History ({exercise.changes.length})
                <ChevronDown aria-hidden="true" className="h-4 w-4 text-slate-400 group-open:rotate-180" />
              </summary>
              <FrontierHistoryList metric={exercise.metric} changes={exercise.changes} currentId={current?.id} loadBasis={exercise.loadBasis} />
            </details>
          )}
        </div>
      </section>
    </dialog>
  )
}
