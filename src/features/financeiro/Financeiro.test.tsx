import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { consultas, prontuario } from '../../api/endpoints'
import { hojeISO } from '../../lib/datas'
import { logarComo, renderApp } from '../../test/renderApp'

async function consultaRealizada(hora: string) {
  logarComo('recepcao@vetcare.local')
  const consulta = await consultas.agendar({ animalId: 'a1', veterinarioId: 'v1', servicoId: 's1', dataHora: `${hojeISO()}T${hora}` })
  logarComo('ana.vet@vetcare.local')
  await prontuario.registrarAtendimento({
    consultaId: consulta.id,
    queixa: 'Revisão',
    diagnostico: 'Saudável',
    procedimentos: null,
    observacoes: null,
    peso: null,
    temperatura: null,
    prescricoes: [],
  })
  return consulta
}

describe('financeiro', () => {
  it('recepção registra o pagamento de consulta realizada e não vê estorno nem despesas', async () => {
    await consultaRealizada('15:00')
    logarComo('recepcao@vetcare.local')
    renderApp('/pagamentos')
    const usuario = userEvent.setup()

    const pendentes = await screen.findByRole('region', { name: 'A receber' })
    await usuario.click(await within(pendentes).findByRole('button', { name: 'Receber' }))

    const form = screen.getByRole('form', { name: 'Registrar pagamento' })
    expect(within(form).getByLabelText('Valor (R$)')).toHaveValue('150,00') // preço do serviço
    await usuario.clear(within(form).getByLabelText('Valor (R$)'))
    await usuario.type(within(form).getByLabelText('Valor (R$)'), '0')
    await usuario.click(within(form).getByRole('button', { name: 'Registrar pagamento' }))
    expect(await within(form).findByText(/maior que zero/)).toBeInTheDocument()

    await usuario.clear(within(form).getByLabelText('Valor (R$)'))
    await usuario.type(within(form).getByLabelText('Valor (R$)'), '150,00')
    await usuario.click(within(form).getByRole('button', { name: 'Registrar pagamento' }))
    expect(await within(form).findByText(/Pagamento de .* registrado/)).toBeInTheDocument()

    const registrados = screen.getByRole('region', { name: 'Pagamentos registrados' })
    expect(await within(registrados).findByText('Confirmado')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Estornar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Despesas' })).not.toBeInTheDocument()
  })

  it('admin estorna um pagamento com motivo', async () => {
    const consulta = await consultaRealizada('16:00')
    logarComo('recepcao@vetcare.local')
    const { financeiro } = await import('../../api/endpoints')
    await financeiro.registrarPagamento({ consultaId: consulta.id, valor: null, forma: 'Pix' })

    logarComo('admin@vetcare.local')
    renderApp('/pagamentos')
    const usuario = userEvent.setup()
    await usuario.click((await screen.findAllByRole('button', { name: 'Estornar' }))[0])
    const modal = await screen.findByRole('dialog')
    await usuario.type(within(modal).getByLabelText('Motivo do estorno'), 'Cobrança em duplicidade')
    await usuario.click(within(modal).getByRole('button', { name: 'Confirmar estorno' }))

    expect((await screen.findAllByText('Estornado')).length).toBeGreaterThan(0)
  })

  it('admin cadastra e exclui despesa; data futura é recusada', async () => {
    logarComo('admin@vetcare.local')
    renderApp('/despesas')
    const usuario = userEvent.setup()
    const form = await screen.findByRole('form', { name: 'Nova despesa' })

    await usuario.clear(within(form).getByLabelText('Data'))
    await usuario.type(within(form).getByLabelText('Data'), '2999-01-01')
    await usuario.type(within(form).getByLabelText('Descrição'), 'Compra de vacinas')
    await usuario.type(within(form).getByLabelText('Valor (R$)'), '320,50')
    await usuario.click(within(form).getByRole('button', { name: /Salvar|Criar|Cadastrar/ }))
    expect(await within(form).findByText(/não pode estar no futuro/)).toBeInTheDocument()

    await usuario.clear(within(form).getByLabelText('Data'))
    await usuario.type(within(form).getByLabelText('Data'), hojeISO())
    await usuario.click(within(form).getByRole('button', { name: /Salvar|Criar|Cadastrar/ }))
    const linha = await screen.findByRole('row', { name: /Compra de vacinas/ })
    expect(within(linha).getByText(/320,50/)).toBeInTheDocument()

    window.confirm = () => true
    await usuario.click(within(linha).getByRole('button', { name: 'Excluir' }))
    await screen.findByText(/Nenhuma despesa|Nenhum/)
  })
})
