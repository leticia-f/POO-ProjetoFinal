import { RelatorioDoDia, type DadosRelatorioDoDia } from "./RelatorioDoDia.ts";
import { SimuladorDoDia } from "./SimuladorDoDia.ts";
import type { Situacao } from "./CondicaoDeFim.ts";
import type { AtualizavelPorDia } from "./AtualizavelPorDia.ts";
import type { Evento } from "./Evento.ts";
import type { Sorteador } from "./Sorteador.ts";
import type { Estoque } form "./Estoque.ts";
import type { GerenteDeCompras } from "./GerenteDeCompras.ts";
import type { Cardapio } from "./Cardapio.ts";
import type { Equipe } from "./Equipe.ts";
import type { EventoFactory } form "./EventoFactory.ts";
import type { CondicaoDeFim, EstadoParaFim, Situacao } from "./CondicaoDeFim.ts";

export interface DependenciasCafeterio{
    estoque: Estoque;
    gerenteDeCompras: GerenteDeCompras;
    cardapio: Cardapio;
    equipe: Equipe;
    fabricaDeEventos: EventoFactory;
    sorteador: Sorteador;
    condicoesDeFim?: readonly CondicaoDeFim[];
    caixaInicial?: number;
    reputacaoInicial?: number;
    demandaBasa?: number;
}

export interface EstadoSalvoCafeteria{
  dia: number;
  caixa: number;
  reputacao: number;
  situacao: Situacao;
  diasComCaixaNegativo: number;
  demandaBase: number;
  estoque: Estoque;
  gerenteDeCompras: GerenteDeCompras;
  cardapio: Cardapio;
  equipe: Equipe;
  eventos: Eventos[];
  relatorios: DadosRelatorioDoDia[]
}

export class Cafeteria{
    private dia = 1;
    private caixa: number;
    private reputacao: number;
    private diasComCaixaNegativo = 0;
    private situacao: Situacao = "em-andamento";
    private readonly demandaBase: number;
    private readonly relatorios: RelatorioDoDia[] = [];
    private readonly simulador: SimuladorDoDia;
    private readonly condicoesDeFim: readonly CondicoesDeFim[]

    readonly estoque: Estoque;
    readonly gerenteDeCompras: GerenteDeCompras;
    readonly cardapio: Cardapio;
    readonly equipe: Equipe;
    readonly fabricaDeEventos: EventoFactory;
    readonly sorteador: Sorteador;

    constructor(dep: DependenciasDaCafeteria){
        this.estoque = dep.estoque;
        this.gerenteDeCompras = dep.gerenteDeCompras;
        this.cardapio = dep.cardapio;
        this.equipe = dep.equipe;
        this.sorteador = dep.sorteador;

        this.caixa = dep.caixaInicial ?? 300000;
        this.reputacao = dep.reputacaoInicial ?? 50;
        this.demandaBase = dep.demandaBase ?? 50;
        this.condicoesDeFim = dep.condicoesDeFim ?? [];
        this.simulador = new SimuladorDoDia(this.sorteador);
    }

    getDia(): number{
        return this.dia;
    }
    getCaixa(): number{
        return this.caixa;
    }
    getReputacao(): number{
        return this.reputacao;
    }
    getSituacao(): Situacao{
        return this.situacao;
    }
    getEstoque(): Estoque{
        return this.estoque;
    }
    getGerenteDeCompras(): GerenteDeCompras{
        return this.gerenteDeCompras;
    }
    getCardapio(): Cardapio{
        return this.cardapio;
    }
    getEquipe(): Equipe{
        return this.equipe;
    }
    listarEventosAtivos(): reaadonly Evento[]{
        return [...this.eventos];
    }
    listarRelatorios(): readonly RelatorioDoDia[]{
        return [...this.relatorios];
    }
    receber(valor: number): void{
        this.caixa += valor;
    }
    pagar(valor: number): void{
        if  (valor > this.caixa){
            throw new Error("Caixa insuficiente");
        }
        this.caixa -= valor;
    }

    debitarDespesa(valor: number): void {
    this.caixa -= valor;
  }

  multiplicadorDeCusto(): number {
    return this.eventos.reduce(
      (total, evento) => total * evento.multiplicadorDeCusto(),
      1,
    );
  }

  multiplicadorDeDemanda(): number {
    return this.eventos.reduce(
      (total, evento) => total * evento.multiplicadorDeDemanda(),
      1,
    );
  }

  comprar(fornecedor: string, ingrediente: string, quantidade: number): number {
    if (this.situacao !== "em-andamento") {
      throw new Error("O jogo terminou.");
    }
    const custo = this.gerenteDeCompras.orcar(
      fornecedor,
      ingrediente,
      quantidade,
      this.multiplicadorDeCusto(),
    );
    this.pagar(custo);
    this.gerenteDeCompras.comprar(
      fornecedor,
      ingrediente,
      quantidade,
      this.multiplicadorDeCusto(),
    );
    return custo;
  }

  novoDia(): RelatorioDoDia {
    if (this.situacao !== "em-andamento") {
      throw new Error("O jogo terminou.");
    }

    for (const evento of this.eventos) {
      evento.novoDia();
    }
    for (let i = this.eventos.length - 1; i >= 0; i--) {
      if (this.eventos[i].terminou()) {
        this.eventos.splice(i, 1);
      }
    }
    const novoEvento = this.fabricaDeEventos.sortear(
      this.sorteador,
      this.eventos,
    );
    if (novoEvento) {
      this.eventos.push(novoEvento);
    }

    this.gerenteDeCompras.novoDia();

    const resultado = this.simulador.simular({
      cardapio: this.cardapio.listar(),
      reserva: this.estoque,
      capacidade: this.equipe.capacidadeDeAtendimento(),
      demandaBase: this.demandaBase,
      reputacao: this.reputacao,
      multiplicadorDeDemanda: this.multiplicadorDeDemanda(),
    });

    this.receber(resultado.receita);

    const folha = this.equipe.folhaDoDia();
    this.debitarDespesa(folha);

    const equipeComDemissoes = this.equipe as Equipe & {
      novoDia(): void;
      pediramDemissaoNoDia?: () => readonly string[];
    };
    equipeComDemissoes.novoDia();
    const pediramDemissao = equipeComDemissoes.pediramDemissaoNoDia
      ? [...equipeComDemissoes.pediramDemissaoNoDia()]
      : [];

    (this.estoque as AtualizavelPorDia).novoDia();
    const perdas = this.estoque.valorPerdidoNoDia();

    const variacaoReputacao =
      Math.round((resultado.satisfacaoMedia - 50) / 10) -
      Math.floor(resultado.perdidosPorEstoque / 10);
    this.reputacao = Math.max(
      0,
      Math.min(100, this.reputacao + variacaoReputacao),
    );

    const relatorio = new RelatorioDoDia(
      this.dia,
      resultado.clientesAtendidos,
      resultado.perdidosPorPreco,
      resultado.perdidosPorEstoque,
      resultado.perdidosPorAtendimento,
      resultado.receita,
      folha,
      perdas,
      this.caixa,
      this.reputacao,
      this.eventos.map((ev) => ev.nome),
      pediramDemissao,
    );

    this.relatorios.push(relatorio);
    this.dia += 1;

    this.diasComCaixaNegativo = this.caixa < 0
      ? this.diasComCaixaNegativo + 1
      : 0;

    const estadoFim: EstadoParaFim = {
      caixa: this.caixa,
      diasComCaixaNegativo: this.diasComCaixaNegativo,
    };
    for (const condicao of this.condicoesDeFim) {
      const avaliacao = condicao.avaliar(estadoFim);
      if (avaliacao === "vitoria" || avaliacao === "derrota") {
        this.situacao = avaliacao;
        break;
      }
    }

    return relatorio;
  }

  paraJSON(): EstadoSalvoCafeteria & {
  eventosAtivos: string[];
  ultimoRelatorio: DadosRelatorioDoDia | null;
} {
  const ultimoRelatorio = this.relatorios.length > 0
    ? this.relatorios[this.relatorios.length - 1].paraJSON()
    : null;

  const estoqueComJson = this.estoque as unknown as { paraJSON?: () => unknown };
  const comprasComJson = this.gerenteDeCompras as unknown as { paraJSON?: () => unknown };
  const cardapioComJson = this.cardapio as unknown as { paraJSON?: () => unknown };
  const equipeComJson = this.equipe as unknown as { paraJSON?: () => unknown };

  return {
    dia: this.dia,
    caixa: this.caixa,
    reputacao: this.reputacao,
    situacao: this.situacao,
    diasComCaixaNegativo: this.diasComCaixaNegativo,
    demandaBase: this.demandaBase,
    estoque: estoqueComJson.paraJSON ? estoqueComJson.paraJSON() : null,
    gerenteDeCompras: comprasComJson.paraJSON ? comprasComJson.paraJSON() : null,
    cardapio: cardapioComJson.paraJSON ? cardapioComJson.paraJSON() : null,
    equipe: equipeComJson.paraJSON ? equipeComJson.paraJSON() : null,
    eventos: this.eventos.map((ev) => {
      const evJson = ev as unknown as { paraJSON?: () => unknown };
      return evJson.paraJSON ? evJson.paraJSON() : { nome: ev.nome };
    }),
    eventosAtivos: this.eventos.map((ev) => ev.nome),
    ultimoRelatorio,
    relatorios: this.relatorios.map((r) => r.paraJSON()),
  };
}

restaurarEstado(dados: EstadoSalvoCafeteria): void {
  this.dia = dados.dia;
  this.caixa = dados.caixa;
  this.reputacao = dados.reputacao;
  this.situacao = dados.situacao ?? "em-andamento";
  this.diasComCaixaNegativo = dados.diasComCaixaNegativo ?? 0;

  const estoqueRestauravel = this.estoque as unknown as {
    restaurarEstado?: (d: unknown) => void;
  };
  if (estoqueRestauravel.restaurarEstado && dados.estoque !== undefined) {
    estoqueRestauravel.restaurarEstado(dados.estoque);
  }

  const comprasRestauravel = this.gerenteDeCompras as unknown as {
    restaurarEstado?: (d: unknown) => void;
  };
  if (comprasRestauravel.restaurarEstado && dados.gerenteDeCompras !== undefined) {
    comprasRestauravel.restaurarEstado(dados.gerenteDeCompras);
  }

  const cardapioRestauravel = this.cardapio as unknown as {
    restaurarEstado?: (d: unknown) => void;
  };
  if (cardapioRestauravel.restaurarEstado && dados.cardapio !== undefined) {
    cardapioRestauravel.restaurarEstado(dados.cardapio);
  }

  const equipeRestauravel = this.equipe as unknown as {
    restaurarEstado?: (d: unknown) => void;
  };
  if (equipeRestauravel.restaurarEstado && dados.equipe !== undefined) {
    equipeRestauravel.restaurarEstado(dados.equipe);
  }

  this.eventos.length = 0;
  const fabricaComRestauracao = this.fabricaDeEventos as unknown as {
    restaurar?: (d: unknown) => Evento;
  };
  if (Array.isArray(dados.eventos) && fabricaComRestauracao.restaurar) {
    for (const evDados of dados.eventos) {
      this.eventos.push(fabricaComRestauracao.restaurar(evDados));
    }
  }

  this.relatorios.length = 0;
  if (Array.isArray(dados.relatorios)) {
    for (const r of dados.relatorios) {
      this.relatorios.push(
        new RelatorioDoDia(
          r.dia,
          r.clientesAtendidos,
          r.perdidosPorPreco,
          r.perdidosPorEstoque,
          r.perdidosPorAtendimento,
          r.receita,
          r.folha,
          r.perdas,
          r.caixaFinal,
          r.reputacao,
          r.eventosAtivos ?? [],
          r.pediramDemissao ?? [],
        ),
      );
    }
  }  
}