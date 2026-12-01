import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { formatarReais } from "../formatar.js";
import "./Cardapio.css";

const inicial = { nome: "", preco: "", cafe: "0", leite: "0", massa: "0" };

function centavos(valor) {
  // A pessoa digita o valor em reais. A API recebe somente centavos inteiros.
  const numero = Number(String(valor).trim().replace(",", "."));
  if (!Number.isFinite(numero) || numero <= 0 ||
    Math.abs(numero * 100 - Math.round(numero * 100)) > 1e-6) {
    throw new Error("Informe um preço positivo com no máximo duas casas decimais.");
  }
  return Math.round(numero * 100);
}

function receitaNova(formulario) {
  const receita = {};
  for (const ingrediente of ["cafe", "leite", "massa"]) {
    const quantidade = Number(formulario[ingrediente]);
    if (!Number.isSafeInteger(quantidade) || quantidade < 0) {
      throw new Error("As quantidades devem ser números inteiros não negativos.");
    }
    if (quantidade > 0) receita[ingrediente] = quantidade;
  }
  if (!Object.keys(receita).length) {
    throw new Error("Escolha ao menos um ingrediente para a receita.");
  }
  return receita;
}

export function Cardapio() {
  const [produtos, setProdutos] = useState([]);
  const [precos, setPrecos] = useState({});
  const [formulario, setFormulario] = useState(inicial);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const atualizar = useCallback(async () => {
    const lista = await api.produtos();
    setProdutos(lista);
    setPrecos(Object.fromEntries(lista.map((p) => [p.nome, (p.preco / 100).toFixed(2)])));
  }, []);

  useEffect(() => {
    let ativo = true;
    api.produtos().then((lista) => {
      if (!ativo) return;
      setProdutos(lista);
      setPrecos(Object.fromEntries(lista.map((p) => [p.nome, (p.preco / 100).toFixed(2)])));
    }).catch((e) => { if (ativo) setErro(e.message); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, []);

  async function alterarPreco(nome) {
    setErro(""); setSucesso(""); setSalvando(true);
    try {
      await api.alterarPreco(nome, centavos(precos[nome]));
      await atualizar();
      setSucesso(`Preço de ${nome} atualizado!`);
    } catch (e) { setErro(e.message); }
    finally { setSalvando(false); }
  }

  async function criarProduto(evento) {
    evento.preventDefault();
    setErro(""); setSucesso(""); setSalvando(true);
    try {
      await api.criarProduto({
        nome: formulario.nome.trim(),
        preco: centavos(formulario.preco),
        receita: receitaNova(formulario),
      });
      await atualizar();
      setFormulario(inicial);
      setSucesso("Produto adicionado ao cardápio!");
    } catch (e) { setErro(e.message); }
    finally { setSalvando(false); }
  }

  return (
    <div className="cardapio-jogo">
      <p>Gerencie seus produtos, preços e receitas. Custos são calculados pelo estoque.</p>
      {erro && <p className="cardapio-mensagem erro" role="alert">{erro}</p>}
      {sucesso && <p className="cardapio-mensagem sucesso" role="status">{sucesso}</p>}
      {carregando ? <p>Carregando cardápio...</p> : (
        <div className="cardapio-lista">
          {produtos.length === 0 && <p>Seu cardápio ainda está vazio.</p>}
          {produtos.map((produto) => (
            <article className="cardapio-produto" key={produto.nome}>
              <div className="cardapio-cabecalho">
                <h3>{produto.nome}</h3><strong>{formatarReais(produto.preco)}</strong>
              </div>
              <p className="cardapio-receita">Receita: {Object.entries(produto.receita).map(([item, quantidade]) => `${quantidade} ${item}`).join(" · ")}</p>
              <div className="cardapio-metricas">
                <span>Custo estimado: <b>{produto.custoEstimado == null ? "Indisponível (sem estoque)" : formatarReais(produto.custoEstimado)}</b></span>
                <span>Margem: <b className={produto.margem == null ? "" : produto.margem >= 0 ? "margem-positiva" : "margem-negativa"}>{produto.margem == null ? "Indisponível" : formatarReais(produto.margem)}</b></span>
              </div>
              <div className="cardapio-alterar">
                <label htmlFor={`preco-${produto.nome}`}>Novo preço (R$)</label>
                <input id={`preco-${produto.nome}`} type="text" inputMode="decimal" value={precos[produto.nome] ?? ""} onChange={(e) => setPrecos({ ...precos, [produto.nome]: e.target.value })} />
                <button disabled={salvando} type="button" onClick={() => alterarPreco(produto.nome)}>Salvar preço</button>
              </div>
            </article>
          ))}
        </div>
      )}
      <form className="cardapio-novo" onSubmit={criarProduto}>
        <h3>Adicionar produto</h3>
        <div className="cardapio-formlinha">
          <label>Nome<input required value={formulario.nome} onChange={(e) => setFormulario({ ...formulario, nome: e.target.value })} /></label>
          <label>Preço (R$)<input required inputMode="decimal" placeholder="8,50" value={formulario.preco} onChange={(e) => setFormulario({ ...formulario, preco: e.target.value })} /></label>
        </div>
        <p>Quantidades de doses por unidade:</p>
        <div className="cardapio-formlinha">
          {[["cafe", "Café"], ["leite", "Leite"], ["massa", "Massa"]].map(([id, nome]) => (
            <label key={id}>{nome}<input type="number" min="0" step="1" required value={formulario[id]} onChange={(e) => setFormulario({ ...formulario, [id]: e.target.value })} /></label>
          ))}
        </div>
        <button disabled={salvando} type="submit">{salvando ? "Salvando..." : "Adicionar ao cardápio"}</button>
      </form>
    </div>
  );
}
