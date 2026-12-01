import { http, HttpResponse } from 'msw'
import type {
  Anexo,
  Animal,
  Atendimento,
  Configuracao,
  Consulta,
  DashboardFinanceiro,
  Despesa,
  Pagamento,
  RegistrarPagamento,
  RelatorioConsultas,
  RelatorioFinanceiro,
  SalvarDespesa,
  RegistrarAtendimento,
  RegistrarVacina,
  SalvarAnimal,
  SalvarTutor,
  SalvarConfiguracao,
  SalvarServico,
  Servico,
  Tutor,
  Usuario,
  Vacina,
  Veterinario,
} from '../api/types'

export const SENHA_MOCK = 'Demo1234'

/** Token aceito pela API simulada em /api/auth/redefinir-senha. */
export const TOKEN_REDEFINICAO_MOCK = 'token-valido-mock'

const ids = {
  admin: '00000000-0000-4000-8000-000000000001',
  recepcao: '00000000-0000-4000-8000-000000000002',
  vetAna: '00000000-0000-4000-8000-000000000003',
  vetCarlos: '00000000-0000-4000-8000-000000000004',
  tutorMaria: '00000000-0000-4000-8000-000000000005',
}

export const usuariosMock: Usuario[] = [
  { id: ids.admin, nome: 'Administrador VetCare', email: 'admin@vetcare.local', perfil: 'Admin', ativo: true },
  { id: ids.recepcao, nome: 'Recepção VetCare', email: 'recepcao@vetcare.local', perfil: 'Recepcionista', ativo: true },
  { id: ids.vetAna, nome: 'Dra. Ana Souza', email: 'ana.vet@vetcare.local', perfil: 'Veterinario', ativo: true },
  { id: ids.vetCarlos, nome: 'Dr. Carlos Lima', email: 'carlos.vet@vetcare.local', perfil: 'Veterinario', ativo: true },
  { id: ids.tutorMaria, nome: 'Maria Oliveira', email: 'maria.tutor@vetcare.local', perfil: 'Tutor', ativo: true },
]

const veterinarios: Veterinario[] = [
  { id: 'v1', usuarioId: ids.vetAna, nome: 'Dra. Ana Souza', email: 'ana.vet@vetcare.local', crmv: 'CRMV-BA 12345', especialidade: 'Clínica geral', ativo: true },
  { id: 'v2', usuarioId: ids.vetCarlos, nome: 'Dr. Carlos Lima', email: 'carlos.vet@vetcare.local', crmv: 'CRMV-BA 67890', especialidade: 'Dermatologia', ativo: true },
]

const servicos: Servico[] = [
  { id: 's1', nome: 'Consulta clínica', preco: 150, duracaoMinutos: 30, ativo: true },
  { id: 's2', nome: 'Vacinação', preco: 90, duracaoMinutos: 15, ativo: true },
  { id: 's3', nome: 'Retorno', preco: 0, duracaoMinutos: 30, ativo: true },
  { id: 's4', nome: 'Consulta especializada', preco: 250, duracaoMinutos: 60, ativo: true },
]

let configuracao: Configuracao = {
  nomeClinica: 'Clínica Veterinária VetCare',
  telefone: '(71) 3333-0000',
  horarioAbertura: '08:00:00',
  horarioFechamento: '18:00:00',
  diasAntecedenciaLembreteVacina: 7,
  emailEnvio: 'nao-responda@vetcare.local',
}

const tutores: Tutor[] = [
  { id: 't1', nome: 'Maria Oliveira', cpf: '52998224725', telefone: '(71) 99999-0001', email: 'maria.tutor@vetcare.local', endereco: 'Rua da Clínica, 100 - Salvador/BA', aceitaEmails: true, usuarioId: ids.tutorMaria, quantidadeAnimais: 2 },
  { id: 't2', nome: 'Luana Ribeiro', cpf: '11144477735', telefone: '(71) 99301-5520', email: 'luana.r@email.com', endereco: null, aceitaEmails: true, usuarioId: null, quantidadeAnimais: 1 },
]

const animais: Animal[] = [
  { id: 'a1', nome: 'Thor', especie: 'Cachorro', raca: 'Labrador', sexo: 'Macho', dataNascimento: '2021-05-10', peso: 28.5, observacoes: null, tutorId: 't1', tutorNome: 'Maria Oliveira' },
  { id: 'a2', nome: 'Mia', especie: 'Gato', raca: 'SRD', sexo: 'Femea', dataNascimento: '2023-02-01', peso: 4.2, observacoes: null, tutorId: 't1', tutorNome: 'Maria Oliveira' },
  { id: 'a3', nome: 'Pipoca', especie: 'Cachorro', raca: 'Poodle', sexo: 'Femea', dataNascimento: '2020-08-20', peso: 6.1, observacoes: 'Alergia a dipirona', tutorId: 't2', tutorNome: 'Luana Ribeiro' },
]

const consultas: Consulta[] = []
const atendimentos: Atendimento[] = []
const vacinas: Vacina[] = []
const pagamentos: Pagamento[] = []
const despesas: Despesa[] = []

function pagina<T>(itens: T[], url: URL) {
  const p = Number(url.searchParams.get('pagina') ?? 1)
  const tamanho = Number(url.searchParams.get('tamanhoPagina') ?? 20)
  return {
    itens: itens.slice((p - 1) * tamanho, p * tamanho),
    pagina: p,
    tamanhoPagina: tamanho,
    total: itens.length,
    totalPaginas: Math.ceil(itens.length / tamanho),
  }
}

function problema(status: number, title: string, detail: string) {
  return HttpResponse.json({ status, title, detail }, { status })
}

function naoEncontrado(recurso: string) {
  return problema(404, 'Não encontrado', `${recurso} não encontrado(a).`)
}

function comContagem(tutor: Tutor): Tutor {
  return { ...tutor, quantidadeAnimais: animais.filter((a) => a.tutorId === tutor.id).length }
}

function usuarioDoToken(request: Request): Usuario | null {
  const id = request.headers.get('Authorization')?.replace('Bearer mock.', '')
  return usuariosMock.find((u) => u.id === id) ?? null
}

function negarSeNaoAdmin(request: Request) {
  return usuarioDoToken(request)?.perfil === 'Admin'
    ? null
    : problema(403, 'Acesso negado', 'Você não tem permissão para fazer isso.')
}

/** Dado clínico: Recepcionista não acessa; Tutor só os próprios animais (mesma regra do backend). */
function negarAcessoClinico(request: Request, animalId: string) {
  const usuario = usuarioDoToken(request)
  if (!usuario || usuario.perfil === 'Recepcionista') {
    return problema(403, 'Acesso negado', 'Você não tem permissão para fazer isso.')
  }
  if (usuario.perfil === 'Tutor') {
    const tutor = tutores.find((t) => t.usuarioId === usuario.id)
    if (animais.find((a) => a.id === animalId)?.tutorId !== tutor?.id) {
      return problema(403, 'Acesso negado', 'Você só pode ver os dados dos seus próprios animais.')
    }
  }
  return null
}

interface PeriodoMock {
  de: string
  ate: string
}

/** Mesmas regras do servidor: de ≤ ate, no máximo 366 dias; padrão = mês atual (ou 6 meses no dashboard). */
function periodoDoMock(url: URL, seisMeses: boolean): PeriodoMock | string {
  const hoje = new Date().toISOString().slice(0, 10)
  const ate = url.searchParams.get('ate') || hoje
  const primeiro = `${ate.slice(0, 7)}-01`
  let de = url.searchParams.get('de') || primeiro
  if (!url.searchParams.get('de') && seisMeses) {
    const d = new Date(`${primeiro}T00:00:00Z`)
    d.setUTCMonth(d.getUTCMonth() - 5)
    de = d.toISOString().slice(0, 10)
  }
  if (de > ate) return 'A data inicial não pode ser depois da data final.'
  if ((Date.parse(ate) - Date.parse(de)) / 86_400_000 + 1 > 366) return 'O período pode ter no máximo 366 dias.'
  return { de, ate }
}

const no = (dataIso: string, p: PeriodoMock) => dataIso.slice(0, 10) >= p.de && dataIso.slice(0, 10) <= p.ate

function meses(p: PeriodoMock): string[] {
  const lista: string[] = []
  const fim = p.ate.slice(0, 7)
  const d = new Date(`${p.de.slice(0, 7)}-01T00:00:00Z`)
  while (d.toISOString().slice(0, 7) <= fim) {
    lista.push(d.toISOString().slice(0, 7))
    d.setUTCMonth(d.getUTCMonth() + 1)
  }
  return lista
}

function csvMock(nome: string, conteudo: string) {
  return new HttpResponse(`\uFEFF${conteudo}`, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${nome}"` },
  })
}

function veterinarioDoToken(request: Request) {
  const usuario = usuarioDoToken(request)
  return usuario?.perfil === 'Veterinario' ? veterinarios.find((v) => v.usuarioId === usuario.id) : undefined
}

function situacaoVacina(v: Vacina): Vacina['situacao'] {
  if (!v.proximaDose) return 'SemProximaDose'
  const substituida = vacinas.some((o) => o.id !== v.id && o.animalId === v.animalId && o.tipo === v.tipo && o.dataAplicacao > v.dataAplicacao)
  if (substituida) return 'EmDia'
  return v.proximaDose < new Date().toISOString().slice(0, 10) ? 'Atrasada' : 'EmDia'
}

function nomeServicoEmUso(nome: string, ignorarId?: string) {
  return servicos.some((s) => s.nome.toLowerCase() === nome.trim().toLowerCase() && s.id !== ignorarId)
}

export const handlers = [
  http.post('*/api/auth/login', async ({ request }) => {
    const { email, senha } = (await request.json()) as { email: string; senha: string }
    const usuario = usuariosMock.find((u) => u.email === email.trim().toLowerCase())
    if (!usuario || senha !== SENHA_MOCK) return problema(401, 'Não autorizado', 'E-mail ou senha inválidos.')
    if (!usuario.ativo) return problema(401, 'Não autorizado', 'Usuário inativo. Procure o administrador.')
    return HttpResponse.json({
      token: `mock.${usuario.id}`,
      expiraEm: new Date(Date.now() + 8 * 3600_000).toISOString(),
      usuario,
    })
  }),

  http.get('*/api/auth/me', ({ request }) => {
    const usuario = usuarioDoToken(request)
    return usuario ? HttpResponse.json(usuario) : problema(401, 'Não autorizado', 'Sessão inválida.')
  }),

  http.post('*/api/auth/recuperar-senha', () =>
    HttpResponse.json({
      mensagem: 'Se o e-mail estiver cadastrado, você vai receber as instruções para criar uma nova senha.',
    }),
  ),

  http.post('*/api/auth/redefinir-senha', async ({ request }) => {
    const dto = (await request.json()) as { email: string; token: string; novaSenha: string }
    if (dto.token !== TOKEN_REDEFINICAO_MOCK || !usuariosMock.some((u) => u.email === dto.email)) {
      return problema(400, 'Regra de negócio violada', 'Link de redefinição inválido ou expirado. Solicite um novo.')
    }
    return new HttpResponse(null, { status: 204 })
  }),

  http.get('*/api/usuarios', ({ request }) => {
    if (usuarioDoToken(request)?.perfil !== 'Admin') return problema(403, 'Acesso negado', 'Você não tem permissão.')
    return HttpResponse.json(pagina(usuariosMock, new URL(request.url)))
  }),

  http.post('*/api/usuarios', async ({ request }) => {
    const dto = (await request.json()) as { nome: string; email: string; perfil: Usuario['perfil'] }
    if (dto.perfil === 'Veterinario') {
      return problema(400, 'Regra de negócio violada', 'Para cadastrar um veterinário use o cadastro de veterinários, que exige o CRMV.')
    }
    if (usuariosMock.some((u) => u.email === dto.email.toLowerCase())) {
      return problema(409, 'Conflito', `Já existe um usuário com o e-mail '${dto.email}'.`)
    }
    const novo: Usuario = { id: crypto.randomUUID(), nome: dto.nome, email: dto.email.toLowerCase(), perfil: dto.perfil, ativo: true }
    usuariosMock.push(novo)
    return HttpResponse.json(novo, { status: 201 })
  }),

  http.put('*/api/usuarios/:id', async ({ params, request }) => {
    const usuario = usuariosMock.find((u) => u.id === params.id)
    if (!usuario) return naoEncontrado('Usuário')
    const dto = (await request.json()) as { nome: string; email: string; perfil: Usuario['perfil'] }
    if ((usuario.perfil === 'Veterinario') !== (dto.perfil === 'Veterinario')) {
      return problema(400, 'Regra de negócio violada', 'O perfil Veterinário não pode ser trocado por outro, nem o contrário.')
    }
    Object.assign(usuario, { nome: dto.nome, email: dto.email.toLowerCase(), perfil: dto.perfil })
    return HttpResponse.json(usuario)
  }),

  http.patch('*/api/usuarios/:id/ativo', async ({ params, request }) => {
    const usuario = usuariosMock.find((u) => u.id === params.id)
    if (!usuario) return naoEncontrado('Usuário')
    usuario.ativo = ((await request.json()) as { ativo: boolean }).ativo
    return HttpResponse.json(usuario)
  }),

  http.get('*/api/veterinarios', ({ request }) => {
    const somenteAtivos = new URL(request.url).searchParams.get('somenteAtivos') !== 'false'
    const comSituacao = veterinarios.map((v) => ({
      ...v,
      ativo: usuariosMock.find((u) => u.id === v.usuarioId)?.ativo ?? v.ativo,
    }))
    return HttpResponse.json(somenteAtivos ? comSituacao.filter((v) => v.ativo) : comSituacao)
  }),

  http.post('*/api/veterinarios', async ({ request }) => {
    const negado = negarSeNaoAdmin(request)
    if (negado) return negado
    const dto = (await request.json()) as { nome: string; email: string; crmv: string; especialidade?: string | null }
    const crmv = dto.crmv.trim().replace(/\s+/g, ' ').toUpperCase()
    if (veterinarios.some((v) => v.crmv === crmv)) return problema(409, 'Conflito', 'Já existe um veterinário com este CRMV.')
    if (usuariosMock.some((u) => u.email === dto.email.toLowerCase())) {
      return problema(409, 'Conflito', `O e-mail '${dto.email}' já está em uso.`)
    }
    const usuario: Usuario = { id: crypto.randomUUID(), nome: dto.nome, email: dto.email.toLowerCase(), perfil: 'Veterinario', ativo: true }
    usuariosMock.push(usuario)
    const vet: Veterinario = {
      id: crypto.randomUUID(),
      usuarioId: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      crmv,
      especialidade: dto.especialidade ?? null,
      ativo: true,
    }
    veterinarios.push(vet)
    return HttpResponse.json(vet, { status: 201 })
  }),

  http.put('*/api/veterinarios/:id', async ({ params, request }) => {
    const negado = negarSeNaoAdmin(request)
    if (negado) return negado
    const vet = veterinarios.find((v) => v.id === params.id)
    if (!vet) return naoEncontrado('Veterinário')
    const dto = (await request.json()) as { nome: string; email: string; crmv: string; especialidade?: string | null }
    const crmv = dto.crmv.trim().replace(/\s+/g, ' ').toUpperCase()
    if (veterinarios.some((v) => v.crmv === crmv && v.id !== vet.id)) {
      return problema(409, 'Conflito', 'Já existe um veterinário com este CRMV.')
    }
    Object.assign(vet, { nome: dto.nome, email: dto.email.toLowerCase(), crmv, especialidade: dto.especialidade ?? null })
    const usuario = usuariosMock.find((u) => u.id === vet.usuarioId)
    if (usuario) Object.assign(usuario, { nome: vet.nome, email: vet.email })
    return HttpResponse.json(vet)
  }),

  http.get('*/api/servicos', ({ request }) => {
    const somenteAtivos = new URL(request.url).searchParams.get('somenteAtivos') !== 'false'
    return HttpResponse.json(somenteAtivos ? servicos.filter((s) => s.ativo) : servicos)
  }),

  http.post('*/api/servicos', async ({ request }) => {
    const negado = negarSeNaoAdmin(request)
    if (negado) return negado
    const dto = (await request.json()) as SalvarServico
    if (nomeServicoEmUso(dto.nome)) return problema(409, 'Conflito', 'Já existe um serviço com este nome.')
    const novo: Servico = { ...dto, id: crypto.randomUUID(), nome: dto.nome.trim() }
    servicos.push(novo)
    return HttpResponse.json(novo, { status: 201 })
  }),

  http.put('*/api/servicos/:id', async ({ params, request }) => {
    const negado = negarSeNaoAdmin(request)
    if (negado) return negado
    const servico = servicos.find((s) => s.id === params.id)
    if (!servico) return naoEncontrado('Serviço')
    const dto = (await request.json()) as SalvarServico
    if (nomeServicoEmUso(dto.nome, servico.id)) return problema(409, 'Conflito', 'Já existe um serviço com este nome.')
    Object.assign(servico, { ...dto, nome: dto.nome.trim() })
    return HttpResponse.json(servico)
  }),

  http.patch('*/api/servicos/:id/ativo', async ({ params, request }) => {
    const negado = negarSeNaoAdmin(request)
    if (negado) return negado
    const servico = servicos.find((s) => s.id === params.id)
    if (!servico) return naoEncontrado('Serviço')
    servico.ativo = ((await request.json()) as { ativo: boolean }).ativo
    return HttpResponse.json(servico)
  }),

  http.get('*/api/configuracao', () => HttpResponse.json(configuracao)),

  http.put('*/api/configuracao', async ({ request }) => {
    const negado = negarSeNaoAdmin(request)
    if (negado) return negado
    const dto = (await request.json()) as SalvarConfiguracao
    if (dto.horarioFechamento <= dto.horarioAbertura) {
      return problema(400, 'Regra de negócio violada', 'O horário de fechamento precisa ser depois do horário de abertura.')
    }
    configuracao = { ...dto }
    return HttpResponse.json(configuracao)
  }),

  http.get('*/api/tutores', ({ request }) => {
    const url = new URL(request.url)
    const busca = url.searchParams.get('busca')?.toLowerCase()
    const filtrados = busca
      ? tutores.filter((t) => t.nome.toLowerCase().includes(busca) || t.cpf.includes(busca.replace(/\D/g, '') || '§'))
      : tutores
    return HttpResponse.json(pagina(filtrados.map(comContagem), url))
  }),

  http.get('*/api/tutores/:id', ({ params }) => {
    const tutor = tutores.find((t) => t.id === params.id)
    return tutor ? HttpResponse.json(comContagem(tutor)) : naoEncontrado('Tutor')
  }),

  http.get('*/api/tutores/:id/animais', ({ params, request }) =>
    HttpResponse.json(
      pagina(
        animais.filter((a) => a.tutorId === params.id),
        new URL(request.url),
      ),
    ),
  ),

  http.post('*/api/tutores', async ({ request }) => {
    const dto = (await request.json()) as SalvarTutor
    const cpf = dto.cpf.replace(/\D/g, '')
    if (tutores.some((t) => t.cpf === cpf)) return problema(409, 'Conflito', 'Já existe um tutor cadastrado com este CPF.')

    const novo: Tutor = {
      ...dto,
      id: crypto.randomUUID(),
      cpf,
      email: dto.email ?? null,
      endereco: dto.endereco ?? null,
      usuarioId: dto.usuarioId ?? null,
      quantidadeAnimais: 0,
    }
    tutores.push(novo)
    return HttpResponse.json(novo, { status: 201 })
  }),

  http.put('*/api/tutores/:id', async ({ params, request }) => {
    const indice = tutores.findIndex((t) => t.id === params.id)
    if (indice < 0) return naoEncontrado('Tutor')

    const dto = (await request.json()) as SalvarTutor
    const cpf = dto.cpf.replace(/\D/g, '')
    if (tutores.some((t) => t.cpf === cpf && t.id !== params.id)) {
      return problema(409, 'Conflito', 'Já existe um tutor cadastrado com este CPF.')
    }

    tutores[indice] = {
      ...tutores[indice],
      ...dto,
      cpf,
      email: dto.email ?? null,
      endereco: dto.endereco ?? null,
      usuarioId: dto.usuarioId ?? null,
    }
    animais.filter((a) => a.tutorId === params.id).forEach((a) => (a.tutorNome = dto.nome))
    return HttpResponse.json(comContagem(tutores[indice]))
  }),

  http.delete('*/api/tutores/:id', ({ params }) => {
    const indice = tutores.findIndex((t) => t.id === params.id)
    if (indice < 0) return naoEncontrado('Tutor')
    if (animais.some((a) => a.tutorId === params.id)) {
      return problema(409, 'Conflito', 'Não é possível excluir um tutor que possui animais cadastrados.')
    }
    tutores.splice(indice, 1)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get('*/api/animais', ({ request }) => {
    const url = new URL(request.url)
    const busca = url.searchParams.get('busca')?.toLowerCase()
    const tutorId = url.searchParams.get('tutorId')
    const filtrados = animais.filter(
      (a) =>
        (!tutorId || a.tutorId === tutorId) &&
        (!busca || a.nome.toLowerCase().includes(busca) || a.tutorNome.toLowerCase().includes(busca)),
    )
    return HttpResponse.json(pagina(filtrados, url))
  }),

  http.get('*/api/animais/:id', ({ params }) => {
    const animal = animais.find((a) => a.id === params.id)
    return animal ? HttpResponse.json(animal) : naoEncontrado('Animal')
  }),

  http.post('*/api/animais', async ({ request }) => {
    const dto = (await request.json()) as SalvarAnimal
    const tutor = tutores.find((t) => t.id === dto.tutorId)
    if (!tutor) return problema(400, 'Regra de negócio violada', 'Tutor informado não existe.')

    const novo: Animal = {
      ...dto,
      id: crypto.randomUUID(),
      raca: dto.raca ?? null,
      dataNascimento: dto.dataNascimento ?? null,
      peso: dto.peso ?? null,
      observacoes: dto.observacoes ?? null,
      tutorNome: tutor.nome,
    }
    animais.push(novo)
    return HttpResponse.json(novo, { status: 201 })
  }),

  http.put('*/api/animais/:id', async ({ params, request }) => {
    const indice = animais.findIndex((a) => a.id === params.id)
    if (indice < 0) return naoEncontrado('Animal')

    const dto = (await request.json()) as SalvarAnimal
    animais[indice] = {
      ...animais[indice],
      ...dto,
      raca: dto.raca ?? null,
      dataNascimento: dto.dataNascimento ?? null,
      peso: dto.peso ?? null,
      observacoes: dto.observacoes ?? null,
    }
    return HttpResponse.json(animais[indice])
  }),

  http.delete('*/api/animais/:id', ({ params }) => {
    const indice = animais.findIndex((a) => a.id === params.id)
    if (indice < 0) return naoEncontrado('Animal')
    animais.splice(indice, 1)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get('*/api/me/animais', ({ request }) => {
    const usuario = usuarioDoToken(request)
    const tutor = tutores.find((t) => t.usuarioId === usuario?.id)
    if (!tutor) return problema(404, 'Não encontrado', 'Seu usuário ainda não está vinculado a um cadastro de tutor.')
    return HttpResponse.json(pagina(animais.filter((a) => a.tutorId === tutor.id), new URL(request.url)))
  }),

  // ---------- Prontuário (REQ 10–13) ----------

  http.post('*/api/atendimentos', async ({ request }) => {
    const vet = veterinarioDoToken(request)
    if (!vet) return problema(403, 'Acesso negado', 'Você não tem permissão para fazer isso.')
    const dto = (await request.json()) as RegistrarAtendimento
    const consulta = consultas.find((c) => c.id === dto.consultaId)
    if (!consulta) return naoEncontrado('Consulta')
    if (consulta.veterinarioId !== vet.id) {
      return problema(403, 'Acesso negado', 'Só o veterinário da consulta pode registrar o atendimento.')
    }
    if (consulta.status === 'Cancelada') {
      return problema(400, 'Regra de negócio violada', 'Consulta cancelada não pode ter atendimento registrado.')
    }
    if (atendimentos.some((a) => a.consultaId === consulta.id)) {
      return problema(409, 'Conflito', 'Esta consulta já possui atendimento registrado. Para corrigir, adicione um adendo.')
    }

    const novo: Atendimento = {
      id: crypto.randomUUID(),
      consultaId: consulta.id,
      dataAtendimento: new Date().toISOString().slice(0, 19),
      animalId: consulta.animalId,
      animalNome: consulta.animalNome,
      veterinarioId: vet.id,
      veterinarioNome: vet.nome,
      queixa: dto.queixa,
      diagnostico: dto.diagnostico,
      procedimentos: dto.procedimentos,
      observacoes: dto.observacoes,
      peso: dto.peso,
      temperatura: dto.temperatura,
      prescricoes: dto.prescricoes.map((p) => ({ id: crypto.randomUUID(), ...p })),
      adendos: [],
      anexos: [],
    }
    atendimentos.push(novo)
    consulta.status = 'Realizada'
    return HttpResponse.json(novo, { status: 201 })
  }),

  http.get('*/api/atendimentos/por-consulta/:consultaId', ({ params, request }) => {
    const atendimento = atendimentos.find((a) => a.consultaId === params.consultaId)
    if (!atendimento) return problema(404, 'Não encontrado', 'Esta consulta ainda não possui atendimento registrado.')
    return negarAcessoClinico(request, atendimento.animalId) ?? HttpResponse.json(atendimento)
  }),

  http.get('*/api/atendimentos/:id', ({ params, request }) => {
    const atendimento = atendimentos.find((a) => a.id === params.id)
    if (!atendimento) return naoEncontrado('Atendimento')
    return negarAcessoClinico(request, atendimento.animalId) ?? HttpResponse.json(atendimento)
  }),

  http.post('*/api/atendimentos/:id/adendos', async ({ params, request }) => {
    const vet = veterinarioDoToken(request)
    const atendimento = atendimentos.find((a) => a.id === params.id)
    if (!vet) return problema(403, 'Acesso negado', 'Você não tem permissão para fazer isso.')
    if (!atendimento) return naoEncontrado('Atendimento')
    if (atendimento.veterinarioId !== vet.id) {
      return problema(403, 'Acesso negado', 'Só o veterinário do atendimento pode adicionar adendos.')
    }
    const { texto } = (await request.json()) as { texto: string }
    atendimento.adendos.push({
      id: crypto.randomUUID(),
      texto,
      usuarioId: vet.usuarioId,
      autorNome: vet.nome,
      criadoEm: new Date().toISOString().slice(0, 19),
    })
    return HttpResponse.json(atendimento)
  }),

  http.post('*/api/atendimentos/:id/anexos', async ({ params, request }) => {
    const vet = veterinarioDoToken(request)
    const atendimento = atendimentos.find((a) => a.id === params.id)
    if (!vet) return problema(403, 'Acesso negado', 'Você não tem permissão para fazer isso.')
    if (!atendimento) return naoEncontrado('Atendimento')
    const formulario = await request.formData()
    const arquivo = formulario.get('arquivo')
    if (!(arquivo instanceof File)) return problema(400, 'Regra de negócio violada', "Envie um arquivo no campo 'arquivo'.")
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(arquivo.type)) {
      return problema(400, 'Regra de negócio violada', 'Tipo de arquivo não permitido. Envie PDF, JPEG ou PNG.')
    }
    const anexo: Anexo = {
      id: crypto.randomUUID(),
      atendimentoId: atendimento.id,
      nomeArquivo: arquivo.name,
      tipoConteudo: arquivo.type,
      tamanhoBytes: arquivo.size,
      criadoEm: new Date().toISOString().slice(0, 19),
    }
    atendimento.anexos.push(anexo)
    return HttpResponse.json(anexo, { status: 201 })
  }),

  http.get('*/api/atendimentos/:id/anexos/:anexoId/url', ({ params, request }) => {
    const atendimento = atendimentos.find((a) => a.id === params.id)
    if (!atendimento) return naoEncontrado('Atendimento')
    const negado = negarAcessoClinico(request, atendimento.animalId)
    if (negado) return negado
    return HttpResponse.json({ url: `https://storage.mock/${String(params.anexoId)}?token=mock`, expiraEm: new Date(Date.now() + 300_000).toISOString() })
  }),

  http.get('*/api/animais/:id/prontuario', ({ params, request }) => {
    const negado = negarAcessoClinico(request, String(params.id))
    if (negado) return negado
    const itens = atendimentos
      .filter((a) => a.animalId === params.id)
      .sort((a, b) => b.dataAtendimento.localeCompare(a.dataAtendimento))
      .map((a) => ({
        atendimentoId: a.id,
        consultaId: a.consultaId,
        dataAtendimento: a.dataAtendimento,
        veterinarioNome: a.veterinarioNome,
        queixa: a.queixa,
        diagnostico: a.diagnostico,
        quantidadePrescricoes: a.prescricoes.length,
        quantidadeAdendos: a.adendos.length,
      }))
    return HttpResponse.json(pagina(itens, new URL(request.url)))
  }),

  http.get('*/api/animais/:id/vacinas', ({ params, request }) => {
    const negado = negarAcessoClinico(request, String(params.id))
    if (negado) return negado
    const lista = vacinas
      .filter((v) => v.animalId === params.id)
      .sort((a, b) => b.dataAplicacao.localeCompare(a.dataAplicacao))
      .map((v) => ({ ...v, situacao: situacaoVacina(v) }))
    return HttpResponse.json(lista)
  }),

  http.post('*/api/vacinas', async ({ request }) => {
    const vet = veterinarioDoToken(request)
    if (!vet) return problema(403, 'Acesso negado', 'Você não tem permissão para fazer isso.')
    const dto = (await request.json()) as RegistrarVacina
    const animal = animais.find((a) => a.id === dto.animalId)
    if (!animal) return problema(400, 'Regra de negócio violada', 'Animal informado não existe.')
    if (dto.dataAplicacao > new Date().toISOString().slice(0, 10)) {
      return problema(400, 'Regra de negócio violada', 'A data de aplicação não pode estar no futuro.')
    }
    if (dto.proximaDose && dto.proximaDose <= dto.dataAplicacao) {
      return problema(400, 'Regra de negócio violada', 'A próxima dose deve ser posterior à data de aplicação.')
    }
    const nova: Vacina = {
      id: crypto.randomUUID(),
      animalId: animal.id,
      animalNome: animal.nome,
      veterinarioId: vet.id,
      veterinarioNome: vet.nome,
      tipo: dto.tipo,
      lote: dto.lote,
      dataAplicacao: dto.dataAplicacao,
      proximaDose: dto.proximaDose,
      situacao: 'EmDia',
    }
    vacinas.push(nova)
    return HttpResponse.json({ ...nova, situacao: situacaoVacina(nova) }, { status: 201 })
  }),

  http.get('*/api/consultas/horarios-disponiveis', ({ request }) => {
    const url = new URL(request.url)
    const vet = url.searchParams.get('veterinarioId')
    const data = url.searchParams.get('data')!
    const servico = servicos.find((s) => s.id === url.searchParams.get('servicoId'))
    if (!servico) return naoEncontrado('Serviço')

    const livres = []
    for (let minutos = 8 * 60; minutos + servico.duracaoMinutos <= 18 * 60; minutos += servico.duracaoMinutos) {
      const hh = String(Math.floor(minutos / 60)).padStart(2, '0')
      const mm = String(minutos % 60).padStart(2, '0')
      const inicio = `${data}T${hh}:${mm}:00`
      const ocupado = consultas.some((c) => c.veterinarioId === vet && c.status === 'Agendada' && c.dataHora === inicio)
      if (!ocupado) livres.push({ inicio, fim: inicio })
    }
    return HttpResponse.json(livres)
  }),

  http.get('*/api/me/consultas', ({ request }) => {
    const usuario = usuarioDoToken(request)
    const tutor = tutores.find((t) => t.usuarioId === usuario?.id)
    if (!tutor) return problema(404, 'Não encontrado', 'Seu usuário ainda não está vinculado a um cadastro de tutor.')
    return HttpResponse.json(pagina(consultas.filter((c) => c.tutorId === tutor.id), new URL(request.url)))
  }),

  // ---------- Financeiro (REQ 14) ----------

  http.get('*/api/pagamentos/pendentes', ({ request }) => {
    const usuario = usuarioDoToken(request)
    if (usuario?.perfil !== 'Admin' && usuario?.perfil !== 'Recepcionista') {
      return problema(403, 'Acesso negado', 'Você não tem permissão para fazer isso.')
    }
    const itens = consultas
      .filter((c) => c.status === 'Realizada' && !pagamentos.some((p) => p.consultaId === c.id && p.status === 'Confirmado'))
      .map((c) => ({
        consultaId: c.id,
        dataHora: c.dataHora,
        animalNome: c.animalNome,
        tutorNome: c.tutorNome,
        servicoNome: c.servicoNome,
        valorSugerido: servicos.find((s) => s.id === c.servicoId)?.preco ?? 0,
      }))
    return HttpResponse.json(pagina(itens, new URL(request.url)))
  }),

  http.patch('*/api/pagamentos/:id/estornar', async ({ params, request }) => {
    const negado = negarSeNaoAdmin(request)
    if (negado) return negado
    const pagamento = pagamentos.find((p) => p.id === params.id)
    if (!pagamento) return naoEncontrado('Pagamento')
    if (pagamento.status !== 'Confirmado') return problema(400, 'Regra de negócio violada', 'Este pagamento já foi estornado.')
    pagamento.status = 'Estornado'
    pagamento.motivoEstorno = ((await request.json()) as { motivo: string }).motivo
    return HttpResponse.json(pagamento)
  }),

  http.get('*/api/pagamentos', ({ request }) => {
    const usuario = usuarioDoToken(request)
    if (usuario?.perfil !== 'Admin' && usuario?.perfil !== 'Recepcionista') {
      return problema(403, 'Acesso negado', 'Você não tem permissão para fazer isso.')
    }
    const lista = [...pagamentos].sort((a, b) => b.dataPagamento.localeCompare(a.dataPagamento))
    return HttpResponse.json(pagina(lista, new URL(request.url)))
  }),

  http.post('*/api/pagamentos', async ({ request }) => {
    const usuario = usuarioDoToken(request)
    if (usuario?.perfil !== 'Admin' && usuario?.perfil !== 'Recepcionista') {
      return problema(403, 'Acesso negado', 'Você não tem permissão para fazer isso.')
    }
    const dto = (await request.json()) as RegistrarPagamento
    const consulta = consultas.find((c) => c.id === dto.consultaId)
    if (!consulta) return naoEncontrado('Consulta')
    if (consulta.status === 'Cancelada') {
      return problema(400, 'Regra de negócio violada', 'Consulta cancelada não pode receber pagamento.')
    }
    const valor = dto.valor ?? servicos.find((s) => s.id === consulta.servicoId)?.preco ?? 0
    if (valor <= 0) return problema(400, 'Regra de negócio violada', 'O valor do pagamento deve ser maior que zero.')
    if (pagamentos.some((p) => p.consultaId === consulta.id && p.status === 'Confirmado')) {
      return problema(409, 'Conflito', 'Esta consulta já possui um pagamento confirmado.')
    }
    const novo: Pagamento = {
      id: crypto.randomUUID(),
      consultaId: consulta.id,
      consultaDataHora: consulta.dataHora,
      animalNome: consulta.animalNome,
      tutorNome: consulta.tutorNome,
      servicoNome: consulta.servicoNome,
      valor,
      forma: dto.forma,
      dataPagamento: new Date().toISOString().slice(0, 19),
      status: 'Confirmado',
      motivoEstorno: null,
      registradoPorUsuarioId: usuario.id,
    }
    pagamentos.push(novo)
    return HttpResponse.json(novo, { status: 201 })
  }),

  http.get('*/api/despesas', ({ request }) => {
    const negado = negarSeNaoAdmin(request)
    if (negado) return negado
    const url = new URL(request.url)
    const categoria = url.searchParams.get('categoria')
    const lista = despesas.filter((d) => !categoria || d.categoria === categoria).sort((a, b) => b.data.localeCompare(a.data))
    return HttpResponse.json(pagina(lista, url))
  }),

  http.post('*/api/despesas', async ({ request }) => {
    const negado = negarSeNaoAdmin(request)
    if (negado) return negado
    const dto = (await request.json()) as SalvarDespesa
    const nova: Despesa = { id: crypto.randomUUID(), ...dto, registradoPorUsuarioId: usuarioDoToken(request)!.id }
    despesas.push(nova)
    return HttpResponse.json(nova, { status: 201 })
  }),

  http.put('*/api/despesas/:id', async ({ params, request }) => {
    const negado = negarSeNaoAdmin(request)
    if (negado) return negado
    const despesa = despesas.find((d) => d.id === params.id)
    if (!despesa) return naoEncontrado('Despesa')
    Object.assign(despesa, (await request.json()) as SalvarDespesa)
    return HttpResponse.json(despesa)
  }),

  http.delete('*/api/despesas/:id', ({ params, request }) => {
    const negado = negarSeNaoAdmin(request)
    if (negado) return negado
    const i = despesas.findIndex((d) => d.id === params.id)
    if (i < 0) return naoEncontrado('Despesa')
    despesas.splice(i, 1)
    return new HttpResponse(null, { status: 204 })
  }),

  // ---------- Relatórios (REQ 15 e 17) ----------

  http.get('*/api/relatorios/dashboard', ({ request }) => {
    const negado = negarSeNaoAdmin(request)
    if (negado) return negado
    const url = new URL(request.url)
    const p = periodoDoMock(url, true)
    if (typeof p === 'string') return problema(400, 'Regra de negócio violada', p)

    const confirmados = pagamentos.filter((x) => x.status === 'Confirmado' && no(x.dataPagamento, p))
    const gastos = despesas.filter((d) => no(d.data, p))
    const mensal = meses(p).map((mes) => ({
      mes,
      receita: confirmados.filter((x) => x.dataPagamento.startsWith(mes)).reduce((s, x) => s + x.valor, 0),
      despesa: gastos.filter((d) => d.data.startsWith(mes)).reduce((s, d) => s + d.valor, 0),
    }))
    const receita = mensal.reduce((s, m) => s + m.receita, 0)
    const gasto = mensal.reduce((s, m) => s + m.despesa, 0)
    const realizadas = consultas.filter((c) => c.status === 'Realizada' && no(c.dataHora, p))
    const aReceber = realizadas.filter((c) => !pagamentos.some((x) => x.consultaId === c.id && x.status === 'Confirmado'))
    const agrupar = (itens: { rotulo: string; valor: number }[]) =>
      [...itens.reduce((m, i) => m.set(i.rotulo, (m.get(i.rotulo) ?? 0) + i.valor), new Map<string, number>())]
        .map(([rotulo, valor]) => ({ rotulo, valor }))
        .sort((a, b) => b.valor - a.valor)

    const dto: DashboardFinanceiro = {
      de: p.de,
      ate: p.ate,
      receita,
      despesas: gasto,
      saldo: receita - gasto,
      consultasRealizadas: realizadas.length,
      consultasAReceber: aReceber.length,
      valorAReceber: aReceber.reduce((s, c) => s + (servicos.find((x) => x.id === c.servicoId)?.preco ?? 0), 0),
      mensal,
      receitaPorForma: agrupar(confirmados.map((x) => ({ rotulo: x.forma, valor: x.valor }))),
      despesaPorCategoria: agrupar(gastos.map((d) => ({ rotulo: d.categoria, valor: d.valor }))),
    }
    return HttpResponse.json(dto)
  }),

  http.get('*/api/relatorios/consultas/csv', ({ request }) => {
    const negado = negarSeNaoAdmin(request)
    if (negado) return negado
    return csvMock('consultas.csv', 'Grupo;Item;Quantidade\r\n')
  }),

  http.get('*/api/relatorios/financeiro/csv', ({ request }) => {
    const negado = negarSeNaoAdmin(request)
    if (negado) return negado
    return csvMock('financeiro.csv', 'Data;Tipo;Descrição;Forma/Categoria;Valor\r\n')
  }),

  http.get('*/api/relatorios/consultas', ({ request }) => {
    const negado = negarSeNaoAdmin(request)
    if (negado) return negado
    const p = periodoDoMock(new URL(request.url), false)
    if (typeof p === 'string') return problema(400, 'Regra de negócio violada', p)
    const doPeriodo = consultas.filter((c) => no(c.dataHora, p))
    const contar = (itens: string[]) =>
      [...itens.reduce((m, i) => m.set(i, (m.get(i) ?? 0) + 1), new Map<string, number>())]
        .map(([rotulo, quantidade]) => ({ rotulo, quantidade }))
        .sort((a, b) => b.quantidade - a.quantidade || a.rotulo.localeCompare(b.rotulo))
    const ativas = doPeriodo.filter((c) => c.status !== 'Cancelada')
    const dto: RelatorioConsultas = {
      de: p.de,
      ate: p.ate,
      total: doPeriodo.length,
      porStatus: contar(doPeriodo.map((c) => c.status)).sort((a, b) => a.rotulo.localeCompare(b.rotulo)),
      porVeterinario: contar(ativas.map((c) => c.veterinarioNome)),
      porServico: contar(ativas.map((c) => c.servicoNome)),
    }
    return HttpResponse.json(dto)
  }),

  http.get('*/api/relatorios/financeiro', ({ request }) => {
    const negado = negarSeNaoAdmin(request)
    if (negado) return negado
    const p = periodoDoMock(new URL(request.url), false)
    if (typeof p === 'string') return problema(400, 'Regra de negócio violada', p)
    const entradas = pagamentos
      .filter((x) => x.status === 'Confirmado' && no(x.dataPagamento, p))
      .map((x) => ({ data: x.dataPagamento, tipo: 'Entrada' as const, descricao: `${x.servicoNome} — ${x.animalNome}`, detalhe: x.forma, valor: x.valor }))
    const saidas = despesas
      .filter((d) => no(d.data, p))
      .map((d) => ({ data: `${d.data}T00:00:00`, tipo: 'Saída' as const, descricao: d.descricao, detalhe: d.categoria, valor: d.valor }))
    const totalEntradas = entradas.reduce((s, m) => s + m.valor, 0)
    const totalSaidas = saidas.reduce((s, m) => s + m.valor, 0)
    const dto: RelatorioFinanceiro = {
      de: p.de,
      ate: p.ate,
      totalEntradas,
      totalSaidas,
      saldo: totalEntradas - totalSaidas,
      movimentos: [...entradas, ...saidas].sort((a, b) => a.data.localeCompare(b.data)),
    }
    return HttpResponse.json(dto)
  }),

  http.patch('*/api/consultas/:id/cancelar', async ({ params, request }) => {
    const consulta = consultas.find((c) => c.id === params.id)
    if (!consulta) return naoEncontrado('Consulta')
    if (consulta.status !== 'Agendada') {
      return problema(400, 'Regra de negócio violada', `Só é possível cancelar consultas agendadas (status atual: ${consulta.status}).`)
    }
    consulta.status = 'Cancelada'
    consulta.motivoCancelamento = ((await request.json()) as { motivo: string }).motivo
    return HttpResponse.json(consulta)
  }),

  http.get('*/api/consultas/:id', ({ params }) => {
    const consulta = consultas.find((c) => c.id === params.id)
    return consulta ? HttpResponse.json(consulta) : naoEncontrado('Consulta')
  }),

  http.get('*/api/consultas', ({ request }) => {
    const url = new URL(request.url)
    const data = url.searchParams.get('data')
    const status = url.searchParams.get('status')
    let vet = url.searchParams.get('veterinarioId')
    const usuario = usuarioDoToken(request)
    if (usuario?.perfil === 'Veterinario') vet = veterinarios.find((v) => v.usuarioId === usuario.id)?.id ?? null

    const lista = consultas
      .filter(
        (c) =>
          (!data || c.dataHora.startsWith(data)) &&
          (!vet || c.veterinarioId === vet) &&
          (!status || c.status === status),
      )
      .sort((a, b) => a.dataHora.localeCompare(b.dataHora))
    return HttpResponse.json(pagina(lista, url))
  }),

  http.post('*/api/consultas', async ({ request }) => {
    const dto = (await request.json()) as { animalId: string; veterinarioId: string; servicoId: string; dataHora: string }
    const animal = animais.find((a) => a.id === dto.animalId)
    const vet = veterinarios.find((v) => v.id === dto.veterinarioId)
    const servico = servicos.find((s) => s.id === dto.servicoId)
    if (!animal || !vet || !servico) return problema(400, 'Regra de negócio violada', 'Animal, veterinário ou serviço não existe.')

    const ocupado = consultas.some(
      (c) => c.veterinarioId === vet.id && c.status === 'Agendada' && c.dataHora === dto.dataHora,
    )
    if (ocupado) return problema(409, 'Conflito', 'O veterinário já possui uma consulta nesse horário.')

    const nova: Consulta = {
      id: crypto.randomUUID(),
      dataHora: dto.dataHora,
      dataHoraFim: dto.dataHora,
      status: 'Agendada',
      motivoCancelamento: null,
      animalId: animal.id,
      animalNome: animal.nome,
      tutorId: animal.tutorId,
      tutorNome: animal.tutorNome,
      veterinarioId: vet.id,
      veterinarioNome: vet.nome,
      servicoId: servico.id,
      servicoNome: servico.nome,
    }
    consultas.push(nova)
    return HttpResponse.json(nova, { status: 201 })
  }),
]
