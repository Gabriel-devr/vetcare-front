import { api, baixar } from './client'
import type {
  AgendarConsulta,
  Animal,
  Atendimento,
  Anexo,
  AtualizarUsuario,
  AtualizarVeterinario,
  Configuracao,
  Consulta,
  CriarUsuario,
  CriarVeterinario,
  DashboardFinanceiro,
  Despesa,
  FiltroConsultas,
  HistoricoItem,
  HorarioDisponivel,
  LoginResposta,
  Mensagem,
  Pagamento,
  PaginaResultado,
  ParametrosPagina,
  PendentePagamento,
  PeriodoRelatorio,
  RedefinirSenha,
  RelatorioConsultas,
  RelatorioFinanceiro,
  RegistrarAtendimento,
  RegistrarPagamento,
  RegistrarVacina,
  SalvarAnimal,
  SalvarConfiguracao,
  SalvarDespesa,
  SalvarServico,
  SalvarTutor,
  Servico,
  StatusPagamento,
  Tutor,
  UrlAnexo,
  Usuario,
  Vacina,
  Veterinario,
} from './types'

export const auth = {
  login: (email: string, senha: string) =>
    api<LoginResposta>('/api/auth/login', { method: 'POST', body: { email, senha }, publica: true }),
  me: () => api<Usuario>('/api/auth/me'),
  recuperarSenha: (email: string) =>
    api<Mensagem>('/api/auth/recuperar-senha', { method: 'POST', body: { email }, publica: true }),
  redefinirSenha: (dados: RedefinirSenha) =>
    api<void>('/api/auth/redefinir-senha', { method: 'POST', body: dados, publica: true }),
}

export const usuarios = {
  listar: (p: ParametrosPagina & { busca?: string; perfil?: string } = {}) =>
    api<PaginaResultado<Usuario>>('/api/usuarios', { query: { ...p } }),
  obter: (id: string) => api<Usuario>(`/api/usuarios/${id}`),
  criar: (dados: CriarUsuario) => api<Usuario>('/api/usuarios', { method: 'POST', body: dados }),
  atualizar: (id: string, dados: AtualizarUsuario) =>
    api<Usuario>(`/api/usuarios/${id}`, { method: 'PUT', body: dados }),
  definirAtivo: (id: string, ativo: boolean) =>
    api<Usuario>(`/api/usuarios/${id}/ativo`, { method: 'PATCH', body: { ativo } }),
}

export const tutores = {
  listar: (p: ParametrosPagina & { busca?: string } = {}) =>
    api<PaginaResultado<Tutor>>('/api/tutores', { query: { ...p } }),
  obter: (id: string) => api<Tutor>(`/api/tutores/${id}`),
  animais: (id: string, p: ParametrosPagina = {}) =>
    api<PaginaResultado<Animal>>(`/api/tutores/${id}/animais`, { query: { ...p } }),
  criar: (dados: SalvarTutor) => api<Tutor>('/api/tutores', { method: 'POST', body: dados }),
  atualizar: (id: string, dados: SalvarTutor) =>
    api<Tutor>(`/api/tutores/${id}`, { method: 'PUT', body: dados }),
  excluir: (id: string) => api<void>(`/api/tutores/${id}`, { method: 'DELETE' }),
}

export const animais = {
  listar: (p: ParametrosPagina & { busca?: string; tutorId?: string } = {}) =>
    api<PaginaResultado<Animal>>('/api/animais', { query: { ...p } }),
  obter: (id: string) => api<Animal>(`/api/animais/${id}`),
  criar: (dados: SalvarAnimal) => api<Animal>('/api/animais', { method: 'POST', body: dados }),
  atualizar: (id: string, dados: SalvarAnimal) =>
    api<Animal>(`/api/animais/${id}`, { method: 'PUT', body: dados }),
  excluir: (id: string) => api<void>(`/api/animais/${id}`, { method: 'DELETE' }),
}

export const catalogo = {
  veterinarios: (somenteAtivos = true) =>
    api<Veterinario[]>('/api/veterinarios', { query: { somenteAtivos } }),
  servicos: (somenteAtivos = true) => api<Servico[]>('/api/servicos', { query: { somenteAtivos } }),
  configuracao: () => api<Configuracao>('/api/configuracao'),

  criarVeterinario: (dados: CriarVeterinario) =>
    api<Veterinario>('/api/veterinarios', { method: 'POST', body: dados }),
  atualizarVeterinario: (id: string, dados: AtualizarVeterinario) =>
    api<Veterinario>(`/api/veterinarios/${id}`, { method: 'PUT', body: dados }),

  criarServico: (dados: SalvarServico) => api<Servico>('/api/servicos', { method: 'POST', body: dados }),
  atualizarServico: (id: string, dados: SalvarServico) =>
    api<Servico>(`/api/servicos/${id}`, { method: 'PUT', body: dados }),
  definirServicoAtivo: (id: string, ativo: boolean) =>
    api<Servico>(`/api/servicos/${id}/ativo`, { method: 'PATCH', body: { ativo } }),

  salvarConfiguracao: (dados: SalvarConfiguracao) =>
    api<Configuracao>('/api/configuracao', { method: 'PUT', body: dados }),
}

export const consultas = {
  listar: (filtro: FiltroConsultas = {}) =>
    api<PaginaResultado<Consulta>>('/api/consultas', { query: { ...filtro } }),
  obter: (id: string) => api<Consulta>(`/api/consultas/${id}`),
  horariosDisponiveis: (veterinarioId: string, data: string, servicoId: string) =>
    api<HorarioDisponivel[]>('/api/consultas/horarios-disponiveis', {
      query: { veterinarioId, data, servicoId },
    }),
  agendar: (dados: AgendarConsulta) => api<Consulta>('/api/consultas', { method: 'POST', body: dados }),
  cancelar: (id: string, motivo: string) =>
    api<Consulta>(`/api/consultas/${id}/cancelar`, { method: 'PATCH', body: { motivo } }),
}

export const prontuario = {
  registrarAtendimento: (dados: RegistrarAtendimento) =>
    api<Atendimento>('/api/atendimentos', { method: 'POST', body: dados }),
  atendimento: (id: string) => api<Atendimento>(`/api/atendimentos/${id}`),
  atendimentoDaConsulta: (consultaId: string) =>
    api<Atendimento>(`/api/atendimentos/por-consulta/${consultaId}`),
  // Atendimento não tem edição: correção é um adendo.
  adicionarAdendo: (id: string, texto: string) =>
    api<Atendimento>(`/api/atendimentos/${id}/adendos`, { method: 'POST', body: { texto } }),
  enviarAnexo: (id: string, arquivo: File) => {
    const dados = new FormData()
    dados.append('arquivo', arquivo)
    return api<Anexo>(`/api/atendimentos/${id}/anexos`, { method: 'POST', body: dados })
  },
  urlDoAnexo: (id: string, anexoId: string) =>
    api<UrlAnexo>(`/api/atendimentos/${id}/anexos/${anexoId}/url`),
  historico: (animalId: string, p: ParametrosPagina = {}) =>
    api<PaginaResultado<HistoricoItem>>(`/api/animais/${animalId}/prontuario`, { query: { ...p } }),
  carteira: (animalId: string) => api<Vacina[]>(`/api/animais/${animalId}/vacinas`),
  registrarVacina: (dados: RegistrarVacina) => api<Vacina>('/api/vacinas', { method: 'POST', body: dados }),
}

export const financeiro = {
  pagamentos: (p: ParametrosPagina & { status?: StatusPagamento; de?: string; ate?: string } = {}) =>
    api<PaginaResultado<Pagamento>>('/api/pagamentos', { query: { ...p } }),
  pendentes: (p: ParametrosPagina = {}) =>
    api<PaginaResultado<PendentePagamento>>('/api/pagamentos/pendentes', { query: { ...p } }),
  registrarPagamento: (dados: RegistrarPagamento) =>
    api<Pagamento>('/api/pagamentos', { method: 'POST', body: dados }),
  // Pagamento não é editado nem apagado: a correção é o estorno (só Admin).
  estornar: (id: string, motivo: string) =>
    api<Pagamento>(`/api/pagamentos/${id}/estornar`, { method: 'PATCH', body: { motivo } }),

  despesas: (p: ParametrosPagina & { categoria?: string } = {}) =>
    api<PaginaResultado<Despesa>>('/api/despesas', { query: { ...p } }),
  criarDespesa: (dados: SalvarDespesa) => api<Despesa>('/api/despesas', { method: 'POST', body: dados }),
  atualizarDespesa: (id: string, dados: SalvarDespesa) =>
    api<Despesa>(`/api/despesas/${id}`, { method: 'PUT', body: dados }),
  excluirDespesa: (id: string) => api<void>(`/api/despesas/${id}`, { method: 'DELETE' }),
}

export const relatorios = {
  dashboard: (p: PeriodoRelatorio = {}) => api<DashboardFinanceiro>('/api/relatorios/dashboard', { query: { ...p } }),
  consultas: (p: PeriodoRelatorio = {}) => api<RelatorioConsultas>('/api/relatorios/consultas', { query: { ...p } }),
  financeiro: (p: PeriodoRelatorio = {}) => api<RelatorioFinanceiro>('/api/relatorios/financeiro', { query: { ...p } }),
  consultasCsv: (p: PeriodoRelatorio = {}) => baixar('/api/relatorios/consultas/csv', { ...p }),
  financeiroCsv: (p: PeriodoRelatorio = {}) => baixar('/api/relatorios/financeiro/csv', { ...p }),
}

export const minhaArea = {
  animais: (p: ParametrosPagina = {}) => api<PaginaResultado<Animal>>('/api/me/animais', { query: { ...p } }),
  consultas: (p: ParametrosPagina = {}) =>
    api<PaginaResultado<Consulta>>('/api/me/consultas', { query: { ...p } }),
}

export const saude = {
  verificar: () => api<{ status: string; checks: Record<string, string> }>('/health', { publica: true }),
}
