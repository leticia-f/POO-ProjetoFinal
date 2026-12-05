import express from "express";
import type { Express } from "express";
import type { Cafeteria } from "../domain/Cafeteria.ts";
import type { CafeteriaRepository } from "../repositories/CafeteriaRepository.ts";
import { rotasCafeteria } from "./rotasCafeteria.ts";
import { rotasPartidas } from "./rotasPartidas.ts";

export function criarApp(
  cafeteria: Cafeteria,
  repository: CafeteriaRepository,
): Express {
  const app = express();
  app.use(express.json());

  app.use(rotasCafeteria(cafeteria));
  app.use(rotasPartidas(cafeteria, repository));
  
  return app;
}