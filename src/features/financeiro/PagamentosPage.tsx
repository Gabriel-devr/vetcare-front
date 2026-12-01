import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { financeiro } from '../../api/endpoints'
import type { FormaPagamento, Pagamento, PendentePagamento } from '../../api/types'
import { useAuth } from '../../auth/useAuth'
import { Campo, CampoSelect, CampoTexto } from '../../components/Campo'
import { Modal } from '../../components/Modal'
import { dataHoraBr } from '../../lib/datas'
import { mensagemErro } from '../../lib/erros'
import { lerDecimal, moeda } from '../../lib/formatar'
import { formasPagamento, rotuloForma } from './comum'

function EstornarModal({ pagamento, aoFechar }: { pagamento: Pagamento; aoFechar: () => void }) {
  const queryClient = useQueryClient()
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  async function estornar(e: FormEvent) {
    e.preventDefault()
    if (motivo.trim().length < 3) return setErro('Informe o motivo (mínimo 3 caracteres).')
    setErro(null)
    setSalvando(true)
    try {
      await financeiro.estornar(pagamento.id, motivo.trim())
      await queryClient.invalidateQueries({ queryKey: ['pagamentos'] })
      aoFechar()
    } catch (e) {
      setErro(mensagemErro(e))
      setSalvando(false)
    }
  }

  return (
    <Modal titulo="Estornar pagamento" aoFechar={aoFechar}>
      <p className="texto-suave">
        {pagamento.animalNome} · {pagamento.servicoNome} · {moeda(pagamento.valor)}
      </p>
      <form onSubmit={estornar} noValidate>
        <CampoTexto rotulo="Motivo do estorno" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        {erro && (
          <div className="alerta alerta-erro" role="alert">
            {erro}
          </div>
        )}
        <div className="rodape-form">
          <button type="button" className="botao botao-secundario" onClick={aoFechar}>
            Voltar
          </button>
          <button type="submit" className="botao botao-perigo" disabled={salvando}>
            {salvando ? 'Estornando…' : 'Confirmar estorno'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

/** REQ 14 — pagamentos das consultas (T07). A recepção registra; só o Admin estorna. */
export function PagamentosPage() {
  const { usuario } = useAuth()
  const queryClient = useQueryClient()
  const pendentes = useQuery({ queryKey: ['pagamentos', 'pendentes'], queryFn: () => financeiro.pendentes({ tamanhoPagina: 100 }) })
  const registrados = useQuery({ queryKey: ['pagamentos', 'lista'], queryFn: () => financeiro.pagamentos({ tamanhoPagina: 50 }) })

  const [selecionada, setSelecionada] = useState<PendentePagamento | null>(null)
  const [valor, setValor] = useState('')
  const [forma, setForma] = useState<FormaPagamento>('Pix')
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [estornando, setEstornando] = useState<Pagamento | null>(null)

  function escolher(p: PendentePagamento) {
    setSelecionada(p)
    setValor(p.valorSugerido > 0 ? p.valorSugerido.toFixed(2).replace('.', ',') : '')
    setErro(null)
    setAviso(null)
  }

  async function registrar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    setAviso(null)
    if (!selecionada) return setErro('Escolha a consulta a receber.')
    const numero = lerDecimal(valor)
    if (numero === null || numero <= 0 || numero > 1_000_000) return setErro('Informe um valor válido, maior que zero.')

    setSalvando(true)
    try {
      await financeiro.registrarPagamento({ consultaId: selecionada.consultaId, valor: numero, forma })
      await queryClient.invalidateQueries({ queryKey: ['pagamentos'] })
      setAviso(`Pagamento de ${moeda(numero)} registrado.`)
      setSelecionada(null)
      setValor('')
    } catch (e) {
      setErro(mensagemErro(e))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <div className="pagina-topo">
        <div>
          <h1>Pagamentos</h1>
          <p className="texto-suave">Consultas realizadas aguardando pagamento. Pagamento registrado não é editado: se houver erro, o administrador estorna.</p>
        </div>
      </div>

      <div className="duas-colunas">
        <section className="cartao cartao-tabela" aria-label="A receber">
          <h2 className="titulo-secao">A receber</h2>
          {pendentes.isPending && <p className="vazio">Carregando…</p>}
          {pendentes.error && (
            <div className="alerta alerta-erro" role="alert">
              {mensagemErro(pendentes.error)}
            </div>
          )}
          {pendentes.data && pendentes.data.itens.length === 0 && <p className="vazio">Nenhuma consulta aguardando pagamento.</p>}
          {pendentes.data && pendentes.data.itens.length > 0 && (
            <div className="rolagem">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Consulta</th>
                    <th>Animal</th>
                    <th>Tutor</th>
                    <th>Serviço</th>
                    <th>Valor</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {pendentes.data.itens.map((p) => (
                    <tr key={p.consultaId}>
                      <td>{dataHoraBr(p.dataHora)}</td>
                      <td>{p.animalNome}</td>
                      <td>{p.tutorNome}</td>
                      <td>{p.servicoNome}</td>
                      <td>{moeda(p.valorSugerido)}</td>
                      <td className="acoes">
                        <button type="button" className="botao botao-pequeno" onClick={() => escolher(p)}>
                          Receber
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <form className="cartao" aria-label="Registrar pagamento" onSubmit={registrar} noValidate>
          <h2>Registrar pagamento</h2>
          {selecionada ? (
            <p className="texto-suave">
              {selecionada.animalNome} · {selecionada.servicoNome} · {dataHoraBr(selecionada.dataHora)}
            </p>
          ) : (
            <p className="texto-suave">Escolha uma consulta na lista ao lado.</p>
          )}
          <div className="campos-pilha">
            <Campo rotulo="Valor (R$)" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} />
            <CampoSelect rotulo="Forma de pagamento" value={forma} onChange={(e) => setForma(e.target.value as FormaPagamento)}>
              {formasPagamento.map((f) => (
                <option key={f.valor} value={f.valor}>
                  {f.rotulo}
                </option>
              ))}
            </CampoSelect>
          </div>
          {erro && (
            <div className="alerta alerta-erro" role="alert">
              {erro}
            </div>
          )}
          {aviso && (
            <div className="alerta alerta-sucesso" role="status">
              {aviso}
            </div>
          )}
          <button type="submit" className="botao" disabled={salvando}>
            {salvando ? 'Registrando…' : 'Registrar pagamento'}
          </button>
        </form>
      </div>

      <section className="cartao cartao-tabela" aria-label="Pagamentos registrados">
        <h2 className="titulo-secao">Pagamentos registrados</h2>
        {registrados.data && registrados.data.itens.length === 0 && <p className="vazio">Nenhum pagamento registrado.</p>}
        {registrados.data && registrados.data.itens.length > 0 && (
          <div className="rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Animal</th>
                  <th>Serviço</th>
                  <th>Forma</th>
                  <th>Valor</th>
                  <th>Situação</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {registrados.data.itens.map((p) => (
                  <tr key={p.id}>
                    <td>{dataHoraBr(p.dataPagamento)}</td>
                    <td>{p.animalNome}</td>
                    <td>{p.servicoNome}</td>
                    <td>{rotuloForma(p.forma)}</td>
                    <td>{moeda(p.valor)}</td>
                    <td>
                      <span className={p.status === 'Confirmado' ? 'selo selo-sucesso' : 'selo selo-neutro'}>
                        {p.status === 'Confirmado' ? 'Confirmado' : 'Estornado'}
                      </span>
                      {p.motivoEstorno && <small> {p.motivoEstorno}</small>}
                    </td>
                    <td className="acoes">
                      {usuario?.perfil === 'Admin' && p.status === 'Confirmado' && (
                        <button type="button" className="botao botao-perigo botao-pequeno" onClick={() => setEstornando(p)}>
                          Estornar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {estornando && <EstornarModal pagamento={estornando} aoFechar={() => setEstornando(null)} />}
    </>
  )
}
