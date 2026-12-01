import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { animais } from '../../api/endpoints'
import { Campo } from '../../components/Campo'
import { mensagemErro } from '../../lib/erros'

interface Props {
  titulo: string
  descricao: string
  /** Caminho base das telas do animal, ex.: "/prontuario" → "/prontuario/:animalId". */
  base: string
  acao: string
}

/** Primeiro passo do prontuário e da carteira: escolher o animal (T08 e T10 dos protótipos). */
export function BuscaAnimalPage({ titulo, descricao, base, acao }: Props) {
  const [busca, setBusca] = useState('')
  const { data, isPending, error } = useQuery({
    queryKey: ['animais', 'busca', busca],
    queryFn: () => animais.listar({ busca: busca || undefined, tamanhoPagina: 30 }),
  })

  return (
    <>
      <div className="pagina-topo">
        <div>
          <h1>{titulo}</h1>
          <p className="texto-suave">{descricao}</p>
        </div>
      </div>

      <section className="cartao cartao-tabela">
        <div className="busca">
          <Campo
            rotulo="Buscar animal ou tutor"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Nome do animal ou do tutor"
          />
        </div>

        {isPending && <p className="vazio">Carregando…</p>}
        {error && (
          <div className="alerta alerta-erro" role="alert">
            {mensagemErro(error)}
          </div>
        )}
        {data && data.itens.length === 0 && <p className="vazio">Nenhum animal encontrado.</p>}
        {data && data.itens.length > 0 && (
          <div className="rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Animal</th>
                  <th>Espécie</th>
                  <th>Tutor</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.itens.map((a) => (
                  <tr key={a.id}>
                    <td>{a.nome}</td>
                    <td>{a.especie}</td>
                    <td>{a.tutorNome}</td>
                    <td className="acoes">
                      <Link className="botao botao-secundario botao-pequeno" to={`${base}/${a.id}`}>
                        {acao}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
