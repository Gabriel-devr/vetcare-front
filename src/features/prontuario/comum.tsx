import { Link } from 'react-router-dom'
import type { Animal, SituacaoVacina } from '../../api/types'
import { useAuth } from '../../auth/useAuth'
import { idade } from '../../lib/datas'
import { rotuloSexo } from '../tutores/animalForm'
import { rotasDoAnimal } from './rotas'

export function CabecalhoAnimal({ animal, aba }: { animal: Animal; aba: 'historico' | 'vacinas' }) {
  const { usuario } = useAuth()
  const rotas = rotasDoAnimal(usuario!.perfil, animal.id)
  const detalhes = [
    animal.especie,
    animal.raca,
    rotuloSexo(animal.sexo),
    animal.dataNascimento ? idade(animal.dataNascimento) : null,
    animal.peso === null ? null : `${String(animal.peso).replace('.', ',')} kg`,
  ].filter(Boolean)

  return (
    <>
      <div className="pagina-topo">
        <div>
          <h1>{animal.nome}</h1>
          <p className="texto-suave">
            {detalhes.join(' · ')} · Tutor: {animal.tutorNome}
          </p>
        </div>
        <Link className="botao botao-secundario" to={rotas.voltar}>
          Voltar
        </Link>
      </div>

      {animal.observacoes && (
        <div className="alerta alerta-aviso">
          <strong>Observações:</strong> {animal.observacoes}
        </div>
      )}

      <nav className="abas" aria-label="Seções do animal">
        <Link className={aba === 'historico' ? 'aba aba-ativa' : 'aba'} to={rotas.historico}>
          Histórico clínico
        </Link>
        <Link className={aba === 'vacinas' ? 'aba aba-ativa' : 'aba'} to={rotas.vacinas}>
          Carteira de vacinação
        </Link>
      </nav>
    </>
  )
}

const situacoes: Record<SituacaoVacina, { rotulo: string; classe: string }> = {
  SemProximaDose: { rotulo: 'Sem próxima dose', classe: 'selo selo-neutro' },
  EmDia: { rotulo: 'Em dia', classe: 'selo selo-sucesso' },
  Atrasada: { rotulo: 'Atrasada', classe: 'selo selo-aviso' },
}

export function SituacaoBadge({ situacao }: { situacao: SituacaoVacina }) {
  const { rotulo, classe } = situacoes[situacao]
  return <span className={classe}>{rotulo}</span>
}

