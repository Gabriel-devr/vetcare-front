import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { ApiError } from '../../api/client'
import { useAuth } from '../../auth/useAuth'
import { paginaInicial } from '../../auth/perfis'
import { LogoVetCare } from './LogoVetCare'

const esquema = z.object({
  email: z.string().min(1, 'Informe o e-mail.').email('Informe um e-mail válido.'),
  senha: z.string().min(1, 'Informe a senha.'),
})

type Dados = z.infer<typeof esquema>

export function LoginPage() {
  const { usuario, entrar } = useAuth()
  const navegar = useNavigate()
  const aviso = (useLocation().state as { aviso?: string } | null)?.aviso
  const [erro, setErro] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(esquema) })

  if (usuario) return <Navigate to={paginaInicial(usuario.perfil)} replace />

  async function enviar(dados: Dados) {
    setErro(null)
    try {
      const logado = await entrar(dados.email, dados.senha)
      navegar(paginaInicial(logado.perfil), { replace: true })
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível entrar. Tente novamente.')
    }
  }

  return (
    <main className="login">
      <form className="login-cartao" onSubmit={handleSubmit(enviar)} noValidate>
        <LogoVetCare />
        <h1>Entrar no VetCare</h1>

        {aviso && !erro && (
          <div className="alerta alerta-sucesso" role="status">
            {aviso}
          </div>
        )}

        <div className="campo">
          <label htmlFor="email">E-mail</label>
          <input id="email" type="email" autoComplete="username" aria-invalid={!!errors.email} {...register('email')} />
          {errors.email && <span className="campo-erro">{errors.email.message}</span>}
        </div>

        <div className="campo">
          <label htmlFor="senha">Senha</label>
          <input
            id="senha"
            type="password"
            autoComplete="current-password"
            aria-invalid={!!errors.senha}
            {...register('senha')}
          />
          {errors.senha && <span className="campo-erro">{errors.senha.message}</span>}
        </div>

        {erro && (
          <div className="alerta alerta-erro" role="alert">
            {erro}
          </div>
        )}

        <button type="submit" className="botao botao-primario botao-bloco" disabled={isSubmitting}>
          {isSubmitting ? 'Entrando…' : 'Entrar'}
        </button>

        <Link className="login-link" to="/recuperar-senha">
          Esqueci minha senha
        </Link>
      </form>
    </main>
  )
}
