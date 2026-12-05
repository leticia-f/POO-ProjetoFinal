import { dirname } from "node:path";
import type { Cafeteria, EstadoSalvoCafeteria } from "../domain/Cafeteria.ts";
import type { CafeteriaRepository } from "./CafeteriaRepository.ts";

export class JsonCafeteriaRepository implements CafeteriaRepository {
  constructor(
    private readonly caminhoArquivo = "data/partidas.json",
    private readonly criarCafeteriaBase: () => Cafeteria,
  ) {}

  private async lerTodos(): Promise<EstadoSalvoCafeteria[]> {
    try {
      const conteudo = await Deno.readTextFile(this.caminhoArquivo);
      const dados = JSON.parse(conteudo);
      return Array.isArray(dados) ? dados : [];
    } catch (error) {
      if (error instanceof Deno.errors.NotFound) {
        return [];
      }
      throw error;
    }
  }

  private async gravarTodos(partidas: EstadoSalvoCafeteria[]): Promise<void> {
    await Deno.mkdir(dirname(this.caminhoArquivo), { recursive: true });
    await Deno.writeTextFile(
      this.caminhoArquivo,
      JSON.stringify(partidas, null, 2),
    );
  }

  async salvar(cafeteria: Cafeteria): Promise<number> {
    const partidas = await this.lerTodos();
    partidas.push(cafeteria.paraJSON());
    await this.gravarTodos(partidas);
    return partidas.length - 1;
  }

  async carregar(id: number): Promise<Cafeteria> {
    if (!Number.isInteger(id) || id < 0) {
      throw new Error("Partida não encontrada.");
    }
    const partidas = await this.lerTodos();
    if (id >= partidas.length) {
      throw new Error("Partida não encontrada.");
    }
    const cafeteria = this.criarCafeteriaBase();
    cafeteria.restaurarEstado(partidas[id]);
    return cafeteria;
  }

  async listar(): Promise<number[]> {
    const partidas = await this.lerTodos();
    return partidas.map((_, indice) => indice);
  }
}