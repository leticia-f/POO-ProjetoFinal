import { assertEquals, assertRejects } from "@std/assert";
import { criarCafeteriaInicial } from "../src/domain/criarCafeteriaInicial.ts";
import { fornecedoresIniciais } from "../src/domain/Fornecedor.ts";
import { SorteadorComSemente } from "../src/domain/Sorteador.ts";
import { JsonCafeteriaRepository } from "../src/repositories/JsonCafeteriaRepository.ts";

function cafeteriaComTresDiasJogados() {
  const cafeteria = criarCafeteriaInicial(new SorteadorComSemente(3));
  const fornecedor = fornecedoresIniciais()[0].getNome();
  cafeteria.comprar(fornecedor, "cafe", 30);
  cafeteria.comprar(fornecedor, "leite", 30);
  for (let i = 0; i < 3; i++) cafeteria.novoDia();
  return cafeteria;
}

Deno.test("restaurarEstado devolve a partida como estava", () => {
  const original = cafeteriaComTresDiasJogados();
  const salvo = JSON.parse(JSON.stringify(original.paraJSON()));
  const restaurada = criarCafeteriaInicial();
  restaurada.restaurarEstado(salvo);
  assertEquals(restaurada.paraJSON(), original.paraJSON());
});

Deno.test("o repositório salva, lista e carrega partidas em JSON", async () => {
  const pasta = await Deno.makeTempDir();
  const repository = new JsonCafeteriaRepository(() => criarCafeteriaInicial(), `${pasta}/partidas.json`);
  assertEquals(await repository.listar(), []); // arquivo ainda não existe

  const original = cafeteriaComTresDiasJogados();
  const id = await repository.salvar(original);
  assertEquals(await repository.listar(), [id]);
  assertEquals((await repository.carregar(id)).paraJSON(), original.paraJSON());
  await assertRejects(() => repository.carregar(99), Error, "não encontrada");

  await Deno.remove(pasta, { recursive: true });
});