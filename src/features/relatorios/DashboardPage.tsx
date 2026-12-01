import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { relatorios } from '../../api/endpoints'
import type { ValorPorRotulo } from '../../api/types'
import { dataBr } from '../../lib/datas'
import { mensagemErro } from '../../lib/erros'
import { moeda } from '../../lib/formatar'
import { rotuloMes } from './baixarArquivo'
import { FiltroPeriodo } from './FiltroPeriodo'

function Indicador({ rotulo, valor, dica }: { rotulo: string; valor: string; dica?: string }) {
  return (
    <div className="cartao resumo-item">
      <span>{rotulo}</span>
      <strong>{valor}</strong>
      {dica && <small>{dica}</small>}
    </div>
  )
}

function Distribuicao({ titulo, itens }: { titulo: string; itens: ValorPorRotulo[] }) {
  const total = itens.reduce((soma, i) => soma + i.valor, 0)
  return (
    <section className="cartao" aria-label={titulo}>
      <h2>{titulo}</h2>
      {itens.length === 0 ? (
        <p className="vazio">Sem movimento no período.</p>
      ) : (
        <ul className="distribuicao">
          {itens.map((i) => (
            <li key={i.rotulo}>
              <span>{i.rotulo}</span>
              <span className="distribuicao-barra" aria-hidden="true">
                <span style={{ width: `${total > 0 ? (i.valor / total) * 100 : 0}%` }} />
              </span>
              <strong>{moeda(i.valor)}</strong>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** REQ 15 — dashboard financeiro (T11), somente Admin. */
export function DashboardPage() {
  const [de, setDe] = useState('')
  const [ate, setAte] = useState('')
  const { data, isPending, error } = useQuery({
    queryKey: ['relatorios', 'dashboard', de, ate],
    queryFn: () => relatorios.dashboard({ de: de || undefined, ate: ate || undefined }),
  })

  const maior = data ? Math.max(1, ...data.mensal.flatMap((m) => [m.receita, m.despesa])) : 1

  return (
    <>
      <div className="pagina-topo">
        <div>
          <h1>Dashboard financeiro</h1>
          <p className="texto-suave">
            {data ? `Período: ${dataBr(data.de)} a ${dataBr(data.ate)}.` : 'Por padrão, os últimos 6 meses.'} A receita conta só
            pagamentos confirmados.
          </p>
        </div>
      </div>

      <FiltroPeriodo
        de={de}
        ate={ate}
        aoMudar={(novoDe, novoAte) => {
          setDe(novoDe)
          setAte(novoAte)
        }}
      />

      {isPending && <p className="vazio">Carregando…</p>}
      {error && (
        <div className="alerta alerta-erro" role="alert">
          {mensagemErro(error)}
        </div>
      )}

      {data && (
        <>
          <div className="resumo resumo-4">
            <Indicador rotulo="Receita" valor={moeda(data.receita)} />
            <Indicador rotulo="Despesas" valor={moeda(data.despesas)} />
            <Indicador rotulo="Saldo" valor={moeda(data.saldo)} dica={data.saldo < 0 ? 'Despesas maiores que a receita' : undefined} />
            <Indicador
              rotulo="A receber"
              valor={moeda(data.valorAReceber)}
              dica={`${data.consultasAReceber} de ${data.consultasRealizadas} consultas realizadas`}
            />
          </div>

          <section className="cartao" aria-label="Receita e despesas por mês">
            <h2>Receita e despesas por mês</h2>
            <div className="grafico-barras" role="img" aria-label="Gráfico de barras: receita e despesas por mês">
              {data.mensal.map((m) => (
                <div key={m.mes} className="grafico-mes">
                  <div className="grafico-colunas">
                    <span className="barra barra-receita" style={{ height: `${(m.receita / maior) * 100}%` }} />
                    <span className="barra barra-despesa" style={{ height: `${(m.despesa / maior) * 100}%` }} />
                  </div>
                  <span className="grafico-rotulo">{rotuloMes(m.mes)}</span>
                </div>
              ))}
            </div>
            <p className="legenda">
              <span className="barra-legenda barra-receita" /> Receita <span className="barra-legenda barra-despesa" /> Despesas
            </p>

            <div className="rolagem">
              <table className="tabela" aria-label="Valores por mês">
                <thead>
                  <tr>
                    <th>Mês</th>
                    <th>Receita</th>
                    <th>Despesas</th>
                    <th>Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {data.mensal.map((m) => (
                    <tr key={m.mes}>
                      <td>{rotuloMes(m.mes)}</td>
                      <td>{moeda(m.receita)}</td>
                      <td>{moeda(m.despesa)}</td>
                      <td>{moeda(m.receita - m.despesa)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="duas-colunas igual">
            <Distribuicao titulo="Receita por forma de pagamento" itens={data.receitaPorForma} />
            <Distribuicao titulo="Despesas por categoria" itens={data.despesaPorCategoria} />
          </div>
        </>
      )}
    </>
  )
}
