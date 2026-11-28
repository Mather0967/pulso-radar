import type { HTMLAttributes } from "react"

import { cn } from "@/lib/utils"

// Bloque de carga: superficie surface-2 con un brillo crema al 4 % que recorre el bloque
// (animate-shimmer, 1.6 s). Con reduced-motion queda estático.
function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "rounded-control bg-surface-2 bg-[linear-gradient(90deg,transparent_0%,rgba(247,245,239,0.04)_50%,transparent_100%)] bg-[length:200%_100%] animate-shimmer motion-reduce:animate-none",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
