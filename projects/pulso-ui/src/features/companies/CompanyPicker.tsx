import { usePulso } from '@/data/store'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { isArchived } from './model'

/** Selector de empresas activas (las archivadas no se ofrecen). Contrato compartido con las vistas de expediente. */
export function CompanyPicker({ value, onChange }: { value: string | null; onChange: (id: string) => void }) {
  const { state } = usePulso()
  const companies = state.portfolio.companies.filter((company) => !isArchived(company))

  return (
    <Select value={value ?? ''} onValueChange={onChange} disabled={companies.length === 0}>
      <SelectTrigger aria-label="Empresa" className="w-full rounded-full md:w-72">
        <SelectValue placeholder={companies.length === 0 ? 'Sin empresas activas' : 'Elegí una empresa'} />
      </SelectTrigger>
      <SelectContent>
        {companies.map((company) => (
          <SelectItem key={company.id} value={company.id}>
            {company.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
