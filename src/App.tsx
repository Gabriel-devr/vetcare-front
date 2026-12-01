import { Navigate, Route, Routes } from 'react-router-dom'
import { paginaInicial } from './auth/perfis'
import { RotaProtegida } from './auth/RotaProtegida'
import { useAuth } from './auth/useAuth'
import { AppShell } from './components/layout/AppShell'
import { AgendaPage } from './features/agenda/AgendaPage'
import { DashboardPage } from './features/relatorios/DashboardPage'
import { RelatoriosPage } from './features/relatorios/RelatoriosPage'
import { DespesasPage } from './features/financeiro/DespesasPage'
import { PagamentosPage } from './features/financeiro/PagamentosPage'
import { InicioPage } from './features/agenda/InicioPage'
import { MinhaAgendaPage } from './features/agenda/MinhaAgendaPage'
import { LoginPage } from './features/auth/LoginPage'
import { RecuperarSenhaPage } from './features/auth/RecuperarSenhaPage'
import { RedefinirSenhaPage } from './features/auth/RedefinirSenhaPage'
import { ServicosPage } from './features/catalogo/ServicosPage'
import { AtendimentoPage } from './features/prontuario/AtendimentoPage'
import { BuscaAnimalPage } from './features/prontuario/BuscaAnimalPage'
import { CarteiraVacinacaoPage } from './features/prontuario/CarteiraVacinacaoPage'
import { HistoricoAnimalPage } from './features/prontuario/HistoricoAnimalPage'
import { RegistrarAtendimentoPage } from './features/prontuario/RegistrarAtendimentoPage'
import { MeusAnimaisPage } from './features/tutor/MeusAnimaisPage'
import { MinhasConsultasPage } from './features/tutor/MinhasConsultasPage'
import { AnimalPage } from './features/tutores/AnimalPage'
import { TutorEditarPage } from './features/tutores/TutorEditarPage'
import { TutorNovoPage } from './features/tutores/TutorNovoPage'
import { TutoresPage } from './features/tutores/TutoresPage'
import { UsuariosPage } from './features/usuarios/UsuariosPage'

function Raiz() {
  const { usuario } = useAuth()
  return <Navigate to={usuario ? paginaInicial(usuario.perfil) : '/login'} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Raiz />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/recuperar-senha" element={<RecuperarSenhaPage />} />
      <Route path="/redefinir-senha" element={<RedefinirSenhaPage />} />

      <Route element={<RotaProtegida />}>
        <Route element={<AppShell />}>
          <Route element={<RotaProtegida perfis={['Admin', 'Recepcionista']} />}>
            <Route path="/inicio" element={<InicioPage />} />
            <Route path="/agenda" element={<AgendaPage />} />
            <Route path="/pagamentos" element={<PagamentosPage />} />
            <Route path="/tutores" element={<TutoresPage />} />
            <Route path="/tutores/novo" element={<TutorNovoPage />} />
            <Route path="/tutores/:id" element={<TutorEditarPage />} />
            <Route path="/tutores/:tutorId/animais/novo" element={<AnimalPage />} />
            <Route path="/tutores/:tutorId/animais/:animalId" element={<AnimalPage />} />
          </Route>

          <Route element={<RotaProtegida perfis={['Admin']} />}>
            <Route path="/usuarios" element={<UsuariosPage />} />
            <Route path="/servicos" element={<ServicosPage />} />
            <Route path="/despesas" element={<DespesasPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/relatorios" element={<RelatoriosPage />} />
          </Route>

          <Route element={<RotaProtegida perfis={['Veterinario']} />}>
            <Route path="/minha-agenda" element={<MinhaAgendaPage />} />
            <Route path="/consultas/:consultaId/atendimento" element={<RegistrarAtendimentoPage />} />
          </Route>

          {/* Dados clínicos: a Recepcionista não acessa. O Tutor só vê os próprios animais. */}
          <Route element={<RotaProtegida perfis={['Admin', 'Veterinario']} />}>
            <Route
              path="/prontuario"
              element={
                <BuscaAnimalPage
                  titulo="Prontuário"
                  descricao="Escolha o animal para ver o histórico clínico."
                  base="/prontuario"
                  acao="Abrir prontuário"
                />
              }
            />
            <Route path="/prontuario/:animalId" element={<HistoricoAnimalPage />} />
            <Route
              path="/vacinacao"
              element={
                <BuscaAnimalPage
                  titulo="Carteira de vacinação"
                  descricao="Escolha o animal para consultar ou registrar vacinas."
                  base="/vacinacao"
                  acao="Abrir carteira"
                />
              }
            />
            <Route path="/vacinacao/:animalId" element={<CarteiraVacinacaoPage />} />
          </Route>

          <Route element={<RotaProtegida perfis={['Admin', 'Veterinario', 'Tutor']} />}>
            <Route path="/atendimentos/:id" element={<AtendimentoPage />} />
          </Route>

          <Route element={<RotaProtegida perfis={['Tutor']} />}>
            <Route path="/meus-animais" element={<MeusAnimaisPage />} />
            <Route path="/minhas-consultas" element={<MinhasConsultasPage />} />
            <Route path="/meus-animais/:animalId/prontuario" element={<HistoricoAnimalPage />} />
            <Route path="/meus-animais/:animalId/vacinas" element={<CarteiraVacinacaoPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Raiz />} />
    </Routes>
  )
}
