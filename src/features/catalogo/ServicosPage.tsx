import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { catalogo } from '../../api/endpoints'
import type { Servico } from '../../api/types'
import { CadastroSimples, type CampoCadastro, type ColunaCadastro } from '../../components/CadastroSimples'
import { mensagemErro } from '../../lib/erros'
import { lerDecimal, moeda } from '../../lib/formatar'
import { ConfiguracaoForm } from './ConfiguracaoForm'

const servicoEsquema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome do serviço.'),
  preco: z.string().refine((v) => {
    const n = lerDecimal(v)
    return n !== null && n >= 0 && n <= 99999.99
  }, 'Informe um preço válido (0 para serviços sem cobrança).'),
  duracaoMinutos: z
    .string()
    .refine((v) => /^\d+$/.test(v.trim()) && Number(v) >= 5 && Number(v) <= 480, 'A duração deve ficar entre 5 e 480 minutos.'),
  ativo: z.boolean(),
})

type ServicoDados = z.infer<typeof servicoEsquema>

const servicoVazio: ServicoDados = { nome: '', preco: '', duracaoMinutos: '30', ativo: true }

const colunas: ColunaCadastro<Servico>[] = [
  { rotulo: 'Serviço', valor: (s) => s.nome },
  { rotulo: 'Preço', valor: (s) => moeda(s.preco) },
  { rotulo: 'Duração', valor: (s) => `${s.duracaoMinutos} min` },
  {
    rotulo: 'Situação',
    valor: (s) => (
      <span className={s.ativo ? 'selo selo-sucesso' : 'selo selo-neutro'}>{s.ativo ? 'Ativo' : 'Inativo'}</span>
    ),
  },
]

const campos: CampoCadastro<ServicoDados>[] = [
  { nome: 'nome', rotulo: 'Nome' },
  { nome: 'preco', rotulo: 'Preço (R$)', tipo: 'decimal', dica: 'Ex.: 150,00' },
  { nome: 'duracaoMinutos', rotulo: 'Duração (minutos)', tipo: 'inteiro' },
  { nome: 'ativo', rotulo: 'Disponível para agendamento', tipo: 'checkbox' },
]

function salvarServico(dados: ServicoDados, servico: Servico | null) {
  const corpo = {
    nome: dados.nome.trim(),
    preco: lerDecimal(dados.preco) ?? 0,
    duracaoMinutos: Number(dados.duracaoMinutos),
    ativo: dados.ativo,
  }
  return servico ? catalogo.atualizarServico(servico.id, corpo) : catalogo.criarServico(corpo)
}

export function ServicosPage() {
  const queryClient = useQueryClient()
  const servicos = useQuery({ queryKey: ['servicos', 'todos'], queryFn: () => catalogo.servicos(false) })

  const alternar = useMutation({
    mutationFn: (s: Servico) => catalogo.definirServicoAtivo(s.id, !s.ativo),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['servicos'] }),
  })

  return (
    <>
      <div className="pagina-topo">
        <div>
          <h1>Serviços e configurações</h1>
          <p className="texto-suave">Serviço não é excluído: desative para que ele deixe de aparecer no agendamento.</p>
        </div>
      </div>

      <h2>Serviços</h2>
      {alternar.error && (
        <div className="alerta alerta-erro" role="alert">
          {mensagemErro(alternar.error)}
        </div>
      )}
      <CadastroSimples<Servico, ServicoDados>
        nomeItem="serviço"
        itens={servicos.data}
        carregando={servicos.isPending}
        erro={servicos.error}
        colunas={colunas}
        campos={campos}
        esquema={servicoEsquema}
        vazio={servicoVazio}
        paraFormulario={(s) => ({
          nome: s.nome,
          preco: s.preco.toFixed(2).replace('.', ','),
          duracaoMinutos: String(s.duracaoMinutos),
          ativo: s.ativo,
        })}
        aoSalvar={salvarServico}
        acoesLinha={(s) => (
          <button
            type="button"
            className={s.ativo ? 'botao botao-perigo botao-pequeno' : 'botao botao-secundario botao-pequeno'}
            disabled={alternar.isPending}
            onClick={() => alternar.mutate(s)}
          >
            {s.ativo ? 'Desativar' : 'Ativar'}
          </button>
        )}
      />

      <ConfiguracaoForm />
    </>
  )
}
