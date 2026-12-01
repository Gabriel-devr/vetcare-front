import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { catalogo } from '../../api/endpoints'
import type { Configuracao } from '../../api/types'
import { Campo } from '../../components/Campo'
import { horaCurta } from '../../lib/datas'
import { mensagemErro } from '../../lib/erros'
import { mascararTelefone } from '../../lib/formatar'

const esquema = z
  .object({
    nomeClinica: z.string().trim().min(2, 'Informe o nome da clínica.'),
    telefone: z.string(),
    horarioAbertura: z.string().regex(/^\d{2}:\d{2}$/, 'Informe o horário.'),
    horarioFechamento: z.string().regex(/^\d{2}:\d{2}$/, 'Informe o horário.'),
    diasAntecedenciaLembreteVacina: z
      .string()
      .refine((v) => /^\d+$/.test(v.trim()) && Number(v) >= 1 && Number(v) <= 60, 'Informe de 1 a 60 dias.'),
    emailEnvio: z.string().trim().refine((v) => v === '' || z.email().safeParse(v).success, 'Informe um e-mail válido.'),
  })
  .refine((d) => d.horarioFechamento > d.horarioAbertura, {
    path: ['horarioFechamento'],
    message: 'O fechamento precisa ser depois da abertura.',
  })

type Dados = z.infer<typeof esquema>

function paraForm(c: Configuracao): Dados {
  return {
    nomeClinica: c.nomeClinica,
    telefone: c.telefone ?? '',
    horarioAbertura: horaCurta(c.horarioAbertura),
    horarioFechamento: horaCurta(c.horarioFechamento),
    diasAntecedenciaLembreteVacina: String(c.diasAntecedenciaLembreteVacina),
    emailEnvio: c.emailEnvio ?? '',
  }
}

export function ConfiguracaoForm() {
  const config = useQuery({ queryKey: ['configuracao'], queryFn: () => catalogo.configuracao() })

  return (
    <section className="cartao">
      <h2>Configurações da clínica</h2>
      {config.isPending && <p className="vazio">Carregando…</p>}
      {config.error && (
        <div className="alerta alerta-erro" role="alert">
          {mensagemErro(config.error)}
        </div>
      )}
      {config.data && <Formulario inicial={paraForm(config.data)} />}
    </section>
  )
}

function Formulario({ inicial }: { inicial: Dados }) {
  const queryClient = useQueryClient()
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Dados>({ resolver: zodResolver(esquema), defaultValues: inicial })

  const telefone = register('telefone')

  const salvar = handleSubmit(async (d) => {
    setErro(null)
    setAviso(null)
    try {
      await catalogo.salvarConfiguracao({
        nomeClinica: d.nomeClinica.trim(),
        telefone: d.telefone.trim() || null,
        horarioAbertura: `${d.horarioAbertura}:00`,
        horarioFechamento: `${d.horarioFechamento}:00`,
        diasAntecedenciaLembreteVacina: Number(d.diasAntecedenciaLembreteVacina),
        emailEnvio: d.emailEnvio.trim() || null,
      })
      await queryClient.invalidateQueries({ queryKey: ['configuracao'] })
      setAviso('Configurações salvas. O novo horário vale para os próximos agendamentos.')
    } catch (e) {
      setErro(mensagemErro(e))
    }
  })

  return (
    <form aria-label="Configurações da clínica" onSubmit={salvar} noValidate>
      <div className="grade">
        <Campo rotulo="Nome da clínica" erro={errors.nomeClinica?.message} {...register('nomeClinica')} />
        <Campo
          rotulo="Telefone"
          inputMode="tel"
          erro={errors.telefone?.message}
          {...telefone}
          onChange={(e) => {
            e.target.value = mascararTelefone(e.target.value)
            return telefone.onChange(e)
          }}
        />
        <Campo rotulo="Abre às" type="time" erro={errors.horarioAbertura?.message} {...register('horarioAbertura')} />
        <Campo rotulo="Fecha às" type="time" erro={errors.horarioFechamento?.message} {...register('horarioFechamento')} />
        <Campo
          rotulo="Lembrete de vacina (dias antes)"
          inputMode="numeric"
          erro={errors.diasAntecedenciaLembreteVacina?.message}
          {...register('diasAntecedenciaLembreteVacina')}
        />
        <Campo rotulo="E-mail de envio" type="email" erro={errors.emailEnvio?.message} {...register('emailEnvio')} />
      </div>

      {erro && (
        <div className="alerta alerta-erro" role="alert">
          {erro}
        </div>
      )}
      {aviso && (
        <div className="alerta alerta-sucesso" role="status">
          {aviso}
        </div>
      )}

      <div className="rodape-form">
        <button type="submit" className="botao botao-primario" disabled={isSubmitting}>
          Salvar configurações
        </button>
      </div>
    </form>
  )
}
