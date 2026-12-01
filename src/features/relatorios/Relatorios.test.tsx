import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { consultas, financeiro, prontuario } from '../../api/endpoints'
import { hojeISO } from '../../lib/datas'
import { logarComo, renderApp } from '../../test/renderApp'

async function consultaPaga(hora: string) {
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
  logarComo('recepcao@vetcare.local')
  await financeiro.registrarPagamento({ consultaId: consulta.id, valor: 150, forma: 'Pix' })
}

describe('dashboard e relatórios', () => {
  it('admin vê receita, despesas e saldo do período no dashboard', async () => {
    await consultaPaga('17:00')
    logarComo('admin@vetcare.local')
    await financeiro.criarDespesa({ descricao: 'Luvas', categoria: 'Insumos', valor: 40, data: hojeISO() })
    renderApp('/dashboard')

    expect(await screen.findByRole('heading', { name: 'Dashboard financeiro' })).toBeInTheDocument()
    const receita = (await screen.findByText('Receita', { selector: 'span' })).closest('.cartao') as HTMLElement
    expect(within(receita).getByText(/150,00/)).toBeInTheDocument()
    const despesas = screen.getByText('Despesas', { selector: 'span' }).closest('.cartao') as HTMLElement
    expect(within(despesas).getByText(/40,00/)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /receita e despesas por mês/i })).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Receita por forma de pagamento' })).getByText('Pix')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Despesas por categoria' })).getByText('Insumos')).toBeInTheDocument()
  })

  it('relatório financeiro lista entradas e saídas e o período invertido mostra o erro do servidor', async () => {
    await consultaPaga('18:00')
    logarComo('admin@vetcare.local')
    renderApp('/relatorios')
    const usuario = userEvent.setup()

    await usuario.click(await screen.findByRole('tab', { name: 'Financeiro' }))
    const mov = await screen.findByRole('region', { name: 'Movimentação' })
    expect((await within(mov).findAllByText('Entrada')).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Exportar CSV' })).toBeEnabled()

    const periodo = screen.getByRole('group', { name: 'Período' })
    await usuario.type(within(periodo).getByLabelText('De'), '2030-05-10')
    await usuario.type(within(periodo).getByLabelText('Até'), '2030-05-01')
    expect(await screen.findByRole('alert')).toHaveTextContent(/data inicial/i)
  })

  it('relatório de consultas conta por status e a recepção não vê os menus de relatório', async () => {
    logarComo('admin@vetcare.local')
    const { unmount } = renderApp('/relatorios')
    expect(await screen.findByRole('region', { name: 'Por status' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Dashboard financeiro' })).toBeInTheDocument()
    unmount()

    logarComo('recepcao@vetcare.local')
    renderApp('/inicio')
    await screen.findByRole('heading', { name: /consultas de hoje|início/i })
    expect(screen.queryByRole('link', { name: 'Relatórios' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Dashboard financeiro' })).not.toBeInTheDocument()
  })
})
