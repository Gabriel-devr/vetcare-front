import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { relatorios } from '../../api/endpoints'
import type { LinhaConsultas } from '../../api/types'
import { dataBr } from '../../lib/datas'
import { mensagemErro } from '../../lib/erros'
import { moeda } from '../../lib/formatar'
import { salvarArquivo } from './baixarArquivo'
import { FiltroPeriodo } from './FiltroPeriodo'

type Aba = 'consultas' | 'financeiro'

function TabelaContagem({ titulo, linhas }: { titulo: string; linhas: LinhaConsultas[] }) {
  return (
    <section className="cartao cartao-tabela" aria-label={titulo}>
      <h2 className="titulo-secao">{titulo}</h2>
      {linhas.length === 0 ? (
        <p className="vazio">Nenhuma consulta no período.</p>
      ) : (
        <table className="tabela">
          <thead>
            <tr>
              <th>Item</th>
              <th>Consultas</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.rotulo}>
                <td>{l.rotulo}</td>
                <td>{l.quantidade}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

/** REQ 17 — relatórios de consultas e financeiro (T12), com exportação em CSV. Somente Admin. */
export function RelatoriosPage() {
  const [aba, setAba] = useState<Aba>('consultas')
  const [de, setDe] = useState('')
  const [ate, setAte] = useState('')
  const [erroDownload, setErroDownload] = useState<string | null>(null)
  const [baixando, setBaixando] = useState(false)
  const periodo = { de: de || undefined, ate: ate || undefined }

  const consultas = useQuery({
    queryKey: ['relatorios', 'consultas', de, ate],
    queryFn: () => relatorios.consultas(periodo),
    enabled: aba === 'consultas',
  })
  const financeiro = useQuery({
    queryKey: ['relatorios', 'financeiro', de, ate],
    queryFn: () => relatorios.financeiro(periodo),
    enabled: aba === 'financeiro',
  })
  const atual = aba === 'consultas' ? consultas : financeiro

  async function exportar() {
    setErroDownload(null)
    setBaixando(true)
    try {
      const arquivo = await (aba === 'consultas' ? relatorios.consultasCsv(periodo) : relatorios.financeiroCsv(periodo))
      salvarArquivo(arquivo.blob, arquivo.nome)
    } catch (e) {
      setErroDownload(mensagemErro(e))
    } finally {
      setBaixando(false)
    }
  }

  return (
    <>
      <div className="pagina-topo">
        <div>
          <h1>Relatórios</h1>
          <p className="texto-suave">
            {atual.data ? `Período: ${dataBr(atual.data.de)} a ${dataBr(atual.data.ate)}.` : 'Por padrão, o mês atual.'} Máximo de 366 dias.
          </p>
        </div>
        <button type="button" className="botao botao-primario" onClick={exportar} disabled={baixando || !atual.data}>
          {baixando ? 'Gerando…' : 'Exportar CSV'}
        </button>
      </div>

      <div className="abas" role="tablist" aria-label="Relatório">
        <button type="button" role="tab" className={aba === 'consultas' ? 'aba aba-ativa' : 'aba'} aria-selected={aba === 'consultas'} onClick={() => setAba('consultas')}>
          Consultas
        </button>
        <button type="button" role="tab" className={aba === 'financeiro' ? 'aba aba-ativa' : 'aba'} aria-selected={aba === 'financeiro'} onClick={() => setAba('financeiro')}>
          Financeiro
        </button>
      </div>

      <FiltroPeriodo
        de={de}
        ate={ate}
        aoMudar={(novoDe, novoAte) => {
          setDe(novoDe)
          setAte(novoAte)
        }}
      />

      {atual.isPending && <p className="vazio">Carregando…</p>}
      {atual.error && (
        <div className="alerta alerta-erro" role="alert">
          {mensagemErro(atual.error)}
        </div>
      )}
      {erroDownload && (
        <div className="alerta alerta-erro" role="alert">
          {erroDownload}
        </div>
      )}

      {aba === 'consultas' && consultas.data && (
        <>
          <div className="resumo">
            <div className="cartao resumo-item">
              <span>Consultas no período</span>
              <strong>{consultas.data.total}</strong>
            </div>
          </div>
          <TabelaContagem titulo="Por status" linhas={consultas.data.porStatus} />
          <div className="duas-colunas igual">
            <TabelaContagem titulo="Por veterinário" linhas={consultas.data.porVeterinario} />
            <TabelaContagem titulo="Por serviço" linhas={consultas.data.porServico} />
          </div>
          <p className="texto-suave">Por veterinário e por serviço não contam consultas canceladas.</p>
        </>
      )}

      {aba === 'financeiro' && financeiro.data && (
        <>
          <div className="resumo">
            <div className="cartao resumo-item">
              <span>Entradas</span>
              <strong>{moeda(financeiro.data.totalEntradas)}</strong>
            </div>
            <div className="cartao resumo-item">
              <span>Saídas</span>
              <strong>{moeda(financeiro.data.totalSaidas)}</strong>
            </div>
            <div className="cartao resumo-item">
              <span>Saldo</span>
              <strong>{moeda(financeiro.data.saldo)}</strong>
            </div>
          </div>
          <section className="cartao cartao-tabela" aria-label="Movimentação">
            {financeiro.data.movimentos.length === 0 ? (
              <p className="vazio">Nenhuma movimentação no período.</p>
            ) : (
              <div className="rolagem">
                <table className="tabela">
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Tipo</th>
                      <th>Descrição</th>
                      <th>Forma / categoria</th>
                      <th>Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {financeiro.data.movimentos.map((m, i) => (
                      <tr key={`${m.data}-${i}`}>
                        <td>{dataBr(m.data)}</td>
                        <td>
                          <span className={m.tipo === 'Entrada' ? 'selo selo-sucesso' : 'selo selo-neutro'}>{m.tipo}</span>
                        </td>
                        <td>{m.descricao}</td>
                        <td>{m.detalhe}</td>
                        <td>{moeda(m.valor)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  )
}
