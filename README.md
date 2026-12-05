# ☕ Café Tycoon

Um jogo de gestão por turnos (dias) em que o jogador administra uma cafeteria. O programa permite comprar ingredientes, definir preços do cardápio e contratar funcionários, enquanto simula a clientela de cada dia e eventos que afetam vendas e custos. O jogo termina com a vitória (meta de lucro) ou com a falência.

Projeto final de Programação Orientada a Objetos (POO), feito em TypeScript com backend em Deno + Express e frontend em React + Vite.

## 1. Tecnologias

- **Linguagem:** TypeScript
- **Backend:** Deno + Express 5
- **Testes:** `deno task test` com a biblioteca `@std/assert`
- **Frontend:** React + Vite, com Recharts nos gráficos
- **Persistência:** arquivo JSON (`data/partidas.json`) pelo padrão Repository

## 2. Situação do projeto

| Parte | Situação |
| --- | --- |
| Estoque, validade dos lotes, fornecedores e compras | ✅ |
| Cardápio, produtos, preços, custo e margem | ✅ |
| Clientes por perfil e simulação do dia | ✅ |
| Equipe, salários e satisfação | ✅ |
| Eventos aleatórios | ✅ |
| `Cafeteria.novoDia()` e relatório do dia | ✅ |
| Meta de lucro, falência e continuar depois da vitória | ✅ |
| Telas de Estoque, Cardápio, Equipe e Gráficos | ✅ |
| Trilha sonora com botão para ligar e desligar | ✅ |
| Servidor (`main.ts`, `app.ts`) com todas as rotas | ✅ |
| Painel com "Próximo dia" e relatório do dia | ✅ |
| Salvar e carregar partidas (JSON) e tela de Partidas | ✅ |
| Tela de fim de jogo (continuar jogando ou recomeçar) | ✅ |

## 3. Fluxo de Git

Sempre fazer atualizações em branches, nunca na main.
Uma branch por tarefa, com nome no formato `prefixo/assunto`, por exemplo `feat/rotas-produtos` ou `fix/estoques`.

| Prefixo | Situação |
| --- | --- |
| `feat` | Funcionalidade nova |
|  `fix` | Correção |
| `test` | Testes |
| `docs` | Documentação |

### 3.1 Passo a passo de uma tarefa (exemplo)

```bash
git checkout main
git pull
git checkout -b feat/oq-foi-feito

# trabalhe e teste
deno task test
deno check src tests

git status
git add arquivo1 arquivo2
git commit -m "feat: [o que foi feito/adicionado]"
git push -u origin feat/oq-foi-feito
```

Depois abra o pull request no GitHub, peça a revisão e faça o merge quando for aprovado. Em seguida, volte à `main` e rode `git pull` antes da próxima tarefa.

## 4. Regras do jogo

- **Valores em centavos.** Todo dinheiro é guardado como inteiro (`dinheiro.ts` formata os valores como "R$ 0,00").
- **Começo:** caixa de R$ 3.000,00, reputação 50 (de 0 a 100), equipe com a barista Ana e o atendente Beto, e estoque vazio (é preciso comprar ingredientes antes de vender).
- **Vitória:** caixa a partir de R$ 6.000,00. Depois da vitória o jogador pode continuar jogando com a mesma cafeteria; nesse caso a meta não vence de novo, mas a falência continua valendo.
- **Derrota (falência):** 3 dias seguidos com o caixa negativo. Depois do fim, o backend recusa novos dias e compras (HTTP 409).
- **Clientes:** a demanda do dia depende da reputação e dos eventos. Cada cliente tem um perfil, e cada perfil só compra itens até um limite de preço:

| Perfil | Limite de preço |
| --- | --- |
| Estudante | R$ 9,00 |
| Turista | R$ 15,00 |
| Executivo | R$ 20,00 |

- **Atendimento:** a equipe define quantos clientes cabem por dia. Quem não é atendido, não acha item com preço aceitável ou encontra o ingrediente em falta é contado como cliente perdido.
- **Estoque:** cada ingrediente tem validade (café 30 dias, leite 3, massa 5). Lotes vencidos são descartados e viram perda no relatório.
- **Fornecedores:** Mercadinho do bairro, Grãos Premium e Atacadão, que variam em preço, qualidade e prazo de entrega.
- **Cardápio inicial:** Espresso (R$ 6,00), cappuccino (R$ 12,00) e pão de queijo (R$ 5,00).
- **Equipe:** Barista e atendente. Salário abaixo do mercado reduz a satisfação, e a satisfação alta aumenta a capacidade de atendimento; funcionário muito insatisfeito pede demissão.
- **Eventos:** Dia de chuva, greve de fornecedores e festival na cidade. Cada um dura alguns dias e altera a demanda ou o custo.
- **Partidas:** o jogador pode salvar a partida atual e carregá-la depois. As partidas ficam em `data/partidas.json`, que não vai para o Git.
- **Recomeçar:** na tela de fim de jogo (vitória ou derrota), "Recomeçar" volta ao início do jogo.

## 5. Estrutura e POO

```
src/
 domain/        regras do jogo (sem Express e sem React)
 repositories/  como as partidas são guardadas (interface e versão em JSON)
 api/           uma rota por módulo e o app.ts, que junta todas
 main.ts        cria a cafeteria e sobe o servidor
data/            partidas salvas (criada ao salvar, fora do Git)
tests/           testes com Deno.test
frontend/        React + Vite (telas em src/componentes)
```

A regra de negócio fica no domínio. As rotas só chamam as classes, e os componentes React só mostram o resultado. As partes do jogo conversam por interfaces, então cada classe pode ser testada com objetos falsos:

| Contrato | Implementações | Usado por |
| --- | --- | --- |
| `Funcionario` (classe abstrata) | `Barista`, `Atendente` | `Equipe` |
| `PerfilDeCliente` | `Estudante`, `Turista`, `Executivo` | `SimuladorDoDia` |
| `Evento` | `DiaDeChuva`, `GreveFornecedores`, `Festival` | `GeradorEventos` |
| `CondicaoDeFim` | `MetaDeLucro`, `Falencia` | `Cafeteria` |
| `Sorteador` | `SorteadorAleatorio`, `SorteadorComSemente` | `SimuladorDoDia`, `GeradorEventos` |
| `CafeteriaRepository` | `JsonCafeteriaRepository` | `rotasPartidas`, `main.ts` |

A `Cafeteria` reúne `Estoque`, `GerenteDeCompras`, `Cardapio`, `Equipe`, `GeradorEventos`, `SimuladorDoDia` e a lista de `CondicaoDeFim`. A função `criarCafeteriaInicial` monta uma cafeteria nova, usada ao iniciar o jogo, ao recomeçar e ao carregar uma partida.

- **Herança:** `Funcionario` é abstrata e `Barista` e `Atendente` definem salário de mercado e capacidade.
- **Polimorfismo:** a `Cafeteria` trata todo `Evento`, `PerfilDeCliente` e `CondicaoDeFim` pela interface.
- **Padrão Repository:** as rotas de partidas só conhecem a interface `CafeteriaRepository`, então dá para trocar o arquivo JSON por outra forma de guardar sem mexer nelas.
- **Composição:** a `Cafeteria` é formada por outras classes, que ela recebe prontas no construtor (inclusive um `Sorteador`). Com `SorteadorComSemente` o sorteio é repetível, o que permite testar.
- **Encapsulamento:** atributos privados, validação no construtor e mensagens de erro escritas pelo próprio domínio.

## 6. API

Recursos como substantivos no plural e erros no formato `{ "erro": "mensagem" }`. Códigos usados: 200 (ok), 201 (criado), 400 (dado inválido), 404 (não existe), 409 (nome repetido ou jogo já terminado).

| Rota | O que faz |
| --- | --- |
| `GET /cafeteria` | dia, caixa, reputação, eventos ativos e situação do jogo |
| `POST /cafeteria/dias` | avança um dia e devolve o relatório |
| `POST /cafeteria/continuacoes` | continua jogando depois da vitória |
| `POST /cafeteria/reinicios` | recomeça o jogo do zero |
| `GET /relatorios` | histórico de relatórios dos dias |
| `GET /estoque` | lotes e quantidade por ingrediente |
| `GET /fornecedores` | fornecedores, preços, qualidade e prazo |
| `GET /compras` | pedidos que ainda não chegaram |
| `POST /compras` | compra um ingrediente de um fornecedor |
| `GET /produtos` | cardápio com custo e margem |
| `POST /produtos` | cria um produto |
| `PUT /produtos/:nome/preco` | altera o preço de um produto |
| `GET /funcionarios` | equipe, salários e satisfação |
| `POST /funcionarios` | contrata um funcionário |
| `PUT /funcionarios/:nome/salario` | define o salário |
| `DELETE /funcionarios/:nome` | demite |
| `GET /eventos` | eventos ativos |
| `GET /partidas` | lista os números das partidas salvas |
| `POST /partidas` | salva a partida atual e devolve o número dela |
| `POST /partidas/:id/carregamentos` | carrega uma partida salva |

## 7. Testes

Os testes ficam na pasta `tests/` e usam o executor de testes do próprio Deno (`Deno.test`) com as funções de `@std/assert`. Cada arquivo cobre uma parte do domínio:

| Arquivo | O que testa |
| --- | --- |
| `tests/estoque.test.ts` | Estoque, consumo pelo lote que vence antes, lotes vencidos e pedidos de compra |
| `tests/compras.test.ts` | Orçamento e compra de fornecedores, com e sem prazo de entrega |
| `tests/cardapio.test.ts` | Cardápio: nomes repetidos, preços, remoção e restauração |
| `tests/produto.test.ts` | Produto, custo estimado e margem |
| `tests/integracao-cardapio-produto.test.ts` | Cardápio e produto trabalhando juntos |
| `tests/dinheiro.test.ts` | Formatação de valores em centavos (R$) |
| `tests/equipe.test.ts` | Satisfação, capacidade, demissão e limites da equipe |
| `tests/criarFuncionario.test.ts` | Criação de funcionário pela função (Barista ou Atendente) |
| `tests/eventos.test.ts` | Duração e efeito dos eventos, sorteio e restauração |
| `tests/condicoesDeFim.test.ts` | Meta de lucro, falência e continuar depois da vitória |
| `tests/partidas.test.ts` | Salvar e restaurar a partida, e o repositório em JSON |

Na raiz do projeto, para rodar todos os testes:

```bash
deno task test
```

Para rodar só um arquivo (troque pelo nome):

```bash
deno test --allow-read --allow-write tests/equipe.test.ts
```

Para rodar só os testes cujo nome contém um trecho (entre aspas):

```bash
deno test --allow-read --allow-write --filter "demissão"
```

Cada teste mostra `ok` ou `FAILED`, e no fim aparece o total (`N passed | 0 failed`). Para checar os tipos, rode `deno check src tests`.

Na primeira execução o Deno baixa a biblioteca `@std/assert`, então é preciso estar conectado à internet.

## 8. Como executar

### Pré-requisitos

- [Deno](https://deno.com) instalado (`npm install -g --allow-scripts=deno deno`)
- [Node.js](https://nodejs.org) para o frontend

### (i) Backend

Na raiz do projeto:

```bash
deno task dev
```

O servidor sobe em `http://localhost:3000`. Deixe este terminal aberto enquanto joga.

### (ii) Frontend

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Abra o endereço que o Vite mostrar (normalmente `http://localhost:5173`). Sem o backend rodando, as telas mostram erro de comunicação com a API.

## 9. Como jogar

1. Na aba **Estoque**, compre ingredientes de um fornecedor (o estoque começa vazio). Fornecedores mais baratos podem entregar mais devagar ou ter qualidade menor.
2. Na aba **Cardápio**, confira os preços e a margem de cada item, e ajuste se precisar.
3. Na aba **Equipe**, veja a satisfação de cada funcionário e ajuste salários ou contrate mais gente.
4. No **Painel**, clique em **Próximo dia**: o jogo simula os clientes, mostra o relatório do dia (clientes atendidos e perdidos, receita, folha, perdas e lucro ou prejuízo) e atualiza o caixa.
5. Em **Gráficos**, acompanhe o caixa e o atendimento ao longo dos dias.
6. Em **Partidas**, salve a partida atual ou carregue uma salva.
7. Chegando a R$ 6000,00 de caixa você vence, e pode continuar jogando ou recomeçar. Com 3 dias seguidos de caixa negativo, a cafeteria vai à falência.

O botão no cabeçalho liga e desliga a trilha sonora.