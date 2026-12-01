import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { prontuario } from '../../api/endpoints'
import { CampoTexto } from '../../components/Campo'
import { useAuth } from '../../auth/useAuth'
import { dataHoraBr } from '../../lib/datas'
import { mensagemErro } from '../../lib/erros'
import { rotasDoAnimal, tamanhoArquivo } from './rotas'

function numeroBr(valor: number | null, unidade: string) {
  return valor === null ? '—' : `${String(valor).replace('.', ',')} ${unidade}`
}

/** REQ 10, 11 e 13 — detalhe do atendimento: prescrições, adendos e anexos. O registro original nunca muda. */
export function AtendimentoPage() {
  const { id } = useParams()
  const { usuario } = useAuth()
  const queryClient = useQueryClient()
  const atendimento = useQuery({
    queryKey: ['atendimento', id],
    queryFn: () => prontuario.atendimento(id!),
    enabled: !!id,
  })

  const [texto, setTexto] = useState('')
  const [erroAdendo, setErroAdendo] = useState<string | null>(null)
  const [enviandoAdendo, setEnviandoAdendo] = useState(false)
  const [erroAnexo, setErroAnexo] = useState<string | null>(null)
  const [enviandoAnexo, setEnviandoAnexo] = useState(false)
  const inputArquivo = useRef<HTMLInputElement>(null)

  if (atendimento.error) {
    return (
      <div className="alerta alerta-erro" role="alert">
        {mensagemErro(atendimento.error)}
      </div>
    )
  }
  if (!atendimento.data) return <p className="texto-suave">Carregando…</p>

  const a = atendimento.data
  const ehVeterinario = usuario?.perfil === 'Veterinario'
  const rotas = rotasDoAnimal(usuario!.perfil, a.animalId)

  async function adicionarAdendo(e: FormEvent) {
    e.preventDefault()
    setErroAdendo(null)
    if (texto.trim().length < 3) return setErroAdendo('Escreva o adendo (mínimo 3 caracteres).')
    setEnviandoAdendo(true)
    try {
      await prontuario.adicionarAdendo(a.id, texto.trim())
      await queryClient.invalidateQueries({ queryKey: ['atendimento', id] })
      setTexto('')
    } catch (e) {
      setErroAdendo(mensagemErro(e))
    } finally {
      setEnviandoAdendo(false)
    }
  }

  async function enviarAnexo(e: FormEvent) {
    e.preventDefault()
    setErroAnexo(null)
    const arquivo = inputArquivo.current?.files?.[0]
    if (!arquivo) return setErroAnexo('Escolha um arquivo (PDF, JPEG ou PNG, até 10 MB).')
    if (arquivo.size > 10 * 1024 * 1024) return setErroAnexo('O arquivo excede o limite de 10 MB.')
    setEnviandoAnexo(true)
    try {
      await prontuario.enviarAnexo(a.id, arquivo)
      await queryClient.invalidateQueries({ queryKey: ['atendimento', id] })
      if (inputArquivo.current) inputArquivo.current.value = ''
    } catch (e) {
      setErroAnexo(mensagemErro(e))
    } finally {
      setEnviandoAnexo(false)
    }
  }

  async function abrirAnexo(anexoId: string) {
    setErroAnexo(null)
    try {
      const { url } = await prontuario.urlDoAnexo(a.id, anexoId)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch (e) {
      setErroAnexo(mensagemErro(e))
    }
  }

  return (
    <>
      <div className="pagina-topo">
        <div>
          <h1>Atendimento · {a.animalNome}</h1>
          <p className="texto-suave">
            {dataHoraBr(a.dataAtendimento)} · {a.veterinarioNome}
          </p>
        </div>
        <Link className="botao botao-secundario" to={rotas.historico}>
          Voltar ao histórico
        </Link>
      </div>

      <section className="cartao" aria-label="Registro clínico">
        <dl className="detalhes">
          <dt>Queixa</dt>
          <dd>{a.queixa}</dd>
          <dt>Diagnóstico</dt>
          <dd>{a.diagnostico}</dd>
          <dt>Procedimentos</dt>
          <dd>{a.procedimentos ?? '—'}</dd>
          <dt>Observações</dt>
          <dd>{a.observacoes ?? '—'}</dd>
          <dt>Peso</dt>
          <dd>{numeroBr(a.peso, 'kg')}</dd>
          <dt>Temperatura</dt>
          <dd>{numeroBr(a.temperatura, '°C')}</dd>
        </dl>
      </section>

      <section className="cartao cartao-tabela" aria-label="Prescrição">
        <h2 className="titulo-secao">Prescrição</h2>
        {a.prescricoes.length === 0 ? (
          <p className="vazio">Nenhum medicamento prescrito.</p>
        ) : (
          <div className="rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Medicamento</th>
                  <th>Dose</th>
                  <th>Frequência</th>
                  <th>Duração</th>
                </tr>
              </thead>
              <tbody>
                {a.prescricoes.map((p) => (
                  <tr key={p.id}>
                    <td>{p.medicamento}</td>
                    <td>{p.dose}</td>
                    <td>{p.frequencia}</td>
                    <td>{p.duracao}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="cartao" aria-label="Adendos">
        <h2>Adendos</h2>
        <p className="texto-suave">O registro acima não pode ser editado. Correções e complementos entram aqui.</p>
        {a.adendos.length === 0 && <p className="texto-suave">Nenhum adendo.</p>}
        <ul className="lista-adendos">
          {a.adendos.map((d) => (
            <li key={d.id}>
              <strong>
                {d.autorNome} · {dataHoraBr(d.criadoEm)}
              </strong>
              <p>{d.texto}</p>
            </li>
          ))}
        </ul>

        {ehVeterinario && (
          <form onSubmit={adicionarAdendo} aria-label="Novo adendo" noValidate>
            <CampoTexto rotulo="Novo adendo" value={texto} onChange={(e) => setTexto(e.target.value)} />
            {erroAdendo && (
              <div className="alerta alerta-erro" role="alert">
                {erroAdendo}
              </div>
            )}
            <button type="submit" className="botao" disabled={enviandoAdendo}>
              {enviandoAdendo ? 'Salvando…' : 'Adicionar adendo'}
            </button>
          </form>
        )}
      </section>

      <section className="cartao" aria-label="Anexos">
        <h2>Exames e imagens</h2>
        {a.anexos.length === 0 && <p className="texto-suave">Nenhum arquivo anexado.</p>}
        <ul className="lista-adendos">
          {a.anexos.map((x) => (
            <li key={x.id}>
              <strong>{x.nomeArquivo}</strong> <span className="texto-suave">({tamanhoArquivo(x.tamanhoBytes)})</span>{' '}
              <button type="button" className="botao botao-secundario botao-pequeno" onClick={() => abrirAnexo(x.id)}>
                Abrir
              </button>
            </li>
          ))}
        </ul>

        {ehVeterinario && (
          <form onSubmit={enviarAnexo} aria-label="Novo anexo" noValidate>
            <div className="campo">
              <label htmlFor="arquivo-anexo">Arquivo (PDF, JPEG ou PNG, até 10 MB)</label>
              <input id="arquivo-anexo" ref={inputArquivo} type="file" accept="application/pdf,image/jpeg,image/png" />
            </div>
            <button type="submit" className="botao botao-secundario" disabled={enviandoAnexo}>
              {enviandoAnexo ? 'Enviando…' : 'Anexar arquivo'}
            </button>
          </form>
        )}
        {erroAnexo && (
          <div className="alerta alerta-erro" role="alert">
            {erroAnexo}
          </div>
        )}
      </section>
    </>
  )
}
