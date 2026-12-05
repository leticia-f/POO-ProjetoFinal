import { useState } from "react";
import { api } from "../api.js";
import { formatarReais } from "../formatar.js";
import "./painel.css";

function ResumoDoDia({ relatorio }) {
  const prejuizo = relatorio.lucro < 0;
  const perdidos = relatorio.perdidosPorPreco +
    relatorio.perdidosPorEstoque +
    relatorio.perdidosPorAtendimento;

  return (
    <>
      <div className="relatorio-cartoes">
        <article className="cartao">
          <h4>Clientes</h4>
          <ul className="relatorio-lista">
            <li>{relatorio.clientesAtendidos} atendidos</li>
            <li>
              {perdidos} perdidos
              <ul>
                <li>{relatorio.perdidosPorPreco} por preço</li>
                <li>{relatorio.perdidosPorEstoque} por falta de estoque</li>
                <li>
                  {relatorio.perdidosPorAtendimento} por capacidade de
                  atendimento insuficiente
                </li>
              </ul>
            </li>
          </ul>
        </article>

        <article className="cartao">
          <h4>Dinheiro</h4>
          <ul className="relatorio-lista">
            <li>Receita (vendas): {formatarReais(relatorio.receita)}</li>
            <li>Folha de pagamento: {formatarReais(relatorio.folha)}</li>
            <li>Ingredientes vencidos: {formatarReais(relatorio.perdas)}</li>
          </ul>
          <p className={`relatorio-resultado ${prejuizo ? "prejuizo" : "lucro"}`}>
            {prejuizo ? "Prejuízo do dia" : "Lucro do dia"}: {formatarReais(relatorio.lucro)}
          </p>
          <p>Caixa final: {formatarReais(relatorio.caixaFinal)}</p>
        </article>
      </div>
      {relatorio.pediramDemissao?.length > 0 && (
        <p>Pediram demissão: {relatorio.pediramDemissao.join(", ")}</p>
      )}
    </>
  );
}

export function Painel({ cafeteria, relatorios, atualizar, onErro }) {
  const [carregando, setCarregando] = useState(false);

  if (!cafeteria) {
    return <p>Carregando painel...</p>;
  }

  const ultimoRelatorio = relatorios && relatorios.length > 0
    ? relatorios[relatorios.length - 1]
    : cafeteria.ultimoRelatorio;

  const eventos = cafeteria.eventosAtivos ?? [];
  const reputacao = Math.max(0, Math.min(100, cafeteria.reputacao ?? 0));

  async function handleProximoDia() {
    setCarregando(true);
    try {
      await api.proximoDia();
      await atualizar();
    } catch (err) {
      if (onErro) {
        onErro(err.message ?? "Não foi possível avançar o dia.");
      }
    } finally {
      setCarregando(false);
    }
  }

  return (
    <section className="painel-dia">
      <header className="painel-cabecalho">
        <div>
          <h2>Dia {cafeteria.dia}</h2>
          <p>Situação: {cafeteria.situacao}</p>
        </div>

        <button
          type="button"
          onClick={handleProximoDia}
          disabled={carregando || cafeteria.situacao !== "em-andamento"}
        >
          {carregando ? "Simulando..." : "Próximo dia"}
        </button>
      </header>

      <div className="painel-indicadores">
        <div className="cartao">
          <span>Caixa</span>
          <strong>{formatarReais(cafeteria.caixa)}</strong>
        </div>

        <div className="cartao">
          <span>Reputação ({reputacao}/100)</span>
          <div className="barra-externa" aria-label="Reputação">
            <div
              className="barra-preenchimento"
              style={{ width: `${reputacao}%` }}
            />
          </div>
        </div>

        <div className="cartao">
          <span>Eventos ativos</span>
          {eventos.length === 0 ? (
            <p>Nenhum evento ativo</p>
          ) : (
            <ul>
              {eventos.map((nomeEvento) => (
                <li key={nomeEvento}>{nomeEvento}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <section className="relatorio-dia">
        <h3>
          {ultimoRelatorio ? `Relatório do dia ${ultimoRelatorio.dia}` : "Relatório do dia"}
        </h3>
        {!ultimoRelatorio ? (
          <p>Nenhum dia simulado ainda. Clique em Próximo dia.</p>
        ) : (
          <ResumoDoDia relatorio={ultimoRelatorio} />
        )}
      </section>
    </section>
  );
}