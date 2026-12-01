import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { auth } from '../../api/endpoints'
import { mensagemErro } from '../../lib/erros'
import { LogoVetCare } from './LogoVetCare'

/** Mesmas regras de senha do backend (Identity). */
const esquema = z
  .object({
    novaSenha: z
      .string()
      .min(8, 'A senha deve ter pelo menos 8 caracteres.')
      .regex(/[A-Z]/, 'A senha deve ter pelo menos uma letra maiúscula.')
      .regex(/[a-z]/, 'A senha deve ter pelo menos uma letra minúscula.')
      .regex(/\d/, 'A senha deve ter pelo menos um número.'),
    confirmacao: z.string(),
  })
  .refine((d) => d.novaSenha === d.confirmacao, { path: ['confirmacao'], message: 'As senhas não conferem.' })

type Dados = z.infer<typeof esquema>

/** REQ 03 — tela aberta pelo link do e-mail (/redefinir-senha?email=...&token=...). */
export function RedefinirSenhaPage() {
  const [params] = useSearchParams()
  const email = params.get('email') ?? ''
  const token = params.get('token') ?? ''
  const navegar = useNavigate()
  const [erro, setErro] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(esquema), defaultValues: { novaSenha: '', confirmacao: '' } })

  const salvar = handleSubmit(async ({ novaSenha }) => {
    setErro(null)
    try {
      await auth.redefinirSenha({ email, token, novaSenha })
      navegar('/login', { replace: true, state: { aviso: 'Senha alterada. Entre com a nova senha.' } })
    } catch (e) {
      setErro(mensagemErro(e))
    }
  })

  const linkIncompleto = !email || !token

  return (
    <main className="login">
      <form className="login-cartao" aria-label="Criar nova senha" onSubmit={salvar} noValidate>
        <LogoVetCare />
        <h1>Criar nova senha</h1>

        {linkIncompleto ? (
          <div className="alerta alerta-erro" role="alert">
            Link inválido. Abra o link exatamente como chegou no e-mail ou peça um novo.
          </div>
        ) : (
          <>
            <p className="texto-suave">Conta: {email}</p>

            <div className="campo">
              <label htmlFor="novaSenha">Nova senha</label>
              <input
                id="novaSenha"
                type="password"
                autoComplete="new-password"
                aria-invalid={!!errors.novaSenha}
                {...register('novaSenha')}
              />
              {errors.novaSenha ? (
                <span className="campo-erro">{errors.novaSenha.message}</span>
              ) : (
                <small className="texto-suave">Mínimo de 8 caracteres, com maiúscula, minúscula e número.</small>
              )}
            </div>

            <div className="campo">
              <label htmlFor="confirmacao">Repita a nova senha</label>
              <input
                id="confirmacao"
                type="password"
                autoComplete="new-password"
                aria-invalid={!!errors.confirmacao}
                {...register('confirmacao')}
              />
              {errors.confirmacao && <span className="campo-erro">{errors.confirmacao.message}</span>}
            </div>

            {erro && (
              <div className="alerta alerta-erro" role="alert">
                {erro}
              </div>
            )}

            <button type="submit" className="botao botao-primario botao-bloco" disabled={isSubmitting}>
              {isSubmitting ? 'Salvando…' : 'Salvar nova senha'}
            </button>
          </>
        )}

        <Link className="login-link" to="/recuperar-senha">
          Pedir um novo link
        </Link>
      </form>
    </main>
  )
}
