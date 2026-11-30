import { useEffect, useState } from "react";
import { api } from "../api.js";
import { formatarReais } from "../formatar.js";
import "./equipe.css";

const MAX_FUNCIONARIOS = 6;
const SATISFACAO_DE_RISCO = 20; // abaixo disso, 3 dias seguidos fazem a pessoa pedir demissão
const DIAS_PARA_DEMISSAO = 3;

const FUNCOES = [
  { valor: "barista", nome: "Barista" },
  { valor: "atendente", nome: "Atendente" },
];

function nomeDaFuncao(funcao) {
  return FUNCOES.find((f) => f.valor === funcao)?.nome ?? funcao;
}

function classeDaSatisfacao(satisfacao) {
  if (satisfacao < SATISFACAO_DE_RISCO) return "baixa";
  if (satisfacao < 50) return "media";
  return "alta";
}

function posicaoNaTrilha(salario, mercado) { // trilha - 50% a 150% do salário de mercado
  const posicao = (salario / mercado - 0.5) * 100;
  return Math.max(0, Math.min(100, posicao));
}

function diferencaParaOMercado(salario, mercado) {
  const diferenca = Math.round((salario / mercado - 1) * 100);
  if (diferenca === 0) return "no valor de mercado";
  return `${diferenca > 0 ? "+" : ""}${diferenca}% do mercado`;
}

function CartaoDoFuncionario({ funcionario, executar }) {
  const [salarioEditado, definirSalarioEditado] = useState(
    (funcionario.salario / 100).toFixed(2),
  );

  useEffect(() => { // depois de salvar, o campo mostra o salário que a API devolveu
    definirSalarioEditado((funcionario.salario / 100).toFixed(2));
  }, [funcionario.salario]);
  const emRisco = funcionario.satisfacao < SATISFACAO_DE_RISCO;

  function salvarSalario(evento) {
    evento.preventDefault();
    const centavos = Math.round(parseFloat(salarioEditado) * 100);
    executar(() => api.alterarSalario(funcionario.nome, centavos));
  }
  return (
    <article className={`equipe-cartao ${emRisco ? "em-risco" : ""}`}>
      <header className="equipe-cartao-topo">
        <div>
          <h3>{funcionario.nome}</h3>
          <span className="equipe-funcao">{nomeDaFuncao(funcionario.funcao)}</span>
        </div>
        <button type="button" className="equipe-demitir"
          onClick={() => executar(() => api.demitirFuncionario(funcionario.nome))}
        >Demitir</button>
      </header>

      <form className="equipe-salario" onSubmit={salvarSalario}>
        <label htmlFor={`salario-${funcionario.nome}`}>Salário por dia (R$)</label>
        <div className="equipe-salario-campo">
          <input id={`salario-${funcionario.nome}`} type="number"
            min="0.01" step="0.01" value={salarioEditado}
            onChange={(evento) => definirSalarioEditado(evento.target.value)}
          /><button type="submit">Salvar</button>
        </div>
      </form>

      <div className="equipe-mercado">
        <div className="equipe-trilha" aria-hidden="true">
          <span className="equipe-trilha-mercado" />
          <span className="equipe-trilha-salario" style={{
            left: `${posicaoNaTrilha(funcionario.salario, funcionario.salarioDeMercado)}%`}}/>
        </div>
        <p>Mercado: {formatarReais(funcionario.salarioDeMercado)} |{" "}
          <strong>{diferencaParaOMercado(funcionario.salario, funcionario.salarioDeMercado)}</strong></p>
      </div>

      <div className="equipe-satisfacao">
        <span>Satisfação ({funcionario.satisfacao}/100)</span>
        <div className="equipe-barra" aria-label="Satisfação">
          <div className={`equipe-barra-preenchida ${classeDaSatisfacao(funcionario.satisfacao)}`}
            style={{ width: `${funcionario.satisfacao}%` }}/>
        </div>
      </div>

      <p className="equipe-capacidade">Atende até <strong>{funcionario.capacidade}</strong> clientes por dia</p>

      {emRisco && (
        <p className="equipe-aviso" role="status">
          {funcionario.diasInsatisfeito === 0
            ? `⚠ Satisfação abaixo de ${SATISFACAO_DE_RISCO}: se continuar assim por ${DIAS_PARA_DEMISSAO} dias seguidos, pede demissão.`
            : `⚠ Risco de demissão: insatisfeito há ${funcionario.diasInsatisfeito} de ${DIAS_PARA_DEMISSAO} dias seguidos.`}
        </p>
      )}
    </article>
  );
}

export function Equipe() {
  const [equipe, definirEquipe] = useState(null);
  const [erro, definirErro] = useState("");
  const [nome, definirNome] = useState("");
  const [funcao, definirFuncao] = useState(FUNCOES[0].valor);

  async function atualizar() {
    definirEquipe(await api.funcionarios());
  }

  useEffect(() => {atualizar().catch((error) => definirErro(error.message));}, []);

  async function executar(operacao) {
    definirErro("");
    try {
      await operacao(); await atualizar();
    } catch (error) {
      definirErro(error.message);
    }
  }

  function contratar(evento) {
    evento.preventDefault();
    executar(async () => {
      await api.contratarFuncionario({ nome: nome.trim(), funcao });
      definirNome("");
    });
  }

  if (!equipe) {
    return erro
      ? <p className="equipe-erro" role="alert">{erro}</p>
      : <p>Carregando equipe...</p>;
  }

  const total = equipe.funcionarios.length;
  const equipeCheia = total >= MAX_FUNCIONARIOS;

  return (
    <div className="equipe">
      <div className="equipe-resumo">
        <div><span>Equipe</span>
          <strong>{total} de {MAX_FUNCIONARIOS}</strong>
        </div>
        <div><span>Capacidade</span>
          <strong>{equipe.capacidade} clientes/dia</strong>
        </div>
        <div><span>Folha</span>
          <strong>{formatarReais(equipe.folha)}/dia</strong>
        </div>
      </div>

      {erro && <p className="equipe-erro" role="alert">{erro}</p>}

      {total === 0
        ? (
          <p>Ninguém na equipe. Sem funcionários não há atendimento: contrate alguém abaixo.</p>
        )
        : (
          <div className="equipe-lista">
            {equipe.funcionarios.map((funcionario) => (
              <CartaoDoFuncionario key={funcionario.nome} funcionario={funcionario} executar={executar}/>
            ))}
          </div>
        )}

      <form className="equipe-contratar" onSubmit={contratar}>
        <h3>Contratar</h3>
        <div className="equipe-contratar-campos">
          <input type="text" placeholder="Nome" aria-label="Nome do novo funcionário"
            value={nome} maxLength={30} required onChange={(evento) => definirNome(evento.target.value)}/>
          <select aria-label="Função" value={funcao} onChange={(evento) => definirFuncao(evento.target.value)}>
            {FUNCOES.map((f) => (<option key={f.valor} value={f.valor}>{f.nome}</option>))}
          </select>
          <button type="submit" disabled={equipeCheia}>Contratar</button>
        </div>
        <p className="equipe-dica">
          {equipeCheia
            ? `A equipe já tem o máximo de ${MAX_FUNCIONARIOS} pessoas.`
            : "Quem entra, começa no salário de mercado da função."}
        </p>
      </form>
    </div>
  );
}