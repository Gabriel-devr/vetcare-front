import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { catalogo, usuarios } from '../../api/endpoints'
import type { Perfil, Usuario, Veterinario } from '../../api/types'
import { rotuloPerfil } from '../../auth/perfis'
import { Campo, CampoSelect } from '../../components/Campo'
import { mensagemErro } from '../../lib/erros'

const PERFIS: Perfil[] = ['Admin', 'Recepcionista', 'Veterinario', 'Tutor']

const base = z.object({
  nome: z.string().trim().min(2, 'Informe o nome.'),
  email: z.string().trim().min(1, 'Informe o e-mail.').email('Informe um e-mail válido.'),
  perfil: z.enum(['Admin', 'Recepcionista', 'Veterinario', 'Tutor']),
  senha: z.string(),
  ativo: z.boolean(),
  crmv: z.string(),
  especialidade: z.string(),
})

type Dados = z.infer<typeof base>

const vazio: Dados = {
  nome: '',
  email: '',
  perfil: 'Recepcionista',
  senha: '',
  ativo: true,
  crmv: '',
  especialidade: '',
}

interface Props {
  usuario: Usuario | null
  /** Cadastro de veterinário do usuário em edição (quando o perfil é Veterinário). */
  veterinario: Veterinario | null
  aoConcluir: () => void
}

export function UsuarioForm({ usuario, veterinario, aoConcluir }: Props) {
  const queryClient = useQueryClient()
  const criando = usuario === null
  const editandoVeterinario = usuario?.perfil === 'Veterinario'
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  const esquema = useMemo(
    () =>
      (criando ? base.extend({ senha: z.string().min(8, 'A senha deve ter no mínimo 8 caracteres.') }) : base).refine(
        (d) => d.perfil !== 'Veterinario' || d.crmv.trim().length >= 4,
        { path: ['crmv'], message: 'Informe o CRMV (ex.: CRMV-BA 12345).' },
      ),
    [criando],
  )

  const form = useForm<Dados>({
    resolver: zodResolver(esquema),
    defaultValues: usuario
      ? {
          ...vazio,
          nome: usuario.nome,
          email: usuario.email,
          perfil: usuario.perfil,
          ativo: usuario.ativo,
          crmv: veterinario?.crmv ?? '',
          especialidade: veterinario?.especialidade ?? '',
        }
      : vazio,
  })
  const {
    register,
    formState: { errors, isSubmitting },
  } = form
  const ehVeterinario = useWatch({ control: form.control, name: 'perfil' }) === 'Veterinario'

  // O perfil Veterinário não pode ser trocado (nem o contrário): o backend recusa.
  const perfisPermitidos = criando ? PERFIS : PERFIS.filter((p) => p !== 'Veterinario')

  const salvar = form.handleSubmit(async (dados) => {
    setErro(null)
    setAviso(null)
    const dadosVet = { crmv: dados.crmv.trim(), especialidade: dados.especialidade.trim() || null }
    try {
      if (usuario) {
        if (editandoVeterinario) {
          if (!veterinario) throw new Error('Cadastro de veterinário não encontrado.')
          await catalogo.atualizarVeterinario(veterinario.id, { nome: dados.nome, email: dados.email, ...dadosVet })
        } else {
          await usuarios.atualizar(usuario.id, { nome: dados.nome, email: dados.email, perfil: dados.perfil })
        }
        if (dados.ativo !== usuario.ativo) await usuarios.definirAtivo(usuario.id, dados.ativo)
      } else {
        const idUsuario =
          dados.perfil === 'Veterinario'
            ? (await catalogo.criarVeterinario({ nome: dados.nome, email: dados.email, senha: dados.senha, ...dadosVet }))
                .usuarioId
            : (await usuarios.criar({ nome: dados.nome, email: dados.email, senha: dados.senha, perfil: dados.perfil }))
                .id
        if (!dados.ativo) await usuarios.definirAtivo(idUsuario, false)
      }
      await queryClient.invalidateQueries()
      if (usuario) {
        aoConcluir()
      } else {
        form.reset(vazio)
        setAviso('Usuário criado.')
      }
    } catch (e) {
      setErro(e instanceof Error && !('status' in e) ? e.message : mensagemErro(e))
    }
  })

  return (
    <form className="cartao" aria-label={criando ? 'Novo usuário' : 'Editar usuário'} onSubmit={salvar} noValidate>
      <h2>{criando ? 'Novo usuário' : 'Editar usuário'}</h2>

      <div className="campos-pilha">
        <Campo rotulo="Nome" erro={errors.nome?.message} {...register('nome')} />
        <Campo rotulo="E-mail" type="email" erro={errors.email?.message} {...register('email')} />
        {editandoVeterinario ? (
          <Campo rotulo="Perfil" value={rotuloPerfil('Veterinario')} readOnly />
        ) : (
          <CampoSelect rotulo="Perfil" erro={errors.perfil?.message} {...register('perfil')}>
            {perfisPermitidos.map((p) => (
              <option key={p} value={p}>
                {rotuloPerfil(p)}
              </option>
            ))}
          </CampoSelect>
        )}
        {ehVeterinario && (
          <>
            <Campo rotulo="CRMV" placeholder="CRMV-BA 12345" erro={errors.crmv?.message} {...register('crmv')} />
            <Campo rotulo="Especialidade" erro={errors.especialidade?.message} {...register('especialidade')} />
          </>
        )}
        {criando && (
          <Campo
            rotulo="Senha inicial"
            type="password"
            autoComplete="new-password"
            erro={errors.senha?.message}
            {...register('senha')}
          />
        )}
        <label className="check">
          <input type="checkbox" {...register('ativo')} />
          Ativo
        </label>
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

      <button type="submit" className="botao botao-primario botao-bloco" disabled={isSubmitting}>
        Salvar usuário
      </button>
      {!criando && (
        <button type="button" className="botao botao-secundario botao-bloco" onClick={aoConcluir}>
          Cancelar edição
        </button>
      )}
    </form>
  )
}
