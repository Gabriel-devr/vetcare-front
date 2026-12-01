import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { z } from 'zod'
import { financeiro } from '../../api/endpoints'
import type { CategoriaDespesa, Despesa } from '../../api/types'
import { CadastroSimples, type CampoCadastro, type ColunaCadastro } from '../../components/CadastroSimples'
import { CampoSelect } from '../../components/Campo'
import { dataBr, hojeISO } from '../../lib/datas'
import { mensagemErro } from '../../lib/erros'
import { lerDecimal, moeda } from '../../lib/formatar'
import { categoriasDespesa, rotuloCategoria } from './comum'

const esquema = z.object({
  descricao: z.string().trim().min(3, 'Informe a descrição (mínimo 3 caracteres).'),
  categoria: z.string().min(1, 'Escolha a categoria.'),
  valor: z.string().refine((v) => {
    const n = lerDecimal(v)
    return n !== null && n > 0 && n <= 1_000_000
  }, 'Informe um valor maior que zero.'),
  data: z
    .string()
    .min(1, 'Informe a data.')
    .refine((d) => d <= hojeISO(), 'A data não pode estar no futuro.'),
})

type Dados = z.infer<typeof esquema>

const colunas: ColunaCadastro<Despesa>[] = [
  { rotulo: 'Data', valor: (d) => dataBr(d.data) },
  { rotulo: 'Descrição', valor: (d) => d.descricao },
  { rotulo: 'Categoria', valor: (d) => rotuloCategoria(d.categoria) },
  { rotulo: 'Valor', valor: (d) => moeda(d.valor) },
]

const campos: CampoCadastro<Dados>[] = [
  { nome: 'descricao', rotulo: 'Descrição' },
  {
    nome: 'categoria',
    rotulo: 'Categoria',
    tipo: 'select',
    opcoes: categoriasDespesa.map((c) => ({ valor: c.valor, rotulo: c.rotulo })),
  },
  { nome: 'valor', rotulo: 'Valor (R$)', tipo: 'decimal' },
  { nome: 'data', rotulo: 'Data' },
]

function salvar(dados: Dados, despesa: Despesa | null) {
  const corpo = {
    descricao: dados.descricao.trim(),
    categoria: dados.categoria as CategoriaDespesa,
    valor: lerDecimal(dados.valor) ?? 0,
    data: dados.data,
  }
  return despesa ? financeiro.atualizarDespesa(despesa.id, corpo) : financeiro.criarDespesa(corpo)
}

/** REQ 14 — despesas da clínica (T16, somente Admin). */
export function DespesasPage() {
  const queryClient = useQueryClient()
  const [categoria, setCategoria] = useState('')
  const despesas = useQuery({
    queryKey: ['despesas', categoria],
    queryFn: () => financeiro.despesas({ categoria: categoria || undefined, tamanhoPagina: 100 }),
  })

  const excluir = useMutation({
    mutationFn: (d: Despesa) => financeiro.excluirDespesa(d.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['despesas'] }),
  })

  return (
    <>
      <div className="pagina-topo">
        <div>
          <h1>Despesas</h1>
          <p className="texto-suave">Toda alteração e exclusão fica registrada na auditoria.</p>
        </div>
      </div>

      <div className="busca">
        <CampoSelect rotulo="Filtrar por categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          <option value="">Todas</option>
          {categoriasDespesa.map((c) => (
            <option key={c.valor} value={c.valor}>
              {c.rotulo}
            </option>
          ))}
        </CampoSelect>
      </div>

      {excluir.error && (
        <div className="alerta alerta-erro" role="alert">
          {mensagemErro(excluir.error)}
        </div>
      )}
      <CadastroSimples<Despesa, Dados>
        nomeItem="despesa"
        feminino
        itens={despesas.data?.itens}
        carregando={despesas.isPending}
        erro={despesas.error}
        colunas={colunas}
        campos={campos}
        esquema={esquema}
        vazio={{ descricao: '', categoria: 'Outros', valor: '', data: hojeISO() }}
        paraFormulario={(d) => ({
          descricao: d.descricao,
          categoria: d.categoria,
          valor: d.valor.toFixed(2).replace('.', ','),
          data: d.data,
        })}
        aoSalvar={salvar}
        acoesLinha={(d) => (
          <button
            type="button"
            className="botao botao-perigo botao-pequeno"
            disabled={excluir.isPending}
            onClick={() => {
              if (window.confirm(`Excluir a despesa "${d.descricao}"?`)) excluir.mutate(d)
            }}
          >
            Excluir
          </button>
        )}
      />
    </>
  )
}
