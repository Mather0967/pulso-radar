import { useCallback, useEffect, useMemo, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { toast } from 'sonner'
import { usePulso } from '@/data/store'
import { api } from '@/lib/api'
import { useAccess } from '@/lib/access'
import { useGeminiKey } from '@/lib/geminiKey'
import { useRoute } from '@/app/routes'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { TextReveal } from '@/components/unlumen/text-reveal'
import { CompanyPicker } from '@/features/companies/CompanyPicker'
import { isArchived } from '@/features/companies/model'
import { describeError, timeoutSignal, type AgentState } from '@/features/radar/model'
import { aiStatusText, isGeminiKeyReady, requestAnalysis, type AiStatus } from './model'

const HISTORY_LIMIT = 10

interface AnalysisView {
  key: string
  title: string
  meta: string
  text: string
}

/**
 * Agente IA (`agent`): estado de la IA, análisis de la empresa elegida y historial del agente.
 * La clave de Gemini vive solo en el estado de React: no se guarda en ningún storage.
 */
export default function AgentView() {
  const { state } = usePulso()
  const { canEdit } = useAccess()
  const { companyId, go } = useRoute()
  const reduced = !!useReducedMotion()

  const active = useMemo(() => state.portfolio.companies.filter((c) => !isArchived(c)), [state.portfolio.companies])
  const selectedId = companyId ?? active[0]?.id ?? null
  const company = active.find((c) => c.id === selectedId) ?? null

  const [geminiKey, setGeminiKey] = useGeminiKey()
  const keyReady = isGeminiKeyReady(geminiKey)
  const [ai, setAi] = useState<{ status: AiStatus | null; failed: boolean }>({ status: null, failed: false })
  const serverReady = !!ai.status?.configured

  const [analysis, setAnalysis] = useState<AnalysisView | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [agent, setAgent] = useState<AgentState | null>(null)
  const [agentError, setAgentError] = useState<string | null>(null)
  const [runningAgent, setRunningAgent] = useState(false)
  const [notice, setNotice] = useState('')

  const loadStatus = useCallback(async () => {
    try {
      const { data } = await api<AiStatus>('/api/ai/status', { signal: timeoutSignal(10000) })
      setAi({ status: data, failed: false })
    } catch {
      setAi({ status: null, failed: true })
    }
  }, [])

  const loadAgent = useCallback(async () => {
    try {
      const { data } = await api<AgentState>('/api/agent/state', { signal: timeoutSignal(10000) })
      setAgent(data)
      setAgentError(null)
    } catch (caught) {
      setAgentError(describeError(caught, 'No se pudo leer el historial del agente'))
    }
  }, [])

  useEffect(() => {
    void loadStatus()
    void loadAgent()
  }, [loadStatus, loadAgent])

  async function runAnalysis() {
    if (!company) {
      toast('Agregá una empresa primero.')
      return
    }
    setAnalyzing(true)
    setNotice('Analizando con IA… puede tardar unos segundos.')
    try {
      const result = await requestAnalysis(company, keyReady ? geminiKey : '')
      setAnalysis({
        key: `${company.id}-${Date.now()}`,
        title: `Análisis de ${company.name}`,
        meta: `${result.provider} · ${result.model} · ${new Date(result.generatedAt).toLocaleString('es-UY')}`,
        text: result.analysis,
      })
      setNotice('Resultado listo. Revisá las fuentes antes de presentarlo.')
    } catch (caught) {
      setNotice(describeError(caught, 'No se pudo completar el análisis.'))
    } finally {
      setAnalyzing(false)
    }
  }

  async function runAgent() {
    setRunningAgent(true)
    try {
      const { data } = await api<AgentState>('/api/agent/run', { method: 'POST', body: {}, signal: timeoutSignal(60000) })
      setAgent(data)
      setAgentError(null)
      const failed = data.runs?.[0]?.errors?.length ?? 0
      setNotice(
        data.skipped
          ? (data.reason ?? 'Sin cambios desde la última revisión.')
          : failed
            ? `El agente terminó con ${failed} ${failed === 1 ? 'fuente sin respuesta' : 'fuentes sin respuesta'}. Revisá el historial.`
            : 'Agente ejecutado. Historial actualizado.',
      )
    } catch (caught) {
      setNotice(describeError(caught, 'No se pudo ejecutar el agente.'))
    } finally {
      setRunningAgent(false)
    }
  }

  function clearKey() {
    setGeminiKey('')
    toast('Clave temporal eliminada de la pestaña.')
  }

  const runs = (agent?.runs ?? []).slice(0, HISTORY_LIMIT)

  return (
    <div id="agent-view" className="space-y-5">
      <section className="surface rounded-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow">PULSO / INFORME DE EMPRESA</p>
          <span
            id="ai-status"
            className="rounded-full border border-hairline px-3 py-1 text-caption text-foreground"
          >
            {aiStatusText(ai.status, ai.failed, keyReady)}
          </span>
        </div>

        <details className="mt-4 rounded-control border border-hairline p-4">
          <summary className="cursor-pointer text-body font-semibold text-foreground">Conexión de IA</summary>
          <p className="mt-3 text-caption text-ink-3">
            NVIDIA analiza el informe y Tavily consulta las fuentes públicas. Si NVIDIA todavía no está conectado, se
            mantiene Groq. La clave temporal de Gemini se usa sólo en las consultas de evidencia.
          </p>
          <label htmlFor="gemini-key" className="mt-4 block text-body text-foreground">
            Clave temporal de Gemini (opcional)
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <Input
              id="gemini-key"
              type="password"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder="Sólo para evidencia"
              value={geminiKey}
              onChange={(event) => setGeminiKey(event.target.value.trim())}
            />
            <Button id="clear-gemini-key" type="button" variant="secondary" onClick={clearKey}>
              Borrar
            </Button>
          </div>
          <small id="gemini-key-state" className="mt-2 block text-caption text-ink-3">
            {keyReady ? 'Gemini listo durante esta pestaña' : 'Sin clave temporal'}
          </small>
          <p className="mt-3 text-caption text-ink-3">
            La clave de Gemini vive sólo en esta pestaña y nunca se guarda en el navegador. Si el administrador activa un
            modelo en el servidor, el análisis funciona sin clave.
          </p>
          <Button id="refresh-ai" type="button" variant="secondary" className="mt-3" onClick={() => void loadStatus()}>
            Actualizar estado
          </Button>
        </details>

        <div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div>
            <p className="mb-2 text-caption text-ink-3">Empresa a analizar</p>
            <CompanyPicker value={selectedId} onChange={(id) => go('agent', id)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              id="run-ai"
              onClick={() => void runAnalysis()}
              disabled={analyzing || !company || !(keyReady || serverReady)}
            >
              {analyzing ? 'Analizando…' : 'Analizar empresa actual con IA'}
            </Button>
            {canEdit && (
              <Button id="run-agent" variant="secondary" onClick={() => void runAgent()} disabled={runningAgent}>
                {runningAgent ? 'Ejecutando agente…' : 'Ejecutar agente'}
              </Button>
            )}
          </div>
        </div>

        {!analyzing && (!company || !(keyReady || serverReady)) ? (
          <p id="run-ai-hint" className="mt-3 text-caption text-ink-3">
            {!company ? 'Elegí una empresa para analizarla.' : 'Pegá una clave de Gemini arriba para habilitar el análisis.'}
          </p>
        ) : null}
        <p role="status" aria-live="polite" className="mt-4 text-caption text-ink-3">
          {notice}
        </p>
      </section>

      <section className="surface rounded-card p-5">
        <div id="ai-output" aria-live="polite">
          {analysis ? (
            <>
              <p className="eyebrow">{analysis.meta}</p>
              {reduced ? (
                <h3 className="mt-1 text-headline font-semibold text-foreground">{analysis.title}</h3>
              ) : (
                <TextReveal
                  key={analysis.key}
                  as="h3"
                  text={analysis.title}
                  className="mt-1 text-headline font-semibold text-foreground"
                />
              )}
              {/* Texto plano: el análisis nunca se inserta como HTML. */}
              <p className="mt-3 whitespace-pre-wrap text-body text-foreground">{analysis.text}</p>
            </>
          ) : (
            <p className="text-body text-ink-3">Todavía no hay un análisis para mostrar.</p>
          )}
        </div>
      </section>

      <section className="surface rounded-card p-5">
        <p className="eyebrow">AGENTE</p>
        <h2 className="mt-1 text-headline font-semibold text-foreground">Historial del agente</h2>
        {agentError && <p className="mt-3 text-body text-ink-3">{agentError}</p>}
        {!agentError && agent && agent.available === false && (
          <p className="mt-3 text-body text-ink-3">{agent.error}</p>
        )}
        {!agentError && agent?.available !== false && (
          <>
            {agent?.lastRun && (
              <p className="mt-3 text-caption text-ink-3">
                Última revisión: {new Date(agent.lastRun).toLocaleString('es-UY')}
              </p>
            )}
            {runs.length === 0 ? (
              <p className="mt-3 text-body text-ink-3">Todavía no hay ejecuciones del agente.</p>
            ) : (
              <ol className="mt-3">
                {runs.map((run, index) => (
                  <li key={`${run.at}-${index}`} className="border-t border-hairline py-3">
                    <p className="text-body text-foreground">{new Date(run.at).toLocaleString('es-UY')}</p>
                    <p className="text-caption text-ink-3">
                      {run.businessCount} registros · {run.signalCount} señales
                      {run.newBusinesses?.length ? ` · ${run.newBusinesses.length} registros nuevos` : ''}
                    </p>
                    {run.errors?.map((err) => (
                      <p key={err.source} className="text-caption text-ink-3">
                        {err.source}: {err.message}
                      </p>
                    ))}
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </section>
    </div>
  )
}
