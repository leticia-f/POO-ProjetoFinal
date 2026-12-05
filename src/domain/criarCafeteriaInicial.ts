import { Cafeteria } from "./Cafeteria.ts";
import { Falencia, MetaDeLucro } from "./CondicaoDeFim.ts";
import { cardapioInicial } from "./catalogo.ts";
import { Equipe } from "./Equipe.ts";
import { Estoque } from "./Estoque.ts";
import { fornecedoresIniciais } from "./Fornecedor.ts";
import { Atendente, Barista } from "./Funcionarios.ts";
import { GeradorEventos } from "./GeradorEventos.ts";
import { GerenteDeCompras } from "./GerenteDeCompras.ts";
import { type Sorteador, SorteadorAleatorio } from "./Sorteador.ts";

// monta uma cafeteria nova no começo do jogo (usada pelo main.ts e para reiniciar/carregar partidas)
export function criarCafeteriaInicial(sorteador: Sorteador = new SorteadorAleatorio()): Cafeteria {
  const estoque = new Estoque();
  const equipe = new Equipe();
  equipe.contratar(new Barista("Ana"));
  equipe.contratar(new Atendente("Beto"));

  return new Cafeteria({
    estoque,
    gerenteDeCompras: new GerenteDeCompras(estoque, fornecedoresIniciais()),
    cardapio: cardapioInicial(),
    equipe,
    fabricaDeEventos: new GeradorEventos(),
    sorteador,
    condicoesDeFim: [new MetaDeLucro(), new Falencia()],
  });
}