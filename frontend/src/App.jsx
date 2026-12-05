import { useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import { Cardapio } from "./componentes/Cardapio.jsx";
import { Equipe } from "./componentes/Equipe.jsx";
import { Estoque } from "./componentes/Estoque.jsx";
import { EventosAtivos } from "./componentes/EventosAtivos.jsx";
import { FimDeJogo } from "./componentes/FimDeJogo.jsx";
import { Graficos } from "./componentes/Graficos.jsx";
import { Painel } from "./componentes/Painel.jsx";
import { Partidas } from "./componentes/Partidas.jsx";

const nomesDasAbas = ["Painel", "Estoque", "Cardápio", "Equipe", "Partidas", "Gráficos"];

export default function App() {
  const [abaAtiva, definirAbaAtiva] = useState(0);
  const [cafeteria, definirCafeteria] = useState(null);
  const [relatorios, definirRelatorios] = useState([]);
  const [erro, definirErro] = useState("");

  const audioRef = useRef(null);
  const [musicaLigada, definirMusicaLigada] = useState(false);

  // busca de novo o estado do jogo (caixa, dia, situação...) e os relatórios
  async function atualizar() {
    try {
      const [estado, lista] = await Promise.all([api.cafeteria(), api.relatorios()]);
      definirCafeteria(estado);
      definirRelatorios(lista);
      definirErro("");
    } catch (e) {
      definirErro(e.message);
    }
  }

  useEffect(() => {atualizar()}, []);
  useEffect(() => {if (audioRef.current) audioRef.current.volume = 0.25}, []);

  async function alternarMusica() {
    const audio = audioRef.current;
    if (!audio) return;

    if (musicaLigada) {
      audio.pause();
      definirMusicaLigada(false);
    } else {
      try {
        await audio.play();
        definirMusicaLigada(true);
      } catch (erro) {
        console.error("Não foi possível iniciar a música:", erro);
      }
    }
  }

  function trocarAba(indice) {
    definirAbaAtiva(indice);
    atualizar();
  }

  const telas = [
    <Painel cafeteria={cafeteria} relatorios={relatorios} atualizar={atualizar} onErro={definirErro} />,
    <Estoque />,
    <Cardapio />,
    <Equipe />,
    <Partidas atualizar={atualizar} onErro={definirErro} />,
    <Graficos />,
  ];

  return (
    <div className="aplicacao">
      <header className="cabecalho">
        <span className="marca">☕ Café Tycoon</span>
        <span className="subtitulo">Simulador de cafeteria</span>
        <button type="button" className="botao-musica" onClick={alternarMusica} aria-pressed={musicaLigada}>
          {musicaLigada ? "🔊 Música ligada" : "🔇 Música desligada"}
        </button>
        <audio ref={audioRef} src="/audio/cafe_tycoon_loop.wav" loop preload="auto" />
      </header>
      <main className="conteudo">
        <EventosAtivos versao={abaAtiva} />
        <div className="apresentacao">
          <h1>Gerencie sua cafeteria</h1>
          <p>Compre ingredientes, ajuste preços e faça seu negócio crescer.</p>
        </div>
        <nav className="abas" aria-label="Navegação do jogo">
          {nomesDasAbas.map((nome, indice) => (
            <button
              key={nome}
              type="button"
              className={abaAtiva === indice ? "ativa" : ""}
              aria-current={abaAtiva === indice ? "page" : undefined}
              onClick={() => trocarAba(indice)}
            >
              {nome}
            </button>
          ))}
        </nav>
        <section className="painel" aria-live="polite">
          <h2>{nomesDasAbas[abaAtiva]}</h2>
          {erro && <p className="erro-global" role="alert">{erro}</p>}
          {telas[abaAtiva]}
        </section>
      </main>
      {cafeteria && (<FimDeJogo situacao={cafeteria.situacao} diasJogados={cafeteria.dia - 1}
          caixa={cafeteria.caixa} reputacao={cafeteria.reputacao}
          aoContinuar={async () => {await api.continuar(); await atualizar()}}
          aoRecomecar={async () => {await api.reiniciar(); await atualizar()}} />
      )}
    </div>
  );
}