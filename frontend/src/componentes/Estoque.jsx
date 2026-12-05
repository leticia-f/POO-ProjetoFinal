import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { formatarReais } from "../formatar.js";
import "./Estoque.css";

const NOMES_INGREDIENTES = {
  cafe: "Café",
  leite: "Leite",
  massa: "Massa",
};
const VALIDADE_INICIAL = {
  cafe: 30,
  leite: 3,
  massa: 5,
};

function barraValidade(ingrediente, diasRestantes) {
  const maximo = VALIDADE_INICIAL[ingrediente] ?? Math.max(diasRestantes, 1);
  const percentual = Math.max(0, Math.min(100, Math.round((diasRestantes / maximo) * 100)));
  const nivel = percentual > 50 ? "alta" : percentual > 25 ? "media" : "baixa";
  return { percentual, nivel };
}

function nomeIngrediente(chave) {
  return NOMES_INGREDIENTES[chave] ?? chave;
}

function inteiroPositivo(valor) {
  const numero = Number(String(valor).trim());
  if (!Number.isSafeInteger(numero) || numero <= 0) {
    throw new Error("A quantidade deve ser um número inteiro maior que zero.");
  }
  return numero;
}

export function Estoque() {
  const [estoque, setEstoque] = useState({ lotes: [], perdasDoDia: 0 });
  const [fornecedores, setFornecedores] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [caixa, setCaixa] = useState(null);

  const [fornecedor, setFornecedor] = useState("");
  const [ingrediente, setIngrediente] = useState("cafe");
  const [quantidade, setQuantidade] = useState("10");

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const atualizar = useCallback(async () => {
    const [dadosEstoque, dadosFornecedores, dadosCompras, dadosCafeteria] =
      await Promise.all([
        api.estoque(),
        api.fornecedores(),
        api.compras(),
        api.cafeteria(),
      ]);

    setEstoque(dadosEstoque);
    setFornecedores(dadosFornecedores);
    setPedidos(dadosCompras);
    setCaixa(dadosCafeteria.caixa);
    setFornecedor((atual) =>
      atual || (dadosFornecedores[0]?.nome ?? "")
    );
  }, []);

  useEffect(() => {
    let ativo = true;
    atualizar()
      .catch((e) => {
        if (ativo) setErro(e.message);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [atualizar]);

  async function realizarCompra(evento) {
    evento.preventDefault();
    setErro("");
    setSucesso("");
    setSalvando(true);
    try {
      const qtd = inteiroPositivo(quantidade);
      const resposta = await api.comprar({
        fornecedor,
        ingrediente,
        quantidade: qtd,
      });

      setEstoque(resposta.estoque);
      setPedidos(resposta.pedidosEmTransito);
      setCaixa(resposta.caixa);
      setSucesso(
        `Compra de ${qtd} un. de ${nomeIngrediente(ingrediente)} realizada por ${formatarReais(resposta.custo)}!`
      );
    } catch (e) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  const fornecedorAtual = fornecedores.find((f) => f.nome === fornecedor);
  const precoUnitario = fornecedorAtual?.precos?.[ingrediente] ?? 0;
  const qtdNumerica = Number(quantidade);
  const totalEstimado =
    Number.isSafeInteger(qtdNumerica) && qtdNumerica > 0
      ? precoUnitario * qtdNumerica
      : 0;

  const totais = estoque.lotes.reduce((acc, lote) => {
    acc[lote.ingrediente] = (acc[lote.ingrediente] || 0) + lote.quantidade;
    return acc;
  }, {});

  return (
    <div className="estoque-jogo">
      <div className="estoque-topo">
        <p>Compre ingredientes dos fornecedores, acompanhe entregas e controle a validade dos lotes.</p>
        {caixa !== null && (
          <div className="estoque-caixa">
            Caixa disponível: <strong>{formatarReais(caixa)}</strong>
          </div>
        )}
      </div>

      {erro && <p className="estoque-mensagem erro" role="alert">{erro}</p>}
      {sucesso && <p className="estoque-mensagem sucesso" role="status">{sucesso}</p>}

      {carregando ? (
        <p>Carregando estoque e fornecedores...</p>
      ) : (
        <>
          <div className="estoque-resumo">
            {["cafe", "leite", "massa"].map((chave) => (
              <div className="estoque-card" key={chave}>
                <span>{nomeIngrediente(chave)}</span>
                <strong>{totais[chave] ?? 0} un.</strong>
              </div>
            ))}
          </div>

          <form className="estoque-bloco" onSubmit={realizarCompra}>
            <h3>Comprar ingredientes</h3>
            <div className="estoque-formlinha">
              <label>
                Fornecedor
                <select
                  value={fornecedor}
                  onChange={(e) => setFornecedor(e.target.value)}
                >
                  {fornecedores.map((f) => (
                    <option key={f.nome} value={f.nome}>
                      {f.nome} (Qualidade {f.qualidade}/5 ·{" "}
                      {f.prazoDeEntrega === 0
                        ? "Imediato"
                        : `${f.prazoDeEntrega} dia(s)`}
                      )
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Ingrediente
                <select
                  value={ingrediente}
                  onChange={(e) => setIngrediente(e.target.value)}
                >
                  <option value="cafe">Café</option>
                  <option value="leite">Leite</option>
                  <option value="massa">Massa</option>
                </select>
              </label>

              <label>
                Quantidade
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={quantidade}
                  onChange={(e) => setQuantidade(e.target.value)}
                />
              </label>

              <div className="estoque-acao">
                <span>
                  Total: <strong>{formatarReais(totalEstimado)}</strong>
                </span>
                <button disabled={salvando || !fornecedor} type="submit">
                  {salvando ? "Comprando..." : "Confirmar compra"}
                </button>
              </div>
            </div>
          </form>

          <section className="estoque-bloco">
            <h3>Fornecedores</h3>
            <div className="estoque-tabela-wrap">
              <table className="estoque-tabela">
                <thead>
                  <tr>
                    <th>Fornecedor</th>
                    <th>Qualidade</th>
                    <th>Entrega</th>
                    <th>Café</th>
                    <th>Leite</th>
                    <th>Massa</th>
                  </tr>
                </thead>
                <tbody>
                  {fornecedores.map((f) => (
                    <tr key={f.nome}>
                      <td><strong>{f.nome}</strong></td>
                      <td>{f.qualidade}/5</td>
                      <td>
                        {f.prazoDeEntrega === 0
                          ? "Imediata"
                          : `${f.prazoDeEntrega} dia(s)`}
                      </td>
                      <td>{formatarReais(f.precos.cafe ?? 0)}</td>
                      <td>{formatarReais(f.precos.leite ?? 0)}</td>
                      <td>{formatarReais(f.precos.massa ?? 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="estoque-bloco">
            <h3>Pedidos em trânsito</h3>
            {pedidos.length === 0 ? (
              <p>Nenhum pedido a caminho no momento.</p>
            ) : (
              <div className="estoque-tabela-wrap">
                <table className="estoque-tabela">
                  <thead>
                    <tr>
                      <th>Fornecedor</th>
                      <th>Ingrediente</th>
                      <th>Quantidade</th>
                      <th>Custo unitário</th>
                      <th>Qualidade</th>
                      <th>Chega em</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedidos.map((pedido, indice) => (
                      <tr key={indice}>
                        <td>{pedido.fornecedorNome}</td>
                        <td>{nomeIngrediente(pedido.ingrediente)}</td>
                        <td>{pedido.quantidade} un.</td>
                        <td>{formatarReais(pedido.custoUnitario)}</td>
                        <td>{pedido.qualidade}/5</td>
                        <td>{pedido.diasRestantes} dia(s)</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="estoque-bloco">
            <h3>Lotes em estoque</h3>
            {estoque.lotes.length === 0 ? (
              <p>O estoque está vazio.</p>
            ) : (
              <div className="estoque-tabela-wrap">
                <table className="estoque-tabela">
                  <thead>
                    <tr>
                      <th>Ingrediente</th>
                      <th>Quantidade</th>
                      <th>Qualidade</th>
                      <th>Custo unitário</th>
                      <th>Validade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {estoque.lotes.map((lote, indice) => {
                      const { percentual, nivel } = barraValidade(
                        lote.ingrediente,
                        lote.diasParaVencer
                      );
                      return (
                        <tr key={indice}>
                          <td>{nomeIngrediente(lote.ingrediente)}</td>
                          <td>{lote.quantidade} un.</td>
                          <td>{lote.qualidade}/5</td>
                          <td>{formatarReais(lote.custoUnitario)}</td>
                          <td>
                            <div className="validade-celula">
                              <span>{lote.diasParaVencer} dia(s)</span>
                              <div
                                className="validade-barra"
                                role="progressbar"
                                aria-valuenow={percentual}
                                aria-valuemin={0}
                                aria-valuemax={100}
                              >
                                <div
                                  className={`validade-preenchimento ${nivel}`}
                                  style={{ width: `${percentual}%` }}
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}