export type Situacao = "em-andamento" | "vitoria" | "derrota";

export interface EstadoParaFim {
  caixa: number;
  diasComCaixaNegativo: number;
}

export interface CondicaoDeFim {
  readonly nome: string;
  avaliar(estado: EstadoParaFim): Situacao;
}

const META_DE_CAIXA = 600000; // R$6000,00
const DIAS_PARA_FALENCIA = 3;

export class MetaDeLucro implements CondicaoDeFim {
  readonly nome = "Meta de lucro";

  constructor(private readonly meta = META_DE_CAIXA) {
    if (!Number.isInteger(meta) || meta <= 0) {
      throw new Error("A meta deve ser um inteiro positivo (em centavos).");
    }
  }

  avaliar(estado: EstadoParaFim): Situacao {
    return estado.caixa >= this.meta ? "vitoria" : "em-andamento";
  }
}

export class Falencia implements CondicaoDeFim {
  readonly nome = "Falência";

  constructor(private readonly dias = DIAS_PARA_FALENCIA) {
    if (!Number.isInteger(dias) || dias <= 0) {
      throw new Error("Os dias de falência devem ser um inteiro positivo.");
    }
  }

  avaliar(estado: EstadoParaFim): Situacao {
    return estado.diasComCaixaNegativo >= this.dias
      ? "derrota"
      : "em-andamento";
  }
}
