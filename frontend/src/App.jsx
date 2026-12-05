import { useState, useRef, useEffect } from "react";
import { Equipe } from "./componentes/Equipe.jsx";
import { EventosAtivos } from "./componentes/EventosAtivos.jsx";
import { Cardapio } from "./componentes/Cardapio.jsx";
import { Graficos } from "./componentes/Graficos.jsx";

// Na semana 2, cada pessoa substituirá o conteúdo provisório pela sua tela.
const abas = [
  { nome: "Painel", componente: <p>O painel do dia será implementado pela Pessoa C.</p> },
  { nome: "Estoque", componente: <p>O estoque será implementado pela Pessoa A.</p> },
  { nome: "Cardápio", componente: <Cardapio /> },
  { nome: "Equipe", componente: <Equipe /> },
  { nome: "Partidas", componente: <p>Salvar e carregar partidas: semana 3.</p> },
  { nome: "Gráficos", componente: <Graficos /> },
];

export default function App() {
  const [abaAtiva, definirAbaAtiva] = useState(0);
  const audioRef = useRef(null);
const [musicaLigada, definirMusicaLigada] = useState(false);

useEffect(() => {
  if (audioRef.current) {
    audioRef.current.volume = 0.25;
  }
}, []);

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
  return (
    <div className="aplicacao">
      <header className="cabecalho">
        <span className="marca">☕ Café Tycoon</span>
        <span className="subtitulo">Simulador de cafeteria</span>
        <button
    type="button"
    onClick={alternarMusica}
    aria-pressed={musicaLigada}
  >
    {musicaLigada ? "🔊 Música ligada" : "🔇 Música desligada"}
  </button>

  <audio
    ref={audioRef}
    src="/audio/cafe_tycoon_loop.wav"
    loop
    preload="auto"
  />
      </header>
      <main className="conteudo">
        <EventosAtivos versao={abaAtiva} />
        <div className="apresentacao">
          <p className="etiqueta">Projeto de Programação Orientada a Objetos</p>
          <h1>Gerencie sua cafeteria</h1>
          <p>Compre ingredientes, ajuste preços e faça seu negócio crescer.</p>
        </div>
        <nav className="abas" aria-label="Navegação do jogo">
          {abas.map((aba, indice) => (
            <button
              key={aba.nome}
              type="button"
              className={abaAtiva === indice ? "ativa" : ""}
              aria-current={abaAtiva === indice ? "page" : undefined}
              onClick={() => definirAbaAtiva(indice)}
            >
              {aba.nome}
            </button>
          ))}
        </nav>
        <section className="painel" aria-live="polite">
          <h2>{abas[abaAtiva].nome}</h2>
          {abas[abaAtiva].componente}
        </section>
      </main>
    </div>
  );
}
