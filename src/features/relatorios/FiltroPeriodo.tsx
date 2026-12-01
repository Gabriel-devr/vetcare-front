import { Campo } from '../../components/Campo'

interface Props {
  de: string
  ate: string
  aoMudar: (de: string, ate: string) => void
}

/** Período dos relatórios. Em branco, o servidor usa o padrão de cada tela. */
export function FiltroPeriodo({ de, ate, aoMudar }: Props) {
  return (
    <div className="busca" role="group" aria-label="Período">
      <Campo rotulo="De" type="date" value={de} max={ate || undefined} onChange={(e) => aoMudar(e.target.value, ate)} />
      <Campo rotulo="Até" type="date" value={ate} min={de || undefined} onChange={(e) => aoMudar(de, e.target.value)} />
      {(de || ate) && (
        <button type="button" className="botao botao-secundario" onClick={() => aoMudar('', '')}>
          Limpar período
        </button>
      )}
    </div>
  )
}
