import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { TOKEN_REDEFINICAO_MOCK } from '../../mocks/handlers'
import { renderApp } from '../../test/renderApp'

const linkValido = `/redefinir-senha?email=recepcao@vetcare.local&token=${TOKEN_REDEFINICAO_MOCK}`

describe('recuperação de senha (REQ 03)', () => {
  it('do login, pede o link e mostra a mesma mensagem para qualquer e-mail', async () => {
    renderApp('/login')
    const usuario = userEvent.setup()

    await usuario.click(await screen.findByRole('link', { name: 'Esqueci minha senha' }))
    expect(await screen.findByRole('heading', { name: 'Recuperar senha' })).toBeInTheDocument()

    await usuario.type(screen.getByLabelText('E-mail'), 'qualquer@email.com')
    await usuario.click(screen.getByRole('button', { name: 'Enviar link' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Se o e-mail estiver cadastrado')
  })

  it('valida a nova senha com as mesmas regras do backend', async () => {
    renderApp(linkValido)
    const usuario = userEvent.setup()

    await usuario.type(await screen.findByLabelText('Nova senha'), 'semnumero')
    await usuario.type(screen.getByLabelText('Repita a nova senha'), 'outra')
    await usuario.click(screen.getByRole('button', { name: 'Salvar nova senha' }))

    expect(await screen.findByText('A senha deve ter pelo menos uma letra maiúscula.')).toBeInTheDocument()
    expect(screen.getByText('As senhas não conferem.')).toBeInTheDocument()
  })

  it('com link válido troca a senha e volta para o login com aviso', async () => {
    renderApp(linkValido)
    const usuario = userEvent.setup()

    await usuario.type(await screen.findByLabelText('Nova senha'), 'NovaSenha2030')
    await usuario.type(screen.getByLabelText('Repita a nova senha'), 'NovaSenha2030')
    await usuario.click(screen.getByRole('button', { name: 'Salvar nova senha' }))

    expect(await screen.findByRole('heading', { name: 'Entrar no VetCare' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Senha alterada')
  })

  it('link expirado mostra o erro da API', async () => {
    renderApp('/redefinir-senha?email=recepcao@vetcare.local&token=vencido')
    const usuario = userEvent.setup()

    await usuario.type(await screen.findByLabelText('Nova senha'), 'NovaSenha2030')
    await usuario.type(screen.getByLabelText('Repita a nova senha'), 'NovaSenha2030')
    await usuario.click(screen.getByRole('button', { name: 'Salvar nova senha' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('inválido ou expirado')
  })

  it('link sem token avisa e oferece pedir outro', async () => {
    renderApp('/redefinir-senha')
    expect(await screen.findByRole('alert')).toHaveTextContent('Link inválido')
    expect(screen.getByRole('link', { name: 'Pedir um novo link' })).toBeInTheDocument()
  })
})
