import { type DadosRelatorioDoDia, RelatorioDoDia } from "./RelatorioDoDia.ts";
import { SimuladorDoDia } from "./SimuladorDoDia.ts";
import type { Evento } from "./Eventos.ts";
import type { Sorteador } from "./Sorteador.ts";
import type { Estoque } from "./Estoque.ts";
import type { GerenteDeCompras } from "./GerenteDeCompras.ts";
import type { Cardapio } from "./Cardapio.ts";
import type { Equipe } from "./Equipe.ts";
import { criarFuncionario } from "./criarFuncionario.ts";
import type { GeradorEventos } from "./GeradorEventos.ts";
import type { CondicaoDeFim, EstadoParaFim, Situacao } from "./CondicaoDeFim.ts";

export interface DependenciasDaCafeteria{
    estoque: Estoque;
    gerenteDeCompras: GerenteDeCompras;
    cardapio: Cardapio;
    equipe: Equipe;
    fabricaDeEventos: GeradorEventos;
    sorteador: Sorteador;
    condicoesDeFim?: readonly CondicaoDeFim[];
    caixaInicial?: number;
    reputacaoInicial?: number;
    demandaBase?: number;
}

export interface EstadoSalvoCafeteria {
  dia: number;
  caixa: number;
  reputacao: number;
  situacao: Situacao;
  diasComCaixaNegativo: number;
  continuandoAposVitoria: boolean;
  estoque: ReturnType<Estoque["paraJSON"]>;
  gerenteDeCompras: ReturnType<GerenteDeCompras["paraJSON"]>;
  cardapio: ReturnType<Cardapio["paraJSON"]>;
  equipe: ReturnType<Equipe["paraJSON"]>;
  eventos: { nome: string; diasRestantes: number }[];
  relatorios: DadosRelatorioDoDia[];
}

export class Cafeteria{
    private dia = 1;
    private caixa: number;
    private reputacao: number;
    private diasComCaixaNegativo = 0;
    private situacao: Situacao = "em-andamento";
    private continuandoAposVitoria = false;
    private readonly demandaBase: number;
    private readonly relatorios: RelatorioDoDia[] = [];
    private readonly simulador: SimuladorDoDia;
    private readonly condicoesDeFim: readonly CondicaoDeFim[];
    private readonly eventos: Evento[] = [];

    readonly estoque: Estoque;
    readonly gerenteDeCompras: GerenteDeCompras;
    readonly cardapio: Cardapio;
    readonly equipe: Equipe;
    readonly fabricaDeEventos: GeradorEventos;
    readonly sorteador: Sorteador;

    constructor(dep: DependenciasDaCafeteria){
        this.estoque = dep.estoque;
        this.gerenteDeCompras = dep.gerenteDeCompras;
        this.cardapio = dep.cardapio;
        this.equipe = dep.equipe;
        this.fabricaDeEventos = dep.fabricaDeEventos;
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
    listarEventosAtivos(): readonly Evento[]{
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

    this.equipe.novoDia();
    const pediramDemissao = [...this.equipe.pediramDemissaoNoDia()];

    this.estoque.novoDia();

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
      if (avaliacao === "vitoria" && this.continuandoAposVitoria) {
        continue; // quem escolheu continuar não vence de novo, mas ainda pode falir
      }
      if (avaliacao === "vitoria" || avaliacao === "derrota") {
        this.situacao = avaliacao;
        break;
      }
    }

    return relatorio;
  }

  continuarJogando(): void {
    if (this.situacao !== "vitoria") {
      throw new Error("O jogo não terminou em vitória.");
    }
    this.situacao = "em-andamento";
    this.continuandoAposVitoria = true;
  }

  paraJSON(): EstadoSalvoCafeteria & {
    eventosAtivos: string[];
    ultimoRelatorio: DadosRelatorioDoDia | null;
  } {
    const ultimoRelatorio = this.relatorios.length > 0
      ? this.relatorios[this.relatorios.length - 1].paraJSON()
      : null;

    return {
      dia: this.dia,
      caixa: this.caixa,
      reputacao: this.reputacao,
      situacao: this.situacao,
      diasComCaixaNegativo: this.diasComCaixaNegativo,
      continuandoAposVitoria: this.continuandoAposVitoria,
      estoque: this.estoque.paraJSON(),
      gerenteDeCompras: this.gerenteDeCompras.paraJSON(),
      cardapio: this.cardapio.paraJSON(),
      equipe: this.equipe.paraJSON(),
      eventos: this.eventos.map((evento) => evento.paraJSON()),
      eventosAtivos: this.eventos.map((evento) => evento.nome),
      ultimoRelatorio,
      relatorios: this.relatorios.map((r) => r.paraJSON()),
    };
  }

  restaurarEstado(dados: EstadoSalvoCafeteria): void {
    this.dia = dados.dia;
    this.caixa = dados.caixa;
    this.reputacao = dados.reputacao;
    this.situacao = dados.situacao;
    this.diasComCaixaNegativo = dados.diasComCaixaNegativo;
    this.continuandoAposVitoria = dados.continuandoAposVitoria ?? false;

    this.estoque.restaurarEstado(dados.estoque);
    this.gerenteDeCompras.restaurarEstado(dados.gerenteDeCompras);
    this.cardapio.restaurarEstado(dados.cardapio);

    const funcionarios = dados.equipe.funcionarios.map((f) => {
      const funcionario = criarFuncionario(f.funcao, f.nome);
      funcionario.restaurarEstado(f.salario, f.diasInsatisfeito);
      return funcionario;
    });
    this.equipe.restaurarEstado(funcionarios);

    this.eventos.length = 0;
    for (const e of dados.eventos) {
      this.eventos.push(this.fabricaDeEventos.restaurar(e.nome, e.diasRestantes));
    }

    this.relatorios.length = 0;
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
          r.eventosAtivos,
          r.pediramDemissao,
        ),
      );
    }
  }
}