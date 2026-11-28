import * as React from "react"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const MOBILE_QUERY = "(max-width: 767px)"

// Toaster oscuro con los tokens del portal. Abajo a la derecha; centro en móvil.
// Los consumidores importan `toast` directamente desde 'sonner'.
const Toaster = ({ ...props }: ToasterProps) => {
  const [mobile, setMobile] = React.useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia(MOBILE_QUERY).matches : false
  )

  React.useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY)
    const onChange = () => setMobile(mq.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  return (
    <Sonner
      theme="dark"
      position={mobile ? "bottom-center" : "bottom-right"}
      closeButton
      className="toaster group"
      style={
        {
          // Mismo vidrio que `.material`: sonner pinta el fondo con estas variables, así que van con el valor del material.
          "--normal-bg": "rgba(15,29,38,.78)",
          "--normal-text": "#F7F5EF",
          "--normal-border": "rgba(247,245,239,.14)",
          "--success-bg": "rgba(15,29,38,.78)",
          "--success-text": "#F7F5EF",
          "--success-border": "hsl(var(--hecho, 152 55% 50%))",
          "--error-bg": "rgba(15,29,38,.78)",
          "--error-text": "#F7F5EF",
          "--error-border": "hsl(var(--destructive))",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "group toast material rounded-[14px] font-sans shadow-none",
          title: "text-sm font-medium text-foreground",
          description: "text-[13px] text-[#8AA2B0]",
          actionButton: "bg-secondary text-secondary-foreground",
          cancelButton: "bg-muted text-muted-foreground",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
