import { Atendente, Barista, type Funcionario } from "./Funcionarios.ts";

// escolhe a classe pelo nome da função
export function criarFuncionario(funcao: string, nome: string): Funcionario {
  switch (funcao.toLowerCase()) {
    case "barista":
      return new Barista(nome);
    case "atendente":
      return new Atendente(nome);
    default:
      throw new Error(`Função desconhecida: ${funcao}.`);
  }
}