import { useQuery } from '@tanstack/react-query'
import { animais, minhaArea } from '../../api/endpoints'
import type { Animal } from '../../api/types'
import { useAuth } from '../../auth/useAuth'

/** O tutor só enxerga os próprios animais; a equipe consulta qualquer animal. */
export function useAnimal(animalId: string | undefined) {
  const { usuario } = useAuth()
  const ehTutor = usuario?.perfil === 'Tutor'

  return useQuery({
    queryKey: ['animal', ehTutor ? 'meu' : 'qualquer', animalId],
    enabled: !!animalId,
    queryFn: async (): Promise<Animal> => {
      if (!ehTutor) return animais.obter(animalId!)
      const meus = await minhaArea.animais({ tamanhoPagina: 100 })
      const animal = meus.itens.find((a) => a.id === animalId)
      if (!animal) throw new Error('Animal não encontrado.')
      return animal
    },
  })
}
