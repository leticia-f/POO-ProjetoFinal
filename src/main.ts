import { criarApp } from "./api/app.ts";
import { criarCafeteriaInicial } from "./domain/criarCafeteriaInicial.ts";
import { JsonCafeteriaRepository } from "./repositories/JsonCafeteriaRepository.ts";

const PORTA = 3000;

const cafeteria = criarCafeteriaInicial();
const repository = new JsonCafeteriaRepository(() => criarCafeteriaInicial());
const app = criarApp(cafeteria, repository, () => criarCafeteriaInicial());

app.listen(PORTA, () => {
  console.log(`Café Tycoon rodando em http://localhost:${PORTA}`);
});