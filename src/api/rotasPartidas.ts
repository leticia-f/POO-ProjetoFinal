import { Router } from "express";
import type { Request, Response } from "express";
import type { Cafeteria } from "../domain/Cafeteria.ts";
import type { CafeteriaRepository } from "../repositories/CafeteriaRepository.ts";

export function rotasPartidas(
  cafeteria: Cafeteria,
  repository: CafeteriaRepository,
): Router {
  const rotas = Router();

  rotas.get("/partidas", async (_req: Request, res: Response) => {
    try {
      const ids = await repository.listar();
      res.json(ids);
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : "Erro ao listar partidas.";
      res.status(400).json({ erro: mensagem });
    }
  });

  rotas.post("/partidas", async (_req: Request, res: Response) => {
    try {
      const id = await repository.salvar(cafeteria);
      res.status(201).json({ id });
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : "Erro ao salvar partida.";
      res.status(400).json({ erro: mensagem });
    }
  });

  rotas.post(
    "/partidas/:id/carregamentos",
    async (req: Request<{ id: string }>, res: Response) => {
      try {
        const id = Number(req.params.id);
        const carregada = await repository.carregar(id);
        cafeteria.restaurarEstado(carregada.paraJSON());
        res.json(cafeteria.paraJSON());
      } catch (error) {
        const mensagem = error instanceof Error ? error.message : "Erro ao carregar partida.";
        const status = mensagem.includes("não encontrada") ? 404 : 400;
        res.status(status).json({ erro: mensagem });
      }
    },
  );

  return rotas;
}