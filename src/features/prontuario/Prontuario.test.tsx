import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { consultas, prontuario } from '../../api/endpoints'
import { hojeISO } from '../../lib/datas'
import { logarComo, renderApp } from '../../test/renderApp'

describe('prontuário e carteira de vacinação', () => {
  it('veterinário registra o atendimento com prescrição, a consulta fica realizada e a correção vira adendo', async () => {
    logarComo('recepcao@vetcare.local')
    const consulta = await consultas.agendar({ animalId: 'a1', veterinarioId: 'v1', servicoId: 's1', dataHora: `${hojeISO()}T11:00:00` })

    logarComo('ana.vet@vetcare.local')
    renderApp(`/consultas/${consulta.id}/atendimento`)
    const usuario = userEvent.setup()
    const form = await screen.findByRole('form', { name: 'Registro de atendimento' })

    // Campos obrigatórios
    await usuario.click(within(form).getByRole('button', { name: 'Registrar atendimento' }))
    expect(await within(form).findByText(/Informe a queixa/)).toBeInTheDocument()

    await usuario.type(within(form).getByLabelText('Queixa'), 'Coceira intensa')
    await usuario.type(within(form).getByLabelText('Diagnóstico'), 'Dermatite alérgica')
    await usuario.type(within(form).getByLabelText('Temperatura (°C)'), '50')
    await usuario.click(within(form).getByRole('button', { name: 'Registrar atendimento' }))
    expect(await within(form).findByText(/entre 30 e 45/)).toBeInTheDocument()

    await usuario.clear(within(form).getByLabelText('Temperatura (°C)'))
    await usuario.type(within(form).getByLabelText('Temperatura (°C)'), '38,5')
    await usuario.click(within(form).getByRole('button', { name: 'Adicionar medicamento' }))
    const prescricao = within(form).getByRole('group', { name: 'Prescrição 1' })
    await usuario.type(within(prescricao).getByLabelText('Medicamento'), 'Prednisolona')
    await usuario.type(within(prescricao).getByLabelText('Dose'), '10 mg')
    await usuario.type(within(prescricao).getByLabelText('Frequência'), '12/12 h')
    await usuario.type(within(prescricao).getByLabelText('Duração'), '7 dias')
    await usuario.click(within(form).getByRole('button', { name: 'Registrar atendimento' }))

    // Vai para o detalhe, sem botão de edição
    const registro = await screen.findByRole('region', { name: 'Registro clínico' }, { timeout: 4000 })
    expect(within(registro).getByText('Dermatite alérgica')).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'Prednisolona' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /editar/i })).not.toBeInTheDocument()
    expect((await consultas.obter(consulta.id)).status).toBe('Realizada')

    // Correção por adendo
    const adendo = screen.getByRole('form', { name: 'Novo adendo' })
    await usuario.type(within(adendo).getByLabelText('Novo adendo'), 'Peso correto: 29,1 kg.')
    await usuario.click(within(adendo).getByRole('button', { name: 'Adicionar adendo' }))
    expect(await screen.findByText('Peso correto: 29,1 kg.')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Registro clínico' })).getByText('Dermatite alérgica')).toBeInTheDocument() // o original continua igual
  })

  it('registra vacina na carteira e o tutor consulta a do próprio animal, sem formulário', async () => {
    logarComo('ana.vet@vetcare.local')
    const vet = renderApp('/vacinacao/a2')
    const usuario = userEvent.setup()
    const form = await screen.findByRole('form', { name: 'Registrar vacina' })

    await usuario.type(within(form).getByLabelText('Vacina'), 'Tríplice felina')
    await usuario.type(within(form).getByLabelText('Lote'), 'TF-77')
    await usuario.click(within(form).getByRole('button', { name: 'Registrar vacina' }))

    expect(await within(form).findByRole('status')).toHaveTextContent('Vacina registrada.')
    expect(await screen.findByRole('cell', { name: 'Tríplice felina' })).toBeInTheDocument()

    vet.unmount()
    logarComo('maria.tutor@vetcare.local')
    renderApp('/meus-animais/a2/vacinas')
    expect(await screen.findAllByRole('cell', { name: 'Tríplice felina' })).not.toHaveLength(0)
    expect(screen.queryByRole('form', { name: 'Registrar vacina' })).not.toBeInTheDocument()
  })

  it('marca a dose como atrasada quando a próxima dose já passou', async () => {
    logarComo('ana.vet@vetcare.local')
    await prontuario.registrarVacina({ animalId: 'a1', tipo: 'Antirrábica', lote: null, dataAplicacao: '2020-01-10', proximaDose: '2021-01-10' })
    renderApp('/vacinacao/a1')

    const linha = (await screen.findByRole('cell', { name: 'Antirrábica' })).closest('tr')!
    expect(within(linha).getByText('Atrasada')).toBeInTheDocument()
  })

  it('tutor não vê o prontuário de animal de outro tutor', async () => {
    logarComo('maria.tutor@vetcare.local')
    renderApp('/meus-animais/a3/prontuario')

    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
    expect(screen.queryByText('Pipoca')).not.toBeInTheDocument()
  })

  it('recepcionista não tem prontuário nem carteira no menu e é redirecionada', async () => {
    logarComo('recepcao@vetcare.local')
    renderApp('/prontuario')

    expect(await screen.findByRole('heading', { name: 'Consultas de hoje' })).toBeInTheDocument()
    const menu = screen.getByRole('navigation', { name: 'Principal' })
    expect(within(menu).queryByText('Prontuário')).not.toBeInTheDocument()
    expect(within(menu).queryByText('Carteira de vacinação')).not.toBeInTheDocument()
  })

  it('veterinário busca o animal e abre o histórico', async () => {
    logarComo('ana.vet@vetcare.local')
    renderApp('/prontuario')
    const usuario = userEvent.setup()

    await usuario.type(await screen.findByLabelText('Buscar animal ou tutor'), 'Mia')
    const linha = (await screen.findByRole('cell', { name: 'Mia' })).closest('tr')!
    await usuario.click(within(linha).getByRole('link', { name: 'Abrir prontuário' }))

    expect(await screen.findByRole('heading', { name: 'Mia' })).toBeInTheDocument()
    expect(await screen.findByText('Nenhum atendimento registrado para este animal.')).toBeInTheDocument()
  })
})
