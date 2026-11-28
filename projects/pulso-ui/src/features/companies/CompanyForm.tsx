import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { usePulso } from '@/data/store'
import { LIMITS } from '@/data/workspace'
import { safeUrl } from './model'

interface CompanyFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Se llama con el id de la empresa recién dada de alta. */
  onCreated: (companyId: string) => void
}

/** Alta manual (company-dialog / company-form). El estado vive en el cuerpo: cada apertura empieza limpia. */
export function CompanyForm({ open, onOpenChange, onCreated }: CompanyFormProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent id="company-dialog" className="surface max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <p className="eyebrow">ALTA MANUAL</p>
        <DialogTitle className="text-title text-ink">Agregar empresa</DialogTitle>
        <DialogDescription className="sr-only">Cargá los datos básicos de la empresa.</DialogDescription>
        {open && <CompanyFormBody onClose={() => onOpenChange(false)} onCreated={onCreated} />}
      </DialogContent>
    </Dialog>
  )
}

function CompanyFormBody({ onClose, onCreated }: { onClose: () => void; onCreated: (companyId: string) => void }) {
  const { state, dispatch } = usePulso()
  const [name, setName] = useState('')
  const [sector, setSector] = useState('')
  const [city, setCity] = useState('Rivera')
  const [website, setWebsite] = useState('')
  const [process, setProcess] = useState('')
  const [owner, setOwner] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Falta el nombre de la empresa.')
      return
    }
    if (state.portfolio.companies.length >= LIMITS.companies) {
      toast.error(`La cartera llegó al máximo de ${LIMITS.companies} empresas.`)
      return
    }
    const norm = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
    const twin = state.portfolio.companies.find((c) => norm(c.name) === norm(trimmedName))
    if (twin && !window.confirm(`Ya existe «${twin.name}» en la cartera. ¿Agregarla igual como otra empresa?`)) return
    const id = crypto.randomUUID()
    dispatch({
      type: 'company/add',
      company: {
        id,
        name: trimmedName,
        sector: sector.trim(),
        city: city.trim(),
        website: safeUrl(website),
        process: process.trim(),
        owner: owner.trim(),
        createdAt: new Date().toISOString(),
      },
    })
    toast.success('Empresa agregada a la cartera.')
    onClose()
    onCreated(id)
  }

  return (
    <form id="company-form" className="mt-5 flex flex-col gap-4" onSubmit={submit} noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="company-name">Nombre</Label>
        <Input
          id="company-name"
          maxLength={120}
          autoFocus
          value={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'company-form-error' : undefined}
          onChange={(e) => {
            setName(e.target.value)
            setError(null)
          }}
          required
        />
        {error && (
          <p id="company-form-error" role="alert" className="text-caption text-destructive">
            {error}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="company-sector">Sector</Label>
          <Input
            id="company-sector"
            placeholder="Retail, gastronomía, servicios…"
            value={sector}
            onChange={(e) => setSector(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="company-city">Ciudad</Label>
          <Input id="company-city" value={city} onChange={(e) => setCity(e.target.value)} />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="company-website">Sitio web</Label>
        <Input
          id="company-website"
          type="url"
          placeholder="https://"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="company-process">Proceso que parece manual</Label>
        <Textarea
          id="company-process"
          placeholder="Pedidos por WhatsApp, agenda manual, stock en planillas…"
          value={process}
          onChange={(e) => setProcess(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="company-owner">Responsable</Label>
        <Input id="company-owner" value={owner} onChange={(e) => setOwner(e.target.value)} />
      </div>

      <div className="flex justify-end">
        <Button type="submit">Guardar empresa</Button>
      </div>
    </form>
  )
}
