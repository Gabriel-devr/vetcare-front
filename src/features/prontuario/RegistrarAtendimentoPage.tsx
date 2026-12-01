import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { consultas, prontuario } from '../../api/endpoints'
import type { Prescricao } from '../../api/types'
import { Campo, CampoTexto } from '../../components/Campo'
import { StatusBadge } from '../../components/StatusBadge'
import { dataHoraBr } from '../../lib/datas'
import { mensagemErro } from '../../lib/erros'

const prescricaoVazia = (): Prescricao => ({ medicamento: '', dose: '', frequencia: '', duracao: '' })

function numero(texto: string): number | null {
  const limpo = texto.trim().replace(',', '.')
  if (!limpo) return null
  const valor = Number(limpo)
  return Number.isFinite(valor) ? valor : Number.NaN
}

/** REQ 10 — registro do atendimento de uma consulta (T09). Depois de salvo não pode ser editado: só recebe adendos. */
export function RegistrarAtendimentoPage() {
  const { consultaId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const consulta = useQuery({
    queryKey: ['consulta', consultaId],
    queryFn: () => consultas.obter(consultaId!),
    enabled: !!consultaId,
  })
  const realizada = consulta.data?.status === 'Realizada'
  const existente = useQuery({
    queryKey: ['atendimento-da-consulta', consultaId],
    queryFn: () => prontuario.atendimentoDaConsulta(consultaId!),
    enabled: realizada,
  })

  const [queixa, setQueixa] = useState('')
  const [diagnostico, setDiagnostico] = useState('')
  const [procedimentos, setProcedimentos] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [peso, setPeso] = useState('')
  const [temperatura, setTemperatura] = useState('')
  const [prescricoes, setPrescricoes] = useState<Prescricao[]>([])
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  function alterarPrescricao(indice: number, campo: keyof Prescricao, valor: string) {
    setPrescricoes((atuais) => atuais.map((p, i) => (i === indice ? { ...p, [campo]: valor } : p)))
  }

  async function registrar(e: FormEvent) {
    e.preventDefault()
    setErro(null)

    const pesoNum = numero(peso)
    const tempNum = numero(temperatura)
    if (queixa.trim().length < 3) return setErro('Informe a queixa (mínimo 3 caracteres).')
    if (diagnostico.trim().length < 3) return setErro('Informe o diagnóstico (mínimo 3 caracteres).')
    if (Number.isNaN(pesoNum) || (pesoNum !== null && (pesoNum <= 0 || pesoNum > 500))) return setErro('Peso inválido.')
    if (Number.isNaN(tempNum) || (tempNum !== null && (tempNum < 30 || tempNum > 45))) {
      return setErro('A temperatura deve estar entre 30 e 45 °C.')
    }
    if (prescricoes.some((p) => Object.values(p).some((v) => !v.trim()))) {
      return setErro('Preencha todos os campos de cada prescrição ou remova a linha.')
    }

    setSalvando(true)
    try {
      const atendimento = await prontuario.registrarAtendimento({
        consultaId: consultaId!,
        queixa: queixa.trim(),
        diagnostico: diagnostico.trim(),
        procedimentos: procedimentos.trim() || null,
        observacoes: observacoes.trim() || null,
        peso: pesoNum,
        temperatura: tempNum,
        prescricoes: prescricoes.map((p) => ({
          medicamento: p.medicamento.trim(),
          dose: p.dose.trim(),
          frequencia: p.frequencia.trim(),
          duracao: p.duracao.trim(),
        })),
      })
      await queryClient.invalidateQueries()
      navigate(`/atendimentos/${atendimento.id}`, { replace: true })
    } catch (e) {
      setErro(mensagemErro(e))
      setSalvando(false)
    }
  }

  if (consulta.error) {
    return (
      <div className="alerta alerta-erro" role="alert">
        {mensagemErro(consulta.error)}
      </div>
    )
  }
  if (!consulta.data) return <p className="texto-suave">Carregando…</p>
  if (realizada && existente.data) return <Navigate to={`/atendimentos/${existente.data.id}`} replace />

  const c = consulta.data
  const bloqueada = c.status !== 'Agendada'

  return (
    <>
      <div className="pagina-topo">
        <div>
          <h1>Atendimento · {c.animalNome}</h1>
          <p className="texto-suave">
            {dataHoraBr(c.dataHora)} · {c.servicoNome} · Tutor: {c.tutorNome} · <StatusBadge status={c.status} />
          </p>
        </div>
        <Link className="botao botao-secundario" to="/minha-agenda">
          Voltar à agenda
        </Link>
      </div>

      {bloqueada ? (
        <div className="alerta alerta-aviso" role="alert">
          {c.status === 'Cancelada'
            ? 'Esta consulta foi cancelada e não pode receber atendimento.'
            : 'Carregando o atendimento desta consulta…'}
        </div>
      ) : (
        <form className="cartao" aria-label="Registro de atendimento" onSubmit={registrar} noValidate>
          <div className="alerta alerta-aviso">
            Depois de salvo, o atendimento não pode ser editado. Para corrigir, adicione um adendo.
          </div>

          <div className="grade">
            <CampoTexto largo rotulo="Queixa" value={queixa} onChange={(e) => setQueixa(e.target.value)} />
            <CampoTexto largo rotulo="Diagnóstico" value={diagnostico} onChange={(e) => setDiagnostico(e.target.value)} />
            <CampoTexto largo rotulo="Procedimentos" value={procedimentos} onChange={(e) => setProcedimentos(e.target.value)} />
            <CampoTexto largo rotulo="Observações" value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />
            <Campo rotulo="Peso (kg)" inputMode="decimal" value={peso} onChange={(e) => setPeso(e.target.value)} />
            <Campo rotulo="Temperatura (°C)" inputMode="decimal" value={temperatura} onChange={(e) => setTemperatura(e.target.value)} />
          </div>

          <h2>Prescrição</h2>
          {prescricoes.length === 0 && <p className="texto-suave">Nenhum medicamento prescrito.</p>}
          {prescricoes.map((p, i) => (
            <fieldset key={i} className="grupo-prescricao" aria-label={`Prescrição ${i + 1}`}>
              <div className="grade">
                <Campo rotulo="Medicamento" value={p.medicamento} onChange={(e) => alterarPrescricao(i, 'medicamento', e.target.value)} />
                <Campo rotulo="Dose" value={p.dose} onChange={(e) => alterarPrescricao(i, 'dose', e.target.value)} />
                <Campo rotulo="Frequência" value={p.frequencia} onChange={(e) => alterarPrescricao(i, 'frequencia', e.target.value)} />
                <Campo rotulo="Duração" value={p.duracao} onChange={(e) => alterarPrescricao(i, 'duracao', e.target.value)} />
              </div>
              <button
                type="button"
                className="botao botao-secundario botao-pequeno"
                onClick={() => setPrescricoes((atuais) => atuais.filter((_, j) => j !== i))}
              >
                Remover medicamento
              </button>
            </fieldset>
          ))}
          <div>
            <button type="button" className="botao botao-secundario" onClick={() => setPrescricoes((a) => [...a, prescricaoVazia()])}>
              Adicionar medicamento
            </button>
          </div>

          {erro && (
            <div className="alerta alerta-erro" role="alert">
              {erro}
            </div>
          )}
          <div className="rodape-form">
            <button type="submit" className="botao" disabled={salvando}>
              {salvando ? 'Salvando…' : 'Registrar atendimento'}
            </button>
          </div>
        </form>
      )}
    </>
  )
}
