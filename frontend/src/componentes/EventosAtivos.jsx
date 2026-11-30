import { useEffect, useState } from "react";
import { api } from "../api.js";
import "./equipe.css";

function formatarMultiplicador(valor) {
  return valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

function descreverEvento(evento) {
  const partes = [evento.nome];

  if (evento.multiplicadorDeDemanda !== 1) {
    partes.push(`demanda x${formatarMultiplicador(evento.multiplicadorDeDemanda)}`);
  }
  if (evento.multiplicadorDeCusto !== 1) {
    partes.push(`compras x${formatarMultiplicador(evento.multiplicadorDeCusto)}`);
  }
  if (evento.diasRestantes !== null) {
    partes.push(
      evento.diasRestantes === 1
        ? "resta 1 dia"
        : `restam ${evento.diasRestantes} dias`,
    );
  }
  return partes.join(" | ");
}

// `versao` = recarregar / quando muda busca de novo
export function EventosAtivos({ versao = 0 }) {
  const [eventos, definirEventos] = useState([]);
  const [erro, definirErro] = useState("");

  useEffect(() => {
    let atual = true;
    api.eventos()
      .then((dados) => {
        if (!atual) return;
        definirEventos(dados);
        definirErro("");
      })
      .catch((error) => {
        if (atual) definirErro(error.message);
      });
    return () => {
      atual = false;
    };
  }, [versao]);

  return (
    <div className="eventos-faixa" aria-label="Eventos ativos">
      <span className="eventos-titulo">Eventos ativos</span>
      {erro
        ? <span className="eventos-erro">{erro}</span>
        : eventos.length === 0
        ? <span className="eventos-vazio">Nenhum evento no momento.</span>
        : eventos.map((evento) => (
          <span key={evento.nome} className="eventos-etiqueta">
            {descreverEvento(evento)}
          </span>
        ))}
    </div>
  );
}