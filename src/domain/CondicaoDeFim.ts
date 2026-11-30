export type Situacao = "em-andamento" | "vitoria" | "derrota";

export interface EstadoParaFim {
  caixa: number;
  diasComCaixaNegativo: number;
}

export interface CondicaoDeFim {
  readonly nome: string;
  avaliar(estado: EstadoParaFim): Situacao;
}