import { json, Router } from "express";
import type { Request, Response } from "express";
import type { Equipe } from "../domain/Equipe.ts";
import type { Evento } from "../domain/Eventos.ts";
import { criarFuncionario } from "../domain/criarFuncionario.ts";

export interface CafeteriaComEquipe {
  getEquipe(): Equipe;
  listarEventosAtivos(): readonly Evento[];
}

function mensagemDoErro(error: unknown): string {
  return error instanceof Error ? error.message : "Erro interno.";
}

function diasRestantesDe(evento: Evento): number | null {
  const comDias = evento as Partial<{ paraJSON(): { diasRestantes: number }; }>;
  return comDias.paraJSON?.().diasRestantes ?? null;
}

export function rotasEquipe(cafeteria: CafeteriaComEquipe): Router {
  const rotas = Router();
  rotas.use(json());

  rotas.get("/funcionarios", (_req: Request, res: Response) => {
    res.json(cafeteria.getEquipe().paraJSON());
  });

  rotas.post("/funcionarios", (req: Request, res: Response) => {
    const equipe = cafeteria.getEquipe();
    const { nome, funcao } = req.body ?? {};

    if (typeof nome !== "string" || typeof funcao !== "string") {
      res.status(400).json({ erro: "Informe o nome e a função." });
      return;
    }

    try {
      const funcionario = criarFuncionario(funcao, nome);
      if (equipe.encontrar(funcionario.nome)) {
        res.status(409).json({ erro: `Já existe um funcionário chamado ${funcionario.nome}.` });
        return;
      }
      equipe.contratar(funcionario);
      res.status(201).json(funcionario.paraJSON());
    } catch (error) {
      res.status(400).json({ erro: mensagemDoErro(error) });
    }
  });

  rotas.put("/funcionarios/:nome/salario", (req: Request<{ nome: string }>, res: Response) => {
      const funcionario = cafeteria.getEquipe().encontrar(req.params.nome);
      if (!funcionario) {
        res.status(404).json({ erro: `Não existe funcionário chamado ${req.params.nome}.` });
        return;
      }

      try {
        funcionario.definirSalario(req.body?.salario);
        res.json(funcionario.paraJSON());
      } catch (error) {
        res.status(400).json({ erro: mensagemDoErro(error) });
      }
    },
  );

  rotas.delete("/funcionarios/:nome", (req: Request<{ nome: string }>, res: Response) => {
      const equipe = cafeteria.getEquipe();
      const funcionario = equipe.encontrar(req.params.nome);
      if (!funcionario) {
        res.status(404).json({ erro: `Não existe funcionário chamado ${req.params.nome}.` });
        return;
      }

      equipe.demitir(funcionario.nome);
      res.json({ demitido: funcionario.nome });
    },
  );

  rotas.get("/eventos", (_req: Request, res: Response) => {
    res.json(
      cafeteria.listarEventosAtivos().map((evento) => ({
        nome: evento.nome,
        diasRestantes: diasRestantesDe(evento),
        multiplicadorDeDemanda: evento.multiplicadorDeDemanda(),
        multiplicadorDeCusto: evento.multiplicadorDeCusto(),
      })),
    );
  });

  return rotas;
}