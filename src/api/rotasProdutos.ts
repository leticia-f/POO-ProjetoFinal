import { json, Router } from "express";
import type { Request, Response } from "express";
import type { Cardapio } from "../domain/Cardapio.ts";
import type { Estoque } from "../domain/Estoque.ts";
import { Produto } from "../domain/Produto.ts";

// Contrato pequeno: nao exige que a API conheca a implementacao inteira da Cafeteria.
export interface CafeteriaComProdutos {
  getCardapio(): Cardapio;
  getEstoque(): Estoque;
}

function mensagem(erro: unknown): string {
  return erro instanceof Error ? erro.message : "Erro interno.";
}

export function rotasProdutos(cafeteria: CafeteriaComProdutos): Router {
  const rotas = Router();
  rotas.use(json());

  rotas.get("/produtos", (_req: Request, res: Response) => {
    const estoque = cafeteria.getEstoque();
    const produtos = cafeteria.getCardapio().listar().map((produto) => {
      const receita = produto.receita;
      const semCusto = Object.keys(receita).some((ingrediente) =>
        estoque.quantidadeDe(ingrediente) === 0
      );
      const preco = produto.getPreco();
      const custoEstimado = semCusto
        ? null
        : produto.custoEstimado((ingrediente) => estoque.custoMedio(ingrediente));
      return {
        nome: produto.nome,
        receita,
        preco,
        custoEstimado,
        margem: custoEstimado === null ? null : preco - custoEstimado,
      };
    });
    res.json(produtos);
  });

  rotas.post("/produtos", (req: Request, res: Response) => {
    const { nome, receita, preco } = req.body ?? {};
    try {
      const novoProduto = new Produto(nome, receita, preco);
      const cardapio = cafeteria.getCardapio();
      if (cardapio.encontrar(novoProduto.nome)) {
        res.status(409).json({ erro: "Já existe um produto com esse nome." });
        return;
      }
      cardapio.adicionar(novoProduto);
      res.status(201).json(novoProduto.paraJSON());
    } catch (erro) {
      res.status(400).json({ erro: mensagem(erro) });
    }
  });

  rotas.put(
    "/produtos/:nome/preco",
    (req: Request<{ nome: string }>, res: Response) => {
      const produto = cafeteria.getCardapio().encontrar(req.params.nome);
      if (!produto) {
        res.status(404).json({ erro: "Produto não encontrado." });
        return;
      }
      try {
        produto.definirPreco(req.body?.preco);
        res.json(produto.paraJSON());
      } catch (erro) {
        res.status(400).json({ erro: mensagem(erro) });
      }
    },
  );

  return rotas;
}
