import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// Píldora tenue: fondo al 14 % del color de la variable, texto y punto del mismo tono.
// Colores vía variables CSS: --pulso, --landur, --studio, --retail, --general,
// --pendiente, --en-curso, --hecho, --bloqueado (valores HSL sin hsl()).
const badgeVariants = cva(
  "inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border border-transparent px-2.5 text-caption font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  {
    variants: {
      variant: {
        default: "bg-primary/15 text-[#FF9A63]",
        secondary: "bg-surface-2 text-foreground",
        outline: "border-hairline-strong text-foreground",
        destructive: "bg-destructive/15 text-destructive",

        pulso:
          "bg-[hsl(var(--pulso,186_52%_56%)/0.14)] text-foreground before:block before:size-1.5 before:shrink-0 before:rounded-full before:content-[''] before:bg-[hsl(var(--pulso,186_52%_56%))]",
        landur:
          "bg-[hsl(var(--landur,255_80%_74%)/0.14)] text-foreground before:block before:size-1.5 before:shrink-0 before:rounded-full before:content-[''] before:bg-[hsl(var(--landur,255_80%_74%))]",
        studio:
          "bg-[hsl(var(--studio,340_60%_68%)/0.14)] text-foreground before:block before:size-1.5 before:shrink-0 before:rounded-full before:content-[''] before:bg-[hsl(var(--studio,340_60%_68%))]",
        retail:
          "bg-[hsl(var(--retail,43_80%_62%)/0.14)] text-foreground before:block before:size-1.5 before:shrink-0 before:rounded-full before:content-[''] before:bg-[hsl(var(--retail,43_80%_62%))]",
        general:
          "bg-[hsl(var(--general,200_14%_62%)/0.14)] text-foreground before:block before:size-1.5 before:shrink-0 before:rounded-full before:content-[''] before:bg-[hsl(var(--general,200_14%_62%))]",

        pendiente:
          "bg-[hsl(var(--pendiente,200_14%_62%)/0.14)] text-[hsl(var(--pendiente,200_14%_62%))] before:block before:size-1.5 before:shrink-0 before:rounded-full before:content-[''] before:bg-current",
        en_curso:
          "bg-[hsl(var(--en-curso,205_80%_62%)/0.14)] text-[hsl(var(--en-curso,205_80%_62%))] before:block before:size-1.5 before:shrink-0 before:rounded-full before:content-[''] before:bg-current",
        hecho:
          "bg-[hsl(var(--hecho,152_55%_50%)/0.14)] text-[hsl(var(--hecho,152_55%_50%))] before:block before:size-1.5 before:shrink-0 before:rounded-full before:content-[''] before:bg-current",
        bloqueado:
          "bg-[hsl(var(--bloqueado,4_80%_66%)/0.14)] text-[hsl(var(--bloqueado,4_80%_66%))] before:block before:size-1.5 before:shrink-0 before:rounded-full before:content-[''] before:bg-current",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
