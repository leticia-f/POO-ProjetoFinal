import { assertEquals, assertThrows } from "@std/assert";
import { Cardapio } from "../src/domain/Cardapio.ts";
import { Produto } from "../src/domain/Produto.ts";

Deno.test("Cardapio integra Produto e permite mudar preços", () => {
  const cardapio = new Cardapio();
  const produto = new Produto("Cappuccino", { cafe: 1, leite: 1 }, 1200);
  cardapio.adicionar(produto);
  cardapio.definirPreco("cappuccino", 1400);
  assertEquals(cardapio.encontrar("Cappuccino")?.getPreco(), 1400);
  const custoDe = (ingrediente: string) => ({ cafe: 120, leite: 200 })[ingrediente] ?? 0;
  assertEquals(cardapio.encontrar("Cappuccino")?.custoEstimado(custoDe), 320);
  assertEquals(cardapio.encontrar("Cappuccino")?.margem(custoDe), 1080);
});

Deno.test("Cardapio impede nomes repetidos e preços inválidos", () => {
  const cardapio = new Cardapio();
  cardapio.adicionar(new Produto("Espresso", { cafe: 1 }, 600));
  assertThrows(() => cardapio.adicionar(new Produto("espresso", { cafe: 1 }, 700)));
  assertThrows(() => cardapio.definirPreco("Espresso", 0));
  assertEquals(cardapio.encontrar("Espresso")?.getPreco(), 600);
});

Deno.test("Cardapio restaura produtos com suas receitas e preços", () => {
  const original = new Cardapio();
  original.adicionar(new Produto("Pão de queijo", { massa: 1 }, 500));
  const restaurado = new Cardapio();
  restaurado.restaurarEstado(original.paraJSON());
  assertEquals(restaurado.listar()[0].receita, { massa: 1 });
  assertEquals(restaurado.listar()[0].getPreco(), 500);
});
