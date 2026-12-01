import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { prontuario } from '../../api/endpoints'
import { Paginacao } from '../../components/Paginacao'
import { dataHoraBr } from '../../lib/datas'
import { mensagemErro } from '../../lib/erros'
import { CabecalhoAnimal } from './comum'
import { useAnimal } from './useAnimal'

/** REQ 11 — histórico clínico do animal (T08). */
export function HistoricoAnimalPage() {
  const { animalId } = useParams()
  const [pagina, setPagina] = useState(1)
  const animal = useAnimal(animalId)
  const historico = useQuery({
    queryKey: ['prontuario', animalId, pagina],
    queryFn: () => prontuario.historico(animalId!, { pagina, tamanhoPagina: 10 }),
    enabled: !!animalId,
  })

  if (animal.error) {
    return (
      <div className="alerta alerta-erro" role="alert">
        {mensagemErro(animal.error)}
      </div>
    )
  }
  if (!animal.data) return <p className="texto-suave">Carregando…</p>

  return (
    <>
      <CabecalhoAnimal animal={animal.data} aba="historico" />

      <section className="cartao cartao-tabela">
        {historico.isPending && <p className="vazio">Carregando…</p>}
        {historico.error && (
          <div className="alerta alerta-erro" role="alert">
            {mensagemErro(historico.error)}
          </div>
        )}
        {historico.data && historico.data.itens.length === 0 && (
          <p className="vazio">Nenhum atendimento registrado para este animal.</p>
        )}
        {historico.data && historico.data.itens.length > 0 && (
          <>
            <div className="rolagem">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Veterinário</th>
                    <th>Queixa</th>
                    <th>Diagnóstico</th>
                    <th>Receitas</th>
                    <th>Adendos</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {historico.data.itens.map((h) => (
                    <tr key={h.atendimentoId}>
                      <td>{dataHoraBr(h.dataAtendimento)}</td>
                      <td>{h.veterinarioNome}</td>
                      <td>{h.queixa}</td>
                      <td>{h.diagnostico}</td>
                      <td>{h.quantidadePrescricoes}</td>
                      <td>{h.quantidadeAdendos}</td>
                      <td className="acoes">
                        <Link className="botao botao-secundario botao-pequeno" to={`/atendimentos/${h.atendimentoId}`}>
                          Abrir
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Paginacao
              pagina={historico.data.pagina}
              totalPaginas={historico.data.totalPaginas}
              total={historico.data.total}
              aoMudar={setPagina}
            />
          </>
        )}
      </section>
    </>
  )
}
