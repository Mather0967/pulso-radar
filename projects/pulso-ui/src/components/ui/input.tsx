import * as React from "react"

import { cn } from "@/lib/utils"

// Alto 44 en móvil, 36 en escritorio. Campo sobre surface-1 con filete fuerte;
// foco: filete mandarina + anillo de 2 px al 30 %.
const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        className={cn(
          type && ["date", "time", "datetime-local", "month", "week"].includes(type) && "[color-scheme:dark]",
          "flex h-11 w-full min-w-0 rounded-control border border-hairline-strong bg-surface-1 px-3 py-2 text-sm text-foreground transition-[border-color,box-shadow] duration-150 file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[#8AA2B0] focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-50 md:h-9",
          className
        )}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
