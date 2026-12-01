
export type Perfil = 'Admin' | 'Recepcionista' | 'Veterinario' | 'Tutor'

export interface PaginaResultado<T> {
  itens: T[]
  pagina: number
  tamanhoPagina: number
  total: number
  totalPaginas: number
}

export interface ParametrosPagina {
  pagina?: number
  tamanhoPagina?: number
}

export interface Usuario {
  id: string
  nome: string
  email: string
  perfil: Perfil
  ativo: boolean
}

export interface LoginResposta {
  token: string
  expiraEm: string
  usuario: Usuario
}

export interface CriarUsuario {
  nome: string
  email: string
  senha: string
  perfil: Perfil
}

export interface AtualizarUsuario {
  nome: string
  email: string
  perfil: Perfil
}

export type Sexo = 'NaoInformado' | 'Macho' | 'Femea'

export interface Tutor {
  id: string
  nome: string
  cpf: string
  telefone: string
  email: string | null
  endereco: string | null
  aceitaEmails: boolean
  usuarioId: string | null
  quantidadeAnimais: number
}

export interface SalvarTutor {
  nome: string
  cpf: string
  telefone: string
  email?: string | null
  endereco?: string | null
  aceitaEmails: boolean
  usuarioId?: string | null
}

export interface Animal {
  id: string
  nome: string
  especie: string
  raca: string | null
  sexo: Sexo
  dataNascimento: string | null
  peso: number | null
  observacoes: string | null
  tutorId: string
  tutorNome: string
}

export interface SalvarAnimal {
  nome: string
  especie: string
  raca?: string | null
  sexo: Sexo
  dataNascimento?: string | null
  peso?: number | null
  observacoes?: string | null
  tutorId: string
}

export interface Veterinario {
  id: string
  usuarioId: string
  nome: string
  email: string
  crmv: string
  especialidade: string | null
  ativo: boolean
}

export interface Servico {
  id: string
  nome: string
  preco: number
  duracaoMinutos: number
  ativo: boolean
}

export interface CriarVeterinario {
  nome: string
  email: string
  senha: string
  crmv: string
  especialidade?: string | null
}

export interface AtualizarVeterinario {
  nome: string
  email: string
  crmv: string
  especialidade?: string | null
}

export interface SalvarServico {
  nome: string
  preco: number
  duracaoMinutos: number
  ativo: boolean
}

export interface Configuracao {
  nomeClinica: string
  telefone: string | null
  horarioAbertura: string
  horarioFechamento: string
  diasAntecedenciaLembreteVacina: number
  emailEnvio: string | null
}

/** Horários no formato "HH:mm:ss". */
export type SalvarConfiguracao = Configuracao

export interface RedefinirSenha {
  email: string
  token: string
  novaSenha: string
}

export interface Mensagem {
  mensagem: string
}

export type StatusConsulta = 'Agendada' | 'Cancelada' | 'Realizada'

export interface Consulta {
  id: string
  dataHora: string
  dataHoraFim: string
  status: StatusConsulta
  motivoCancelamento: string | null
  animalId: string
  animalNome: string
  tutorId: string
  tutorNome: string
  veterinarioId: string
  veterinarioNome: string
  servicoId: string
  servicoNome: string
}

export interface AgendarConsulta {
  animalId: string
  veterinarioId: string
  servicoId: string
  dataHora: string
}

export interface FiltroConsultas extends ParametrosPagina {
  data?: string
  dataInicio?: string
  dataFim?: string
  veterinarioId?: string
  animalId?: string
  tutorId?: string
  status?: StatusConsulta
}

export interface HorarioDisponivel {
  inicio: string
  fim: string
}

export interface ProblemDetails {
  status?: number
  title?: string
  detail?: string
  errors?: Record<string, string[]>
}

// ---------- Prontuário (REQ 10–13) ----------

export interface Prescricao {
  medicamento: string
  dose: string
  frequencia: string
  duracao: string
}

export interface PrescricaoItem extends Prescricao {
  id: string
}

export interface RegistrarAtendimento {
  consultaId: string
  queixa: string
  diagnostico: string
  procedimentos: string | null
  observacoes: string | null
  peso: number | null
  temperatura: number | null
  prescricoes: Prescricao[]
}

export interface Adendo {
  id: string
  texto: string
  usuarioId: string
  autorNome: string
  criadoEm: string
}

export interface Anexo {
  id: string
  atendimentoId: string
  nomeArquivo: string
  tipoConteudo: string
  tamanhoBytes: number
  criadoEm: string
}

export interface UrlAnexo {
  url: string
  expiraEm: string
}

export interface Atendimento {
  id: string
  consultaId: string
  dataAtendimento: string
  animalId: string
  animalNome: string
  veterinarioId: string
  veterinarioNome: string
  queixa: string
  diagnostico: string
  procedimentos: string | null
  observacoes: string | null
  peso: number | null
  temperatura: number | null
  prescricoes: PrescricaoItem[]
  adendos: Adendo[]
  anexos: Anexo[]
}

export interface HistoricoItem {
  atendimentoId: string
  consultaId: string
  dataAtendimento: string
  veterinarioNome: string
  queixa: string
  diagnostico: string
  quantidadePrescricoes: number
  quantidadeAdendos: number
}

export type SituacaoVacina = 'SemProximaDose' | 'EmDia' | 'Atrasada'

export interface RegistrarVacina {
  animalId: string
  tipo: string
  lote: string | null
  dataAplicacao: string
  proximaDose: string | null
}

export interface Vacina {
  id: string
  animalId: string
  animalNome: string
  veterinarioId: string
  veterinarioNome: string
  tipo: string
  lote: string | null
  dataAplicacao: string
  proximaDose: string | null
  situacao: SituacaoVacina
}

// ---------- Financeiro (REQ 14) ----------

export type FormaPagamento = 'Dinheiro' | 'Pix' | 'CartaoCredito' | 'CartaoDebito'
export type StatusPagamento = 'Confirmado' | 'Estornado'
export type CategoriaDespesa =
  | 'Medicamentos'
  | 'Insumos'
  | 'Equipamentos'
  | 'Salarios'
  | 'Aluguel'
  | 'Servicos'
  | 'Impostos'
  | 'Outros'

export interface Pagamento {
  id: string
  consultaId: string
  consultaDataHora: string
  animalNome: string
  tutorNome: string
  servicoNome: string
  valor: number
  forma: FormaPagamento
  dataPagamento: string
  status: StatusPagamento
  motivoEstorno: string | null
  registradoPorUsuarioId: string
}

export interface PendentePagamento {
  consultaId: string
  dataHora: string
  animalNome: string
  tutorNome: string
  servicoNome: string
  valorSugerido: number
}

export interface RegistrarPagamento {
  consultaId: string
  /** Vazio: o servidor usa o preço do serviço. */
  valor: number | null
  forma: FormaPagamento
}

export interface Despesa {
  id: string
  descricao: string
  categoria: CategoriaDespesa
  valor: number
  data: string
  registradoPorUsuarioId: string
}

export interface SalvarDespesa {
  descricao: string
  categoria: CategoriaDespesa
  valor: number
  data: string
}

// ---------- Relatórios (REQ 15 e 17) ----------

export interface PontoMensal {
  /** AAAA-MM */
  mes: string
  receita: number
  despesa: number
}

export interface ValorPorRotulo {
  rotulo: string
  valor: number
}

export interface DashboardFinanceiro {
  de: string
  ate: string
  receita: number
  despesas: number
  saldo: number
  consultasRealizadas: number
  consultasAReceber: number
  valorAReceber: number
  mensal: PontoMensal[]
  receitaPorForma: ValorPorRotulo[]
  despesaPorCategoria: ValorPorRotulo[]
}

export interface LinhaConsultas {
  rotulo: string
  quantidade: number
}

export interface RelatorioConsultas {
  de: string
  ate: string
  total: number
  porStatus: LinhaConsultas[]
  porVeterinario: LinhaConsultas[]
  porServico: LinhaConsultas[]
}

export interface MovimentoFinanceiro {
  data: string
  tipo: 'Entrada' | 'Saída'
  descricao: string
  detalhe: string
  valor: number
}

export interface RelatorioFinanceiro {
  de: string
  ate: string
  totalEntradas: number
  totalSaidas: number
  saldo: number
  movimentos: MovimentoFinanceiro[]
}

export interface PeriodoRelatorio {
  de?: string
  ate?: string
}
