import React, { useCallback, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle } from 'lucide-react'

export default function useConfirmDialog() {
  const [dialog, setDialog] = useState(null)
  const resolver = useRef(null)

  const close = useCallback((confirmed) => {
    resolver.current?.(confirmed)
    resolver.current = null
    setDialog(null)
  }, [])

  const confirm = useCallback(({
    title = 'Are you sure?',
    message = 'This action cannot be undone.',
    confirmLabel = 'Delete',
  } = {}) => new Promise((resolve) => {
    resolver.current = resolve
    setDialog({ title, message, confirmLabel })
  }), [])

  const confirmationDialog = dialog ? createPortal((
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close(false)
      }}
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        className="w-full max-w-sm rounded-2xl border border-[#C1121F]/20 bg-white p-5 text-[#1A1816] shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-[#C1121F]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 id="confirm-dialog-title" className="font-bold text-base">{dialog.title}</h2>
            <p id="confirm-dialog-message" className="mt-1 text-sm leading-relaxed text-[#1A1816]/70">
              {dialog.message}
            </p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => close(false)}
            className="rounded-lg bg-stone-100 px-4 py-2 text-sm font-semibold text-[#1A1816] hover:bg-stone-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => close(true)}
            className="rounded-lg bg-[#C1121F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9E1B32]"
          >
            {dialog.confirmLabel}
          </button>
        </div>
      </section>
    </div>
  ), document.body) : null

  return { confirm, confirmationDialog }
}
