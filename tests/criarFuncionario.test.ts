import { assertEquals, assertThrows } from "@std/assert";
import { criarFuncionario } from "../src/domain/criarFuncionario.ts";
import { Atendente, Barista } from "../src/domain/Funcionarios.ts";

Deno.test("criarFuncionario escolhe a classe pela função", () => {
  assertEquals(criarFuncionario("barista", "Ana") instanceof Barista, true);
  assertEquals(
    criarFuncionario("Atendente", "Beto") instanceof Atendente,
    true,
  );
});

Deno.test("criarFuncionario recusa função desconhecida", () => {
  assertThrows(
    () => criarFuncionario("gerente", "Caio"),
    Error,
    "Função desconhecida",
  );
});