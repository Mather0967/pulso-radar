import { safeUrl } from '@pulso-core/core.mjs'
import { Badge } from '@/components/ui/badge'

// Forma del informe que devuelve el servidor (validado por analysis-core). Todo es opcional: un informe
// guardado puede venir de una versión anterior y la vista no debe romperse.
export interface ReportData {
  generatedAt?: string
  model?: string
  summary?: string
  identity?: { status?: string; reason?: string; sourceIds?: string[] }
  search?: { requested?: boolean; confirmed?: boolean; warning?: string }
  facts?: { text: string; sourceIds: string[] }[]
  channels?: { platform: string; url: string; reason: string; sourceIds: string[] }[]
  automation?: { process?: string; proposal?: string; validation?: string }
  benchmarks?: { company: string; automation: string; evidence: string; transferable: string; limits: string; sourceIds: string[] }[]
  risks?: { kind: string; title: string; description: string; prevention: string; pilotCheck: string; sourceIds: string[] }[]
  missing?: string[]
  sources?: { id: string; url: string; title: string; publisher: string; excerpt: string; date: string | null; trace: string }[]
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

function formatDate(value: string | undefined): string {
  if (!value) return ''
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('es-UY')
}

function identityLabel(status: string | undefined): string {
  if (status === 'likely') return 'Coincidencia probable'
  if (status === 'not_found') return 'Empresa no identificada'
  return 'Identidad por validar'
}

/** Informe de investigación. Sin dangerouslySetInnerHTML: todo el texto viene como nodos React. */
export function ReportView({ report }: { report: ReportData }) {
  const sources = report.sources ?? []
  const sourceMap = new Map(sources.map((s) => [s.id, s]))

  // Referencias [id] enlazadas solo si la URL es http(s) y la fuente existe en el informe.
  const refs = (ids: string[] | undefined) =>
    (ids ?? []).map((id, index) => {
      const source = sourceMap.get(id)
      const href = source ? safeUrl(source.url) : ''
      return href ? (
        <a key={`${id}-${index}`} href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-4 hover:underline">
          [{id}]
        </a>
      ) : (
        <span key={`${id}-${index}`}>[{id}]</span>
      )
    })

  const generated = formatDate(report.generatedAt)

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        {generated && (
          <p className="text-caption text-[#8AA2B0]">
            Informe: {generated}
            {report.model ? ` · ${report.model}` : ''} · Fuentes pendientes de revisión humana.
          </p>
        )}
      </header>

      <section className="surface rounded-card p-5" aria-labelledby="report-01">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 id="report-01" className="text-headline font-semibold text-foreground">
            01 · Empresa y presencia digital
          </h3>
          <Badge variant="outline">{identityLabel(report.identity?.status)}</Badge>
        </div>
        <p className="text-body text-foreground">{report.summary}</p>
        {report.search?.requested === false && (
          <p className="mt-2 text-body text-[#FF762E]">Análisis de datos aportados: no se consultó internet.</p>
        )}
        {report.search?.warning && <p className="mt-2 text-caption text-[#8AA2B0]">{report.search.warning}</p>}
        <div className="mt-3 rounded-control border border-hairline p-3 text-body text-foreground">
          {report.identity?.reason} {refs(report.identity?.sourceIds)}
        </div>
        {report.search?.requested !== false && !report.search?.confirmed && (
          <p className="mt-2 text-body text-[#FF762E]">
            El proveedor no devolvió metadatos que permitan confirmar la ejecución de búsqueda. Las referencias requieren
            comprobación.
          </p>
        )}

        <div className="mt-4 space-y-2">
          {(report.facts ?? []).length ? (
            report.facts!.map((fact, index) => (
              <p key={index} className="text-body text-foreground">
                {fact.text} {refs(fact.sourceIds)}
              </p>
            ))
          ) : (
            <p className="text-body text-[#8AA2B0]">No se encontraron hechos atribuibles con suficiente evidencia.</p>
          )}
        </div>

        <h4 className="mt-5 text-body font-semibold text-foreground">Canales candidatos · validar que sean de esta empresa</h4>
        <div className="mt-2 grid gap-3 md:grid-cols-2">
          {(report.channels ?? []).length ? (
            report.channels!.map((channel, index) => {
              const href = safeUrl(channel.url)
              const body = (
                <>
                  <b className="block text-foreground">{channel.platform}</b>
                  <span className="block text-caption text-[#8AA2B0]">{channel.reason}</span>
                  <small className="block text-caption text-[#8AA2B0]">{hostOf(channel.url)}</small>
                </>
              )
              return href ? (
                <a key={index} href={href} target="_blank" rel="noopener noreferrer" className="surface rounded-control p-3 hover:border-hairline-strong">
                  {body}
                </a>
              ) : (
                <div key={index} className="surface rounded-control p-3">
                  {body}
                </div>
              )
            })
          ) : (
            <p className="text-body text-[#8AA2B0]">
              No se identificaron canales con fuente; esto no demuestra que no existan.
            </p>
          )}
        </div>
      </section>

      {report.automation && (
        <section className="surface rounded-card p-5" aria-labelledby="report-02">
          <h3 id="report-02" className="text-headline font-semibold text-foreground">
            02 · Automatización propuesta
          </h3>
          <h4 className="mt-2 text-body font-semibold text-foreground">{report.automation.process}</h4>
          <p className="mt-1 text-body text-foreground">{report.automation.proposal}</p>
          <p className="mt-2 text-body text-foreground">
            <b>Antes del piloto:</b> {report.automation.validation}
          </p>
        </section>
      )}

      <section className="surface rounded-card p-5" aria-labelledby="report-04">
        <h3 id="report-04" className="text-headline font-semibold text-foreground">
          04 · Qué ya hacen las multinacionales
        </h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {(report.benchmarks ?? []).length ? (
            report.benchmarks!.map((item, index) => (
              <article key={index} className="surface rounded-control p-4">
                <h4 className="font-semibold text-foreground">{item.company}</h4>
                <p className="mt-1 text-body text-foreground">
                  <b>Automatización:</b> {item.automation}
                </p>
                <p className="mt-1 text-body text-foreground">
                  {item.evidence} {refs(item.sourceIds)}
                </p>
                <p className="mt-1 text-body text-foreground">
                  <b>Adaptable:</b> {item.transferable}
                </p>
                <p className="mt-1 text-body text-foreground">
                  <b>Límites:</b> {item.limits}
                </p>
              </article>
            ))
          ) : (
            <p className="text-body text-[#8AA2B0]">
              {report.search?.requested === false
                ? 'El análisis sin búsqueda no consulta casos internacionales.'
                : 'No se encontró un caso internacional suficientemente documentado. No se completó con ejemplos inventados.'}
            </p>
          )}
        </div>
      </section>

      <section className="surface rounded-card p-5" aria-labelledby="report-05">
        <h3 id="report-05" className="text-headline font-semibold text-foreground">
          05 · Prevenir antes de implementar
        </h3>
        <div className="mt-3 space-y-3">
          {(report.risks ?? []).length ? (
            report.risks!.map((risk, index) => (
              <article key={index} className="surface rounded-control p-4">
                <Badge variant="outline">
                  {risk.kind === 'documented' ? 'Riesgo documentado en la fuente' : 'Riesgo anticipado'}
                </Badge>
                <h4 className="mt-2 font-semibold text-foreground">{risk.title}</h4>
                <p className="mt-1 text-body text-foreground">
                  {risk.description} {refs(risk.sourceIds)}
                </p>
                <p className="mt-1 text-body text-foreground">
                  <b>Prevención:</b> {risk.prevention}
                </p>
                <p className="mt-1 text-body text-foreground">
                  <b>Control del piloto:</b> {risk.pilotCheck}
                </p>
              </article>
            ))
          ) : (
            <p className="text-body text-[#8AA2B0]">Sin riesgos específicos documentados en esta búsqueda.</p>
          )}
        </div>
        <h4 className="mt-5 font-semibold text-foreground">Preguntas para la reunión</h4>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-body text-foreground">
          {(report.missing ?? []).map((question, index) => (
            <li key={index}>{question}</li>
          ))}
        </ul>
      </section>

      <section className="surface rounded-card p-5" aria-labelledby="report-06">
        <h3 id="report-06" className="text-headline font-semibold text-foreground">
          06 · Fuentes y trazabilidad
        </h3>
        <p className="mt-2 text-body text-foreground">
          {generated ? `Consulta: ${generated}. ` : ''}Una referencia del proveedor no equivale a verificación humana;
          revisá autoría, fecha y coincidencia de empresa.
        </p>
        <div className="mt-3 space-y-3">
          {sources.map((source) => {
            const href = safeUrl(source.url)
            return (
              <article key={source.id} className="surface rounded-control p-4">
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline-offset-4 hover:underline">
                    [{source.id}] {source.title}
                  </a>
                ) : (
                  <span className="font-semibold text-foreground">
                    [{source.id}] {source.title}
                  </span>
                )}
                <small className="mt-1 block text-caption text-[#8AA2B0]">
                  {source.publisher} · {source.date || 'Sin fecha de publicación'} ·{' '}
                  {source.trace === 'tool_result'
                    ? 'URL presente en metadatos de búsqueda'
                    : 'Referencia reportada por IA; comprobar'}
                </small>
                <p className="mt-2 text-body text-foreground">{source.excerpt}</p>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}

