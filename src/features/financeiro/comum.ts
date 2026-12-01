import type { CategoriaDespesa, FormaPagamento } from '../../api/types'

export const formasPagamento: { valor: FormaPagamento; rotulo: string }[] = [
  { valor: 'Pix', rotulo: 'Pix' },
  { valor: 'Dinheiro', rotulo: 'Dinheiro' },
  { valor: 'CartaoDebito', rotulo: 'Cartão de débito' },
  { valor: 'CartaoCredito', rotulo: 'Cartão de crédito' },
]

export const categoriasDespesa: { valor: CategoriaDespesa; rotulo: string }[] = [
  { valor: 'Medicamentos', rotulo: 'Medicamentos' },
  { valor: 'Insumos', rotulo: 'Insumos' },
  { valor: 'Equipamentos', rotulo: 'Equipamentos' },
  { valor: 'Salarios', rotulo: 'Salários' },
  { valor: 'Aluguel', rotulo: 'Aluguel' },
  { valor: 'Servicos', rotulo: 'Serviços' },
  { valor: 'Impostos', rotulo: 'Impostos' },
  { valor: 'Outros', rotulo: 'Outros' },
]

export const rotuloForma = (f: FormaPagamento) => formasPagamento.find((x) => x.valor === f)?.rotulo ?? f
export const rotuloCategoria = (c: CategoriaDespesa) => categoriasDespesa.find((x) => x.valor === c)?.rotulo ?? c
