import * as React from "react"
import * as TabsPrimitive from "@radix-ui/react-tabs"
import { motion } from "motion/react"

import { cn } from "@/lib/utils"
import { SPRING } from "@/lib/motion"

// Wrapper que publica el valor activo (controlado o no) para que cada trigger
// sepa si es la pestaña activa y dibuje la píldora deslizante.
const TabsValueContext = React.createContext<string | undefined>(undefined)
const TabsIndicatorContext = React.createContext<string>("tabs-pill")

type TabsProps = React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root>

const Tabs = React.forwardRef<React.ElementRef<typeof TabsPrimitive.Root>, TabsProps>(
  ({ value, defaultValue, onValueChange, ...props }, ref) => {
    const [inner, setInner] = React.useState<string | undefined>(defaultValue)
    const current = value ?? inner

    const handleChange = React.useCallback(
      (next: string) => {
        if (value === undefined) setInner(next)
        onValueChange?.(next)
      },
      [value, onValueChange]
    )

    return (
      <TabsValueContext.Provider value={current}>
        <TabsPrimitive.Root ref={ref} value={current} onValueChange={handleChange} {...props} />
      </TabsValueContext.Provider>
    )
  }
)
Tabs.displayName = TabsPrimitive.Root.displayName

// Lista segmentada en píldora. `indicatorId` identifica la píldora animada (layoutId);
// dos listas en la misma vista deben usar ids distintos.
export interface TabsListProps extends React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> {
  indicatorId?: string
}

const TabsList = React.forwardRef<React.ElementRef<typeof TabsPrimitive.List>, TabsListProps>(
  ({ className, indicatorId, children, ...props }, ref) => (
    <TabsPrimitive.List
      ref={ref}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-hairline bg-surface-1 p-1",
        className
      )}
      {...props}
    >
      <TabsIndicatorContext.Provider value={indicatorId ?? "tabs-pill"}>
        {children}
      </TabsIndicatorContext.Provider>
    </TabsPrimitive.List>
  )
)
TabsList.displayName = TabsPrimitive.List.displayName

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, children, value, ...props }, ref) => {
  const activeValue = React.useContext(TabsValueContext)
  const indicatorId = React.useContext(TabsIndicatorContext)
  const active = activeValue === value

  return (
    <TabsPrimitive.Trigger
      ref={ref}
      value={value}
      className={cn(
        "relative inline-flex h-11 items-center justify-center whitespace-nowrap rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-foreground md:h-9",
        className
      )}
      {...props}
    >
      {active ? (
        <motion.span
          aria-hidden="true"
          layoutId={indicatorId}
          transition={SPRING}
          className="absolute inset-0 z-0 rounded-full border border-hairline-strong bg-surface-2"
        />
      ) : null}
      <span className="relative z-10 inline-flex items-center">{children}</span>
    </TabsPrimitive.Trigger>
  )
})
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:duration-200",
      className
    )}
    {...props}
  />
))
TabsContent.displayName = TabsPrimitive.Content.displayName

export { Tabs, TabsList, TabsTrigger, TabsContent }
