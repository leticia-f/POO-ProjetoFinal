import express from "express";
import type { Express } from "express";
import type { Cafeteria } from "../domain/Cafeteria.ts";
import type { CafeteriaRepository } from "../repositories/CafeteriaRepository.ts";
import { rotasCafeteria } from "./rotasCafeteria.ts";
import { rotasEquipe } from "./rotasEquipe.ts";
import { rotasEstoque } from "./rotasEstoque.ts";
import { rotasPartidas } from "./rotasPartidas.ts";
import { rotasProdutos } from "./rotasProdutos.ts";

export function criarApp(
  cafeteria: Cafeteria,
  repository: CafeteriaRepository,
  criarCafeteriaBase: () => Cafeteria
): Express {
  const app = express();
  app.use(express.json());

  app.use(rotasCafeteria(cafeteria, criarCafeteriaBase));
  app.use(rotasEstoque(cafeteria));
  app.use(rotasProdutos(cafeteria));
  app.use(rotasEquipe(cafeteria));
  app.use(rotasPartidas(cafeteria, repository));
  
  return app;
}