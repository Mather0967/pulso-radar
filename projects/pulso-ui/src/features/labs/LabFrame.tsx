import { forwardRef, useState } from 'react'
import { labDocument } from '@pulso-core/lab.mjs'
import type { Lab } from '@/data/types'

type LabFrameProps = { lab: Lab; token: string; id: string; title: string; className?: string }

/**
 * Iframe sandboxed del laboratorio (mismo sandbox que la vieja).
 * El documento se genera una vez por montaje: las filas viajan por postMessage y no recargan el iframe.
 * Para regenerarlo, el padre cambia la `key` (lab.id + token).
 */
export const LabFrame = forwardRef<HTMLIFrameElement, LabFrameProps>(function LabFrame(
  { lab, token, id, title, className },
  ref,
) {
  const [doc] = useState(() => labDocument(lab, token, window.RIVECT?.csrf ?? '') as string)
  return (
    <iframe
      ref={ref}
      id={id}
      title={title}
      sandbox="allow-scripts allow-forms allow-downloads"
      srcDoc={doc}
      data-lenis-prevent
      className={className}
    />
  )
})
