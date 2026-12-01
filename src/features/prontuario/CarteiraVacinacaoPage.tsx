import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { prontuario } from '../../api/endpoints'
import { Campo } from '../../components/Campo'
import { useAuth } from '../../auth/useAuth'
import { dataBr, hojeISO } from '../../lib/datas'
import { mensagemErro } from '../../lib/erros'
import { CabecalhoAnimal, SituacaoBadge } from './comum'
import { useAnimal } from './useAnimal'

/**
 * REQ 12 — carteira de vacinação (T10). Veterinário registra; Admin e Tutor (só do próprio animal) consultam.
 * A Recepcionista não tem acesso. Dose registrada não é editada.
 */
export function CarteiraVacinacaoPage() {
  const { animalId } = useParams()
  const { usuario } = useAuth()
  const queryClient = useQueryClient()
  const animal = useAnimal(animalId)
  const carteira = useQuery({
    queryKey: ['carteira', animalId],
    queryFn: () => prontuario.carteira(animalId!),
    enabled: !!animalId,
  })

  const [tipo, setTipo] = useState('')
  const [lote, setLote] = useState('')
  const [aplicacao, setAplicacao] = useState(hojeISO())
  const [proxima, setProxima] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  async function registrar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    setAviso(null)
    if (tipo.trim().length < 2) return setErro('Informe a vacina.')
    if (!aplicacao) return setErro('Informe a data de aplicação.')
    if (proxima && proxima <= aplicacao) return setErro('A próxima dose deve ser posterior à data de aplicação.')

    setSalvando(true)
    try {
      await prontuario.registrarVacina({
        animalId: animalId!,
        tipo: tipo.trim(),
        lote: lote.trim() || null,
        dataAplicacao: aplicacao,
        proximaDose: proxima || null,
      })
      await queryClient.invalidateQueries({ queryKey: ['carteira', animalId] })
      setTipo('')
      setLote('')
      setProxima('')
      setAviso('Vacina registrada.')
    } catch (e) {
      setErro(mensagemErro(e))
    } finally {
      setSalvando(false)
    }
  }

  if (animal.error) {
    return (
      <div className="alerta alerta-erro" role="alert">
        {mensagemErro(animal.error)}
      </div>
    )
  }
  if (!animal.data) return <p className="texto-suave">Carregando…</p>

  const podeRegistrar = usuario?.perfil === 'Veterinario'

  return (
    <>
      <CabecalhoAnimal animal={animal.data} aba="vacinas" />

      <div className={podeRegistrar ? 'duas-colunas' : undefined}>
        <section className="cartao cartao-tabela">
          {carteira.isPending && <p className="vazio">Carregando…</p>}
          {carteira.error && (
            <div className="alerta alerta-erro" role="alert">
              {mensagemErro(carteira.error)}
            </div>
          )}
          {carteira.data && carteira.data.length === 0 && <p className="vazio">Nenhuma vacina registrada.</p>}
          {carteira.data && carteira.data.length > 0 && (
            <div className="rolagem">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Vacina</th>
                    <th>Aplicação</th>
                    <th>Lote</th>
                    <th>Próxima dose</th>
                    <th>Situação</th>
                    <th>Veterinário</th>
                  </tr>
                </thead>
                <tbody>
                  {carteira.data.map((v) => (
                    <tr key={v.id}>
                      <td>{v.tipo}</td>
                      <td>{dataBr(v.dataAplicacao)}</td>
                      <td>{v.lote ?? '—'}</td>
                      <td>{v.proximaDose ? dataBr(v.proximaDose) : '—'}</td>
                      <td>
                        <SituacaoBadge situacao={v.situacao} />
                      </td>
                      <td>{v.veterinarioNome}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {podeRegistrar && (
          <form className="cartao" aria-label="Registrar vacina" onSubmit={registrar} noValidate>
            <h2>Registrar vacina</h2>
            <div className="campos-pilha">
              <Campo rotulo="Vacina" value={tipo} onChange={(e) => setTipo(e.target.value)} placeholder="Ex.: V10, Antirrábica" />
              <Campo rotulo="Lote" value={lote} onChange={(e) => setLote(e.target.value)} />
              <Campo rotulo="Data de aplicação" type="date" max={hojeISO()} value={aplicacao} onChange={(e) => setAplicacao(e.target.value)} />
              <Campo rotulo="Próxima dose" type="date" value={proxima} onChange={(e) => setProxima(e.target.value)} />
            </div>
            <p className="texto-suave">
              O tutor recebe um lembrete por e-mail quando a próxima dose estiver perto. Registros não podem ser editados.
            </p>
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
              {salvando ? 'Salvando…' : 'Registrar vacina'}
            </button>
          </form>
        )}
      </div>
    </>
  )
}
