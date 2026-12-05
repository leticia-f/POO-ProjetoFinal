listarPartidas: () => request("/partidas"),
salvarPartida: () => post("/partidas"),
carregarPartida: (id) => post(`/partidas/${encodeURIComponent(id)}/carregamentos`),

import { useEffect, useState } from "react";
import { api } from "../api.js";

export function Partidas({ atualizar, onErro }) {
  const [partidas, setPartidas] = useState([]);
  const [carregando, setCarregando] = useState(false);

  async function carregarLista() {
    try {
      const lista = await api.listarPartidas();
      setPartidas(lista);
    } catch (err) {
      if (onErro) {
        onErro(err.message ?? "Erro ao listar partidas salvas.");
      }
    }
  }

  useEffect(() => {
    carregarLista();
  }, []);

  async function handleSalvar() {
    setCarregando(true);
    try {
      await api.salvarPartida();
      await carregarLista();
      await atualizar();
    } catch (err) {
      if (onErro) {
        onErro(err.message ?? "Erro ao salvar partida.");
      }
    } finally {
      setCarregando(false);
    }
  }

  async function handleCarregar(id) {
    setCarregando(true);
    try {
      await api.carregarPartida(id);
      await atualizar();
    } catch (err) {
      if (onErro) {
        onErro(err.message ?? "Erro ao carregar partida.");
      }
    } finally {
      setCarregando(false);
    }
  }

  return (
    <section className="partidas">
      <header className="partidas-cabecalho">
        <h2>Partidas salvas</h2>
        <button type="button" onClick={handleSalvar} disabled={carregando}>
          {carregando ? "Salvando..." : "Salvar partida atual"}
        </button>
      </header>

      {partidas.length === 0 ? (
        <p>Nenhuma partida salva ainda.</p>
      ) : (
        <ul className="lista-partidas">
          {partidas.map((id) => (
            <li key={id} className="cartao item-partida">
              <span>Partida #{id}</span>
              <button
                type="button"
                onClick={() => handleCarregar(id)}
                disabled={carregando}
              >
                Carregar
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}