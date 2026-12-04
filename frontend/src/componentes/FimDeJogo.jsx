import { useState } from "react";
import { formatarReais } from "../formatar.js";
import "./fimdejogo.css";

const TEXTOS = {
  vitoria: {
    icone: "🏆", titulo: "Vitória!",
    mensagem: "Sua cafeteria bateu a meta de lucro. Parabéns, o negócio é um sucesso.",
  },
  derrota: {
    icone: "📉", titulo: "Fim de jogo",
    mensagem: "O caixa ficou no vermelho por tempo demais e a cafeteria fechou as portas.",
  },
};

/*
- situacao: "em-andamento" | "vitoria" | "derrota" (vem de GET /cafeteria)
- diasJogados: quantos dias já foram simulados (na API, `dia` começa em 1, então é `dia - 1`)
- caixa: caixa final em centavos
- reputacao: de 0 a 100
- aoRecomecar: função chamada pelo botão; sem ela, o botão não aparece
- aoContinuar: igual, para o botão "Continuar jogando"; só aparece na vitória
*/
export function FimDeJogo({ situacao, diasJogados, caixa, reputacao, aoRecomecar, aoContinuar }) {
  const [ocupado, definirOcupado] = useState("");
  const [erro, definirErro] = useState("");

  const texto = TEXTOS[situacao];
  if (!texto) return null; // "em-andamento": nada a mostrar

  // roda a ação do botão e mostra o erro, se der
  async function executar(nome, acao) {
    definirErro("");
    definirOcupado(nome);
    try {
      await acao();
    } catch (error) {
      definirErro(error.message);
    } finally {
      definirOcupado("");
    }
  }

  const podeContinuar = situacao === "vitoria" && aoContinuar;

  return (
    <div className="fim-fundo">
      <section className={`fim-cartao fim-${situacao}`} role="dialog"
        aria-modal="true" aria-labelledby="fim-titulo">
        <span className="fim-icone" aria-hidden="true">
          {texto.icone}
        </span>
        <h2 id="fim-titulo">{texto.titulo}</h2>
        <p className="fim-mensagem">{texto.mensagem}</p>

        <dl className="fim-resumo">
          <div>
            <dt>Dias jogados</dt>
            <dd>{diasJogados}</dd>
          </div>
          <div>
            <dt>Caixa final</dt>
            <dd>{formatarReais(caixa)}</dd>
          </div>
          <div>
            <dt>Reputação</dt>
            <dd>{reputacao}/100</dd>
          </div>
        </dl>

        {erro && (
          <p className="fim-erro" role="alert">{erro}</p>
        )}

        <div className="fim-acoes">
          {podeContinuar && (
            <button type="button" autoFocus disabled={ocupado !== ""}
              onClick={() => executar("continuar", aoContinuar)}>
              {ocupado === "continuar" ? "Continuando..." : "Continuar jogando"}
            </button>
          )}
          {aoRecomecar && (
            <button type="button" autoFocus={!podeContinuar} className={podeContinuar ? "fim-secundario" : ""}
              disabled={ocupado !== ""} onClick={() => executar("recomecar", aoRecomecar)}>
              {ocupado === "recomecar" ? "Reiniciando..." : "Recomeçar"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
