import { assertEquals, assertThrows } from "@std/assert";
import { Cafeteria } from "../src/domain/Cafeteria.ts";
import { Falencia, MetaDeLucro } from "../src/domain/CondicaoDeFim.ts";
import { cardapioInicial } from "../src/domain/catalogo.ts";
import { Equipe } from "../src/domain/Equipe.ts";
import { Estoque } from "../src/domain/Estoque.ts";
import { fornecedoresIniciais } from "../src/domain/Fornecedor.ts";
import { GeradorEventos } from "../src/domain/GeradorEventos.ts";
import { Atendente, Barista } from "../src/domain/Funcionarios.ts";
import { GerenteDeCompras } from "../src/domain/GerenteDeCompras.ts";
import { SorteadorComSemente } from "../src/domain/Sorteador.ts";
import type { CondicaoDeFim } from "../src/domain/CondicaoDeFim.ts";

Deno.test("meta de lucro dá vitória a partir de R$ 6.000,00 no caixa", () => {
  const meta = new MetaDeLucro();

  assertEquals(meta.avaliar({ caixa: 599999, diasComCaixaNegativo: 0 }), "em-andamento");
  assertEquals(meta.avaliar({ caixa: 600000, diasComCaixaNegativo: 0 }), "vitoria");
  assertThrows(() => new MetaDeLucro(0), Error, "inteiro positivo");
});

Deno.test("falência dá derrota só com 3 dias seguidos de caixa negativo", () => {
  const falencia = new Falencia();

  assertEquals(falencia.avaliar({ caixa: -100, diasComCaixaNegativo: 2 }), "em-andamento");
  assertEquals(falencia.avaliar({ caixa: -100, diasComCaixaNegativo: 3 }), "derrota");
  assertThrows(() => new Falencia(0), Error, "inteiro positivo");
});

function cafeteriaSemVendas(caixaInicial: number, condicoes: CondicaoDeFim[]) {
  const estoque = new Estoque();
  const equipe = new Equipe();
  equipe.contratar(new Barista("Ana"));
  equipe.contratar(new Atendente("Beto"));

  return new Cafeteria({
    estoque,
    gerenteDeCompras: new GerenteDeCompras(estoque, fornecedoresIniciais()),
    cardapio: cardapioInicial(),
    equipe,
    fabricaDeEventos: new GeradorEventos(),
    sorteador: new SorteadorComSemente(1),
    condicoesDeFim: condicoes,
    caixaInicial,
  });
}

Deno.test("a cafeteria vai à falência depois de 3 dias no vermelho e recusa novos dias", () => {
  const cafeteria = cafeteriaSemVendas(0, [new MetaDeLucro(), new Falencia()]);

  cafeteria.novoDia();
  cafeteria.novoDia();
  assertEquals(cafeteria.getSituacao(), "em-andamento");

  cafeteria.novoDia();
  assertEquals(cafeteria.getSituacao(), "derrota");
  assertThrows(() => cafeteria.novoDia(), Error, "O jogo terminou");
});

Deno.test("a cafeteria vence ao bater a meta e não aceita mais compras", () => {
  const cafeteria = cafeteriaSemVendas(300000, [ new MetaDeLucro(100000), new Falencia() ]);
  cafeteria.novoDia();

  assertEquals(cafeteria.getSituacao(), "vitoria");
  assertThrows(() => cafeteria.comprar("Mercadinho do Bairro", "cafe", 1), Error, "O jogo terminou");
});

Deno.test("depois da vitória dá para continuar jogando, mas a falência ainda vale", () => {
  const cafeteria = cafeteriaSemVendas(300000, [ new MetaDeLucro(100000), new Falencia() ]);
  assertThrows(() => cafeteria.continuarJogando(), Error, "não terminou em vitória");

  cafeteria.novoDia();
  assertEquals(cafeteria.getSituacao(), "vitoria");

  cafeteria.continuarJogando();
  cafeteria.novoDia();
  assertEquals(cafeteria.getSituacao(), "em-andamento"); // não vence de novo
});