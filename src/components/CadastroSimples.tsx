import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useForm, type DefaultValues, type FieldValues, type Path, type Resolver } from 'react-hook-form'
import type { z } from 'zod'
import { mensagemErro } from '../lib/erros'
import { Campo, CampoSelect } from './Campo'

/**
 * Componente genérico de listagem + formulário para os cadastros simples
 * (documentação, seção 13). Cada tela informa só as colunas, os campos, a validação
 * e as chamadas da API; a tabela, a edição, as mensagens e o recarregamento ficam aqui.
 */

export interface ColunaCadastro<T> {
  rotulo: string
  valor: (item: T) => ReactNode
}

export interface CampoCadastro<D> {
  nome: keyof D & string
  rotulo: string
  /** "decimal" e "inteiro" usam teclado numérico; os valores do formulário são sempre texto ou booleano. */
  tipo?: 'texto' | 'email' | 'decimal' | 'inteiro' | 'hora' | 'checkbox' | 'select'
  opcoes?: { valor: string; rotulo: string }[]
  dica?: string
}

interface Props<T extends { id: string }, D extends FieldValues> {
  /** Nome do item no singular, usado nos títulos: "serviço" → "Novo serviço" / "Editar serviço". */
  nomeItem: string
  /** Gênero do nome para "Novo"/"Nova" e "criado"/"criada". */
  feminino?: boolean
  itens: T[] | undefined
  carregando: boolean
  erro: unknown
  colunas: ColunaCadastro<T>[]
  campos: CampoCadastro<D>[]
  esquema: z.ZodType<D>
  vazio: D
  paraFormulario: (item: T) => D
  aoSalvar: (dados: D, item: T | null) => Promise<unknown>
  /** Botões extras em cada linha (ex.: ativar/desativar). */
  acoesLinha?: (item: T) => ReactNode
  rodapeTabela?: ReactNode
}

export function CadastroSimples<T extends { id: string }, D extends FieldValues>(props: Props<T, D>) {
  const [editando, setEditando] = useState<T | null>(null)
  const { itens, carregando, erro, colunas, acoesLinha, rodapeTabela } = props

  return (
    <div className="layout-2">
      <section className="cartao cartao-tabela">
        {carregando && <p className="vazio">Carregando…</p>}
        {!!erro && (
          <div className="alerta alerta-erro" role="alert">
            {mensagemErro(erro)}
          </div>
        )}
        {itens && itens.length === 0 && <p className="vazio">Nenhum registro cadastrado.</p>}
        {itens && itens.length > 0 && (
          <div className="rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  {colunas.map((c) => (
                    <th key={c.rotulo}>{c.rotulo}</th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody>
                {itens.map((item) => (
                  <tr key={item.id}>
                    {colunas.map((c) => (
                      <td key={c.rotulo}>{c.valor(item)}</td>
                    ))}
                    <td>
                      <div className="acoes">
                        <button
                          type="button"
                          className="botao botao-secundario botao-pequeno"
                          onClick={() => setEditando(item)}
                        >
                          Editar
                        </button>
                        {acoesLinha?.(item)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {rodapeTabela}
      </section>

      <FormularioCadastro<T, D>
        key={editando?.id ?? 'novo'}
        {...props}
        item={editando}
        aoConcluir={() => setEditando(null)}
      />
    </div>
  )
}

function FormularioCadastro<T extends { id: string }, D extends FieldValues>({
  nomeItem,
  feminino,
  campos,
  esquema,
  vazio,
  paraFormulario,
  aoSalvar,
  item,
  aoConcluir,
}: Props<T, D> & { item: T | null; aoConcluir: () => void }) {
  const queryClient = useQueryClient()
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const criando = item === null
  const titulo = `${criando ? (feminino ? 'Nova' : 'Novo') : 'Editar'} ${nomeItem}`

  const form = useForm<D>({
    resolver: zodResolver(esquema as never) as unknown as Resolver<D>,
    defaultValues: (item ? paraFormulario(item) : vazio) as DefaultValues<D>,
  })
  const {
    register,
    formState: { errors, isSubmitting },
  } = form

  const salvar = form.handleSubmit(async (dados) => {
    setErro(null)
    setAviso(null)
    try {
      await aoSalvar(dados, item)
      await queryClient.invalidateQueries()
      if (item) {
        aoConcluir()
      } else {
        form.reset(vazio)
        setAviso(`${nomeItem[0].toUpperCase()}${nomeItem.slice(1)} ${feminino ? 'criada' : 'criado'}.`)
      }
    } catch (e) {
      setErro(mensagemErro(e))
    }
  })

  return (
    <form className="cartao" aria-label={titulo} onSubmit={salvar} noValidate>
      <h2>{titulo}</h2>

      <div className="campos-pilha">
        {campos.map((campo) => {
          const nome = campo.nome as Path<D>
          const mensagem = (errors[campo.nome] as { message?: string } | undefined)?.message

          if (campo.tipo === 'checkbox') {
            return (
              <label key={campo.nome} className="check">
                <input type="checkbox" {...register(nome)} />
                {campo.rotulo}
              </label>
            )
          }
          if (campo.tipo === 'select') {
            return (
              <CampoSelect key={campo.nome} rotulo={campo.rotulo} erro={mensagem} {...register(nome)}>
                {campo.opcoes?.map((o) => (
                  <option key={o.valor} value={o.valor}>
                    {o.rotulo}
                  </option>
                ))}
              </CampoSelect>
            )
          }
          const tipoInput = campo.tipo === 'email' ? 'email' : campo.tipo === 'hora' ? 'time' : 'text'
          const teclado = campo.tipo === 'decimal' ? 'decimal' : campo.tipo === 'inteiro' ? 'numeric' : undefined
          return (
            <Campo
              key={campo.nome}
              rotulo={campo.rotulo}
              type={tipoInput}
              inputMode={teclado}
              placeholder={campo.dica}
              erro={mensagem}
              {...register(nome)}
            />
          )
        })}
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

      <button type="submit" className="botao botao-primario botao-bloco" disabled={isSubmitting}>
        Salvar {nomeItem}
      </button>
      {!criando && (
        <button type="button" className="botao botao-secundario botao-bloco" onClick={aoConcluir}>
          Cancelar edição
        </button>
      )}
    </form>
  )
}
