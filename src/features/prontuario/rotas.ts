import type { Perfil } from '../../api/types'

/** Endereços das telas de um animal conforme o perfil (o tutor tem rotas próprias dentro de "Meus animais"). */
export function rotasDoAnimal(perfil: Perfil, animalId: string) {
  return perfil === 'Tutor'
    ? {
        historico: `/meus-animais/${animalId}/prontuario`,
        vacinas: `/meus-animais/${animalId}/vacinas`,
        voltar: '/meus-animais',
      }
    : { historico: `/prontuario/${animalId}`, vacinas: `/vacinacao/${animalId}`, voltar: '/prontuario' }
}

export function tamanhoArquivo(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
}
