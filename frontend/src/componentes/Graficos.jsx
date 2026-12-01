import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api.js";
import { formatarReais } from "../formatar.js";
import "./Graficos.css";

function normalizarRelatorios(relatorios) {
  if (!Array.isArray(relatorios)) {
    throw new Error("A API deve devolver uma lista de relatórios.");
  }
  return [...relatorios]
    .map((relatorio) => ({
      dia: Number(relatorio.dia),
      caixaFinal: Number(relatorio.caixaFinal ?? 0),
      atendidos: Number(relatorio.clientesAtendidos ?? 0),
      perdidos: Number(relatorio.perdidosPorPreco ?? 0) +
        Number(relatorio.perdidosPorEstoque ?? 0) +
        Number(relatorio.perdidosPorAtendimento ?? 0),
    }))
    .sort((a, b) => a.dia - b.dia);
}

export function Graficos() {
  const [relatorios, setRelatorios] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const atualizar = useCallback(async () => {
    setCarregando(true);
    setErro("");
    try {
      const resposta = await api.relatorios();
      setRelatorios(normalizarRelatorios(resposta));
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível carregar os gráficos.");
    } finally {
      setCarregando(false);
    }
  }, []);

  // Ao voltar à aba Gráficos, o componente é montado novamente e consulta a API.
  // Assim, os relatórios de um dia recém-avançado aparecem automaticamente.
  useEffect(() => {
    void atualizar();
  }, [atualizar]);

  const dados = useMemo(() => relatorios, [relatorios]);

  return (
    <div className="graficos-pessoa-b">
      <div className="graficos-topo">
        <p>Acompanhe o caixa e o atendimento da cafeteria a cada dia.</p>
        <button type="button" disabled={carregando} onClick={atualizar}>
          {carregando ? "Atualizando..." : "Atualizar gráficos"}
        </button>
      </div>

      {erro && <p className="graficos-erro" role="alert">{erro}</p>}
      {carregando && dados.length === 0 && <p role="status">Carregando relatórios...</p>}
      {!carregando && dados.length === 0 && !erro && (
        <p className="graficos-vazio">Ainda não existem relatórios. Avance um dia no Painel para gerar os primeiros gráficos.</p>
      )}

      {dados.length > 0 && (
        <div className="graficos-grade">
          <section className="graficos-cartao" aria-label="Evolução do caixa">
            <h3>Caixa ao longo dos dias</h3>
            <p>Valores em reais (R$).</p>
            <div className="graficos-area">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dados} margin={{ top: 12, right: 18, left: 12, bottom: 12 }}>
                  <CartesianGrid strokeDasharray="3 5" stroke="#e9ded1" />
                  <XAxis dataKey="dia" tickLine={false} axisLine={false} />
                  <YAxis tickFormatter={(v) => `R$ ${Math.round(v / 100)}`} width={90} />
                  <Tooltip formatter={(v) => [formatarReais(v), "Caixa final"]} labelFormatter={(d) => `Dia ${d}`} />
                  <Line type="monotone" dataKey="caixaFinal" name="Caixa final" stroke="#71513a" strokeWidth={3} dot={{ r: 4 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="graficos-cartao" aria-label="Clientes atendidos e perdidos">
            <h3>Atendimentos por dia</h3>
            <p>Clientes atendidos comparados aos perdidos.</p>
            <div className="graficos-area">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dados} margin={{ top: 12, right: 18, left: 0, bottom: 12 }}>
                  <CartesianGrid strokeDasharray="3 5" stroke="#e9ded1" />
                  <XAxis dataKey="dia" tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} />
                  <Tooltip labelFormatter={(d) => `Dia ${d}`} />
                  <Legend />
                  <Bar dataKey="atendidos" name="Atendidos" fill="#547e5c" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="perdidos" name="Perdidos" fill="#b86e5a" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
