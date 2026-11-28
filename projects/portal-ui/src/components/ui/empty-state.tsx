import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

export interface EmptyStateProps {
  /** Icono (lucide, tamaño 16 se aplica solo). */
  icon?: ReactNode
  title: string
  /** Máx. 2 líneas. */
  description?: string
  /** Un botón, por ejemplo «Crear trabajo». */
  action?: ReactNode
  className?: string
}

// Estado vacío centrado: icono en círculo de filete (48), título headline, texto body secundario.
export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 px-6 py-10 text-center",
        className
      )}
    >
      {icon ? (
        <div
          aria-hidden="true"
          className="mb-1 flex size-12 items-center justify-center rounded-full border border-hairline-strong bg-surface-1 text-[#8AA2B0] [&_svg]:size-4"
        >
          {icon}
        </div>
      ) : null}
      <p className="text-headline font-semibold text-foreground">{title}</p>
      {description ? (
        <p className="line-clamp-2 max-w-sm text-body text-[#8AA2B0]">{description}</p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  )
}
