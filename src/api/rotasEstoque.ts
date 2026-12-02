import { Router } from "express";
import type { Request, Response } from "express";
import type { Cafeteria } from "../domain/Cafeteria.ts";

function traduzirErro(error: unknown, res: Response): void {
  const mensagem = error instanceof Error ? error.message : "Erro interno.";
  if (mensagem.includes("terminou")) {
    res.status(409).json({ erro: mensagem });
    return;
  }
  res.status(400).json({ erro: mensagem });
}

export function rotasEstoque(cafeteria: Cafeteria): Router {
  const rotas = Router();

  rotas.get("/estoque", (_req: Request, res: Response) => {
    res.json(cafeteria.getEstoque().paraJSON());
  });

  rotas.get("/fornecedores", (_req: Request, res: Response) => {
    const multiplicador = cafeteria.multiplicadorDeCusto();
    const lista = cafeteria.getGerenteDeCompras().listarFornecedores().map(
      (fornecedor) => {
        const precosBase = fornecedor.listarPrecos();
        const precosAtuais: Record<string, number> = {};
        for (const [ingrediente, preco] of Object.entries(precosBase)) {
          precosAtuais[ingrediente] = Math.round(preco * multiplicador);
        }

        return {
          nome: fornecedor.getNome(),
          qualidade: fornecedor.getQualidade(),
          prazoDeEntrega: fornecedor.getPrazoDeEntrega(),
          precos: precosAtuais,
        };
      },
    );

    res.json(lista);
  });

  rotas.get("/compras", (_req: Request, res: Response) => {
    res.json(cafeteria.getGerenteDeCompras().paraJSON());
  });

  rotas.post("/compras", (req: Request, res: Response) => {
    try {
      const { fornecedor, ingrediente, quantidade } = req.body ?? {};

      if (typeof fornecedor !== "string" || typeof ingrediente !== "string") {
        res.status(400).json({ erro: "Fornecedor e ingrediente são obrigatórios." });
        return;
      }

      const qtd = Number(quantidade);
      if (!Number.isInteger(qtd) || qtd <= 0) {
        res.status(400).json({ erro: "A quantidade deve ser um número inteiro maior que zero." });
        return;
      }

      const custo = cafeteria.comprar(fornecedor, ingrediente, qtd);

      res.status(201).json({
        custo,
        caixa: cafeteria.getCaixa(),
        estoque: cafeteria.getEstoque().paraJSON(),
        pedidosEmTransito: cafeteria.getGerenteDeCompras().paraJSON(),
      });
    } catch (error) {
      traduzirErro(error, res);
    }
  });

  return rotas;
}