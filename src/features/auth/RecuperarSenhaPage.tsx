import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { auth } from '../../api/endpoints'
import { mensagemErro } from '../../lib/erros'
import { LogoVetCare } from './LogoVetCare'

const esquema = z.object({
  email: z.string().trim().min(1, 'Informe o e-mail.').email('Informe um e-mail válido.'),
})

type Dados = z.infer<typeof esquema>

/** REQ 03 — pede o link de redefinição de senha por e-mail. */
export function RecuperarSenhaPage() {
  const [enviado, setEnviado] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(esquema) })

  const enviar = handleSubmit(async ({ email }) => {
    setErro(null)
    try {
      const resposta = await auth.recuperarSenha(email.trim())
      setEnviado(resposta.mensagem)
    } catch (e) {
      setErro(mensagemErro(e))
    }
  })

  return (
    <main className="login">
      <form className="login-cartao" aria-label="Recuperar senha" onSubmit={enviar} noValidate>
        <LogoVetCare />
        <h1>Recuperar senha</h1>

        {enviado ? (
          <div className="alerta alerta-sucesso" role="status">
            {enviado} Confira também a caixa de spam. O link vale por 1 hora.
          </div>
        ) : (
          <>
            <p className="texto-suave">Informe o e-mail da sua conta. Vamos enviar um link para você criar uma nova senha.</p>

            <div className="campo">
              <label htmlFor="email">E-mail</label>
              <input id="email" type="email" autoComplete="username" aria-invalid={!!errors.email} {...register('email')} />
              {errors.email && <span className="campo-erro">{errors.email.message}</span>}
            </div>

            {erro && (
              <div className="alerta alerta-erro" role="alert">
                {erro}
              </div>
            )}

            <button type="submit" className="botao botao-primario botao-bloco" disabled={isSubmitting}>
              {isSubmitting ? 'Enviando…' : 'Enviar link'}
            </button>
          </>
        )}

        <Link className="login-link" to="/login">
          Voltar para o login
        </Link>
      </form>
    </main>
  )
}
