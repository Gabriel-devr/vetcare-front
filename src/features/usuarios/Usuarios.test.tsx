import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { logarComo, renderApp } from '../../test/renderApp'

describe('usuários e serviços (admin)', () => {
  it('lista os usuários com CRMV dos veterinários', async () => {
    logarComo('admin@vetcare.local')
    renderApp('/usuarios')

    expect(await screen.findByText('Dra. Ana Souza')).toBeInTheDocument()
    expect(await screen.findByText('CRMV-BA 12345')).toBeInTheDocument()
    expect(within(screen.getByRole('main')).getByText('Administrador VetCare')).toBeInTheDocument()
  })

  it('exige senha com 8 caracteres e cria o usuário', async () => {
    logarComo('admin@vetcare.local')
    renderApp('/usuarios')
    const usuario = userEvent.setup()
    const form = await screen.findByRole('form', { name: 'Novo usuário' })

    await usuario.type(within(form).getByLabelText('Nome'), 'Bruno Carvalho')
    await usuario.type(within(form).getByLabelText('E-mail'), 'bruno@vetcare.local')
    await usuario.type(within(form).getByLabelText('Senha inicial'), '123')
    await usuario.click(within(form).getByRole('button', { name: 'Salvar usuário' }))
    expect(await within(form).findByText('A senha deve ter no mínimo 8 caracteres.')).toBeInTheDocument()

    await usuario.clear(within(form).getByLabelText('Senha inicial'))
    await usuario.type(within(form).getByLabelText('Senha inicial'), 'Senha1234')
    await usuario.click(within(form).getByRole('button', { name: 'Salvar usuário' }))

    expect(await screen.findByText('Bruno Carvalho')).toBeInTheDocument()
    expect(await within(form).findByRole('status')).toHaveTextContent('Usuário criado.')
  })

  it('desativa um usuário pela edição', async () => {
    logarComo('admin@vetcare.local')
    renderApp('/usuarios')
    const usuario = userEvent.setup()

    const linha = (await screen.findByText('Recepção VetCare')).closest('tr')!
    await usuario.click(within(linha).getByRole('button', { name: 'Editar' }))

    const form = screen.getByRole('form', { name: 'Editar usuário' })
    await usuario.click(within(form).getByLabelText('Ativo'))
    await usuario.click(within(form).getByRole('button', { name: 'Salvar usuário' }))

    await waitFor(() => expect(within(screen.getByText('Recepção VetCare').closest('tr')!).getByText('Inativo')).toBeInTheDocument())
    expect(screen.getByRole('form', { name: 'Novo usuário' })).toBeInTheDocument()
  })

  it('cria veterinário exigindo o CRMV', async () => {
    logarComo('admin@vetcare.local')
    renderApp('/usuarios')
    const usuario = userEvent.setup()
    const form = await screen.findByRole('form', { name: 'Novo usuário' })

    await usuario.type(within(form).getByLabelText('Nome'), 'Dra. Beatriz Melo')
    await usuario.type(within(form).getByLabelText('E-mail'), 'beatriz.vet@vetcare.local')
    await usuario.selectOptions(within(form).getByLabelText('Perfil'), 'Veterinario')
    await usuario.type(within(form).getByLabelText('Senha inicial'), 'Senha1234')
    await usuario.click(within(form).getByRole('button', { name: 'Salvar usuário' }))
    expect(await within(form).findByText('Informe o CRMV (ex.: CRMV-BA 12345).')).toBeInTheDocument()

    await usuario.type(within(form).getByLabelText('CRMV'), 'crmv-ba 55555')
    await usuario.type(within(form).getByLabelText('Especialidade'), 'Cirurgia')
    await usuario.click(within(form).getByRole('button', { name: 'Salvar usuário' }))

    expect(await within(form).findByRole('status')).toHaveTextContent('Usuário criado.')
    expect(await screen.findByText('CRMV-BA 55555')).toBeInTheDocument()
  })

  it('na edição de veterinário o perfil fica fixo e o CRMV pode mudar', async () => {
    logarComo('admin@vetcare.local')
    renderApp('/usuarios')
    const usuario = userEvent.setup()

    const linha = (await screen.findByText('CRMV-BA 67890')).closest('tr')!
    await usuario.click(within(linha).getByRole('button', { name: 'Editar' }))

    const form = screen.getByRole('form', { name: 'Editar usuário' })
    expect(within(form).getByLabelText('Perfil')).toHaveValue('Veterinário')
    await usuario.clear(within(form).getByLabelText('CRMV'))
    await usuario.type(within(form).getByLabelText('CRMV'), 'CRMV-BA 67891')
    await usuario.click(within(form).getByRole('button', { name: 'Salvar usuário' }))

    expect(await screen.findByText('CRMV-BA 67891')).toBeInTheDocument()
  })
})

describe('serviços e configurações (REQ 06)', () => {
  it('lista serviços (inclusive inativos) e carrega a configuração no formulário', async () => {
    logarComo('admin@vetcare.local')
    renderApp('/servicos')

    expect(await screen.findByRole('cell', { name: 'Vacinação' })).toBeInTheDocument()
    expect(await screen.findByDisplayValue('Clínica Veterinária VetCare')).toBeInTheDocument()
    expect(screen.getByLabelText('Abre às')).toHaveValue('08:00')
  })

  it('cria serviço, recusa nome repetido e desativa', async () => {
    logarComo('admin@vetcare.local')
    renderApp('/servicos')
    const usuario = userEvent.setup()
    const form = await screen.findByRole('form', { name: 'Novo serviço' })

    await usuario.type(within(form).getByLabelText('Nome'), 'Banho terapêutico')
    await usuario.type(within(form).getByLabelText('Preço (R$)'), '80,50')
    await usuario.clear(within(form).getByLabelText('Duração (minutos)'))
    await usuario.type(within(form).getByLabelText('Duração (minutos)'), '45')
    await usuario.click(within(form).getByRole('button', { name: 'Salvar serviço' }))

    expect(await within(form).findByRole('status')).toHaveTextContent('Serviço criado.')
    const linha = (await screen.findByRole('cell', { name: 'Banho terapêutico' })).closest('tr')!
    expect(within(linha).getByText('R$ 80,50')).toBeInTheDocument()

    await usuario.type(within(form).getByLabelText('Nome'), 'banho terapêutico')
    await usuario.type(within(form).getByLabelText('Preço (R$)'), '10')
    await usuario.click(within(form).getByRole('button', { name: 'Salvar serviço' }))
    expect(await within(form).findByRole('alert')).toHaveTextContent('Já existe um serviço com este nome.')

    await usuario.click(within(linha).getByRole('button', { name: 'Desativar' }))
    await waitFor(() => expect(within(linha).getByText('Inativo')).toBeInTheDocument())
  })

  it('valida duração e horário de funcionamento', async () => {
    logarComo('admin@vetcare.local')
    renderApp('/servicos')
    const usuario = userEvent.setup()

    const form = await screen.findByRole('form', { name: 'Novo serviço' })
    await usuario.type(within(form).getByLabelText('Nome'), 'Relâmpago')
    await usuario.type(within(form).getByLabelText('Preço (R$)'), '10')
    await usuario.clear(within(form).getByLabelText('Duração (minutos)'))
    await usuario.type(within(form).getByLabelText('Duração (minutos)'), '2')
    await usuario.click(within(form).getByRole('button', { name: 'Salvar serviço' }))
    expect(await within(form).findByText('A duração deve ficar entre 5 e 480 minutos.')).toBeInTheDocument()

    const config = await screen.findByRole('form', { name: 'Configurações da clínica' })
    await usuario.clear(within(config).getByLabelText('Fecha às'))
    await usuario.type(within(config).getByLabelText('Fecha às'), '07:00')
    await usuario.click(within(config).getByRole('button', { name: 'Salvar configurações' }))
    expect(await within(config).findByText('O fechamento precisa ser depois da abertura.')).toBeInTheDocument()
  })

  it('salva a configuração da clínica', async () => {
    logarComo('admin@vetcare.local')
    renderApp('/servicos')
    const usuario = userEvent.setup()

    const config = await screen.findByRole('form', { name: 'Configurações da clínica' })
    const nome = await within(config).findByLabelText('Nome da clínica')
    await usuario.clear(nome)
    await usuario.type(nome, 'VetCare Centro')
    await usuario.click(within(config).getByRole('button', { name: 'Salvar configurações' }))

    expect(await within(config).findByRole('status')).toHaveTextContent('Configurações salvas.')
  })
})
