import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// Un solo primario (default) por vista. Píldora mandarina sin sombra ni glow.
// Alto 44 en móvil (touch), 36 en escritorio.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-[color,background-color,border-color,transform] duration-200 ease-[var(--ease-spring)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "rounded-full bg-primary text-[#0A151C] hover:bg-[#E6621B] disabled:bg-surface-2 disabled:text-[#8AA2B0] disabled:opacity-100",
        secondary:
          "rounded-full border border-hairline-strong bg-surface-2 text-foreground hover:bg-[#172d39]",
        outline:
          "rounded-control border border-hairline-strong bg-transparent text-foreground hover:bg-surface-2",
        ghost: "rounded-control text-foreground hover:bg-surface-2",
        destructive:
          "rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-4 py-2 md:h-9",
        sm: "h-10 px-3 md:h-8",
        lg: "h-11 px-8",
        icon: "size-11 rounded-full md:size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = "button", ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
