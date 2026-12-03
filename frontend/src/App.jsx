import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  getImpressoras,
  createImpressora,
  updateImpressora,
  deleteImpressora,
  getSolicitacoes,
  createSolicitacao,
  updateSolicitacao,
  deleteSolicitacao,
  uploadStl,
  getDownloadStlUrl,
} from "./api";
import "./App.css";

const CORES_SITUACAO = {
  pendente: "#f59e0b",
  imprimindo: "#3b82f6",
  concluída: "#10b981",
};

export default function App() {
  const [impressoras, setImpressoras] = useState([]);
  const [solicitacoes, setSolicitacoes] = useState([]);
  const [impressoraSelecionada, setImpressoraSelecionada] = useState(null);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  // Estado formulário Impressora
  const [editImpId, setEditImpId] = useState(null);
  const [impForm, setImpForm] = useState({
    nome: "",
    modelo: "",
    material: "PLA",
    ativa: true,
  });

  // Estado formulário Solicitação
  const [editSolId, setEditSolId] = useState(null);
  const [solForm, setSolForm] = useState({
    solicitante: "",
    descricao_peca: "",
    data_pedido: new Date().toISOString().split("T")[0],
    situacao: "pendente",
    impressora_id: "",
  });
  const [arquivoStl, setArquivoStl] = useState(null);

  const carregarDados = async () => {
    try {
      const [imps, sols] = await Promise.all([getImpressoras(), getSolicitacoes()]);
      setImpressoras(imps);
      setSolicitacoes(sols);
      if (imps.length > 0 && !solForm.impressora_id) {
        setSolForm((prev) => ({ ...prev, impressora_id: imps[0].id }));
      }
    } catch (e) {
      setErro(e.message);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const notificar = (msg, isErro = false) => {
    if (isErro) {
      setErro(msg);
      setSucesso("");
    } else {
      setSucesso(msg);
      setErro("");
    }
    setTimeout(() => {
      setErro("");
      setSucesso("");
    }, 4000);
  };

  // Handlers Impressora 
  const handleSalvarImpressora = async (e) => {
    e.preventDefault();
    try {
      if (editImpId) {
        await updateImpressora(editImpId, impForm);
        notificar("Impressora atualizada com sucesso!");
      } else {
        await createImpressora(impForm);
        notificar("Impressora cadastrada com sucesso!");
      }
      setEditImpId(null);
      setImpForm({ nome: "", modelo: "", material: "PLA", ativa: true });
      carregarDados();
    } catch (e) {
      notificar(e.message, true);
    }
  };

  const handleEditarImpressora = (imp) => {
    setEditImpId(imp.id);
    setImpForm({
      nome: imp.nome,
      modelo: imp.modelo,
      material: imp.material,
      ativa: imp.ativa,
    });
  };

  const handleExcluirImpressora = async (id) => {
    if (!window.confirm("Deseja excluir esta impressora e todas as suas solicitações?")) return;
    try {
      await deleteImpressora(id);
      if (impressoraSelecionada === id) setImpressoraSelecionada(null);
      notificar("Impressora removida.");
      carregarDados();
    } catch (e) {
      notificar(e.message, true);
    }
  };

  // Handlers Solicitação 
  const handleSalvarSolicitacao = async (e) => {
    e.preventDefault();
    if (!solForm.impressora_id) {
      notificar("Cadastre e selecione uma impressora primeiro.", true);
      return;
    }
    try {
      const payload = {
        ...solForm,
        impressora_id: Number(solForm.impressora_id),
      };
      let solSalva;
      if (editSolId) {
        solSalva = await updateSolicitacao(editSolId, payload);
        notificar("Solicitação atualizada!");
      } else {
        solSalva = await createSolicitacao(payload);
        notificar("Solicitação criada!");
      }

      if (arquivoStl && solSalva?.id) {
        await uploadStl(solSalva.id, arquivoStl);
        notificar("Solicitação e arquivo STL salvos com sucesso!");
      }

      setEditSolId(null);
      setArquivoStl(null);
      setSolForm({
        solicitante: "",
        descricao_peca: "",
        data_pedido: new Date().toISOString().split("T")[0],
        situacao: "pendente",
        impressora_id: impressoras[0]?.id || "",
      });
      carregarDados();
    } catch (e) {
      notificar(e.message, true);
    }
  };

  const handleEditarSolicitacao = (sol) => {
    setEditSolId(sol.id);
    setSolForm({
      solicitante: sol.solicitante,
      descricao_peca: sol.descricao_peca,
      data_pedido: sol.data_pedido,
      situacao: sol.situacao,
      impressora_id: sol.impressora_id,
    });
  };

  const handleExcluirSolicitacao = async (id) => {
    if (!window.confirm("Excluir esta solicitação de impressão?")) return;
    try {
      await deleteSolicitacao(id);
      notificar("Solicitação excluída.");
      carregarDados();
    } catch (e) {
      notificar(e.message, true);
    }
  };

  const handleUploadDireto = async (solicitacaoId, file) => {
    if (!file) return;
    try {
      await uploadStl(solicitacaoId, file);
      notificar("Arquivo STL enviado com sucesso!");
      carregarDados();
    } catch (e) {
      notificar(e.message, true);
    }
  };

  // Dados filtrados e dados do gráfico 
  const solicitacoesFiltradas = impressoraSelecionada
    ? solicitacoes.filter((s) => s.impressora_id === impressoraSelecionada)
    : solicitacoes;

  const dadosGrafico = [
    {
      situacao: "pendente",
      label: "Pendente",
      quantidade: solicitacoes.filter((s) => s.situacao === "pendente").length,
    },
    {
      situacao: "imprimindo",
      label: "Imprimindo",
      quantidade: solicitacoes.filter((s) => s.situacao === "imprimindo").length,
    },
    {
      situacao: "concluída",
      label: "Concluída",
      quantidade: solicitacoes.filter((s) => s.situacao === "concluída").length,
    },
  ];

  const getNomeImpressora = (id) =>
    impressoras.find((i) => i.id === id)?.nome || `ID #${id}`;

  return (
    <div className="container">
      <header className="header">
        <h1>Gerenciamento de Impressões 3D</h1>
        <p>Controle de Impressoras e Solicitações de Peças</p>
      </header>

      {erro && <div className="alert alert-error">{erro}</div>}
      {sucesso && <div className="alert alert-success">{sucesso}</div>}

      {/* SEÇÃO 1: IMPRESSORAS E GRÁFICO */}
      <div className="grid-top">
        <section className="card">
          <h2>{editImpId ? "Editar Impressora" : "Cadastrar Impressora"}</h2>
          <form onSubmit={handleSalvarImpressora} className="form-grid">
            <input
              type="text"
              placeholder="Nome (ex: Ender 3 - Lab 1)"
              value={impForm.nome}
              onChange={(e) => setImpForm({ ...impForm, nome: e.target.value })}
              required
            />
            <input
              type="text"
              placeholder="Modelo (ex: Creality Ender 3 V2)"
              value={impForm.modelo}
              onChange={(e) => setImpForm({ ...impForm, modelo: e.target.value })}
              required
            />
            <input
              type="text"
              placeholder="Material (ex: PLA, PETG, ABS)"
              value={impForm.material}
              onChange={(e) => setImpForm({ ...impForm, material: e.target.value })}
              required
            />
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={impForm.ativa}
                onChange={(e) => setImpForm({ ...impForm, ativa: e.target.checked })}
              />
              Impressora Ativa
            </label>
            <div className="btn-group">
              <button type="submit" className="btn-primary">
                {editImpId ? "Atualizar" : "Adicionar"}
              </button>
              {editImpId && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setEditImpId(null);
                    setImpForm({ nome: "", modelo: "", material: "PLA", ativa: true });
                  }}
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="card">
          <h2>Solicitações por Situação</h2>
          <div style={{ width: "100%", height: 220 }}>
            <ResponsiveContainer>
              <BarChart data={dadosGrafico}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" interval={0} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="quantidade" name="Solicitações" radius={[6, 6, 0, 0]}>
                  {dadosGrafico.map((entry) => (
                    <Cell key={entry.situacao} fill={CORES_SITUACAO[entry.situacao]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* LISTA DE IMPRESSORAS */}
      <section className="card">
        <div className="section-header">
          <h2>Impressoras Cadastradas ({impressoras.length})</h2>
          {impressoraSelecionada && (
            <button className="btn-secondary" onClick={() => setImpressoraSelecionada(null)}>
              Mostrar todas as solicitações
            </button>
          )}
        </div>
        {impressoras.length === 0 ? (
          <p className="empty">Nenhuma impressora cadastrada.</p>
        ) : (
          <div className="printer-list">
            {impressoras.map((imp) => (
              <div
                key={imp.id}
                className={`printer-card ${
                  impressoraSelecionada === imp.id ? "selected" : ""
                }`}
                onClick={() =>
                  setImpressoraSelecionada(impressoraSelecionada === imp.id ? null : imp.id)
                }
              >
                <div className="printer-top">
                  <strong>{imp.nome}</strong>
                  <span className={`badge ${imp.ativa ? "badge-green" : "badge-red"}`}>
                    {imp.ativa ? "Ativa" : "Inativa"}
                  </span>
                </div>
                <p>Modelo: {imp.modelo}</p>
                <p>Material: {imp.material}</p>
                <div className="card-actions" onClick={(e) => e.stopPropagation()}>
                  <button className="btn-small" onClick={() => handleEditarImpressora(imp)}>
                    Editar
                  </button>
                  <button
                    className="btn-small btn-danger"
                    onClick={() => handleExcluirImpressora(imp.id)}
                  >
                    Excluir
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SEÇÃO 2: SOLICITAÇÕES DE IMPRESSÃO */}
      <section className="card">
        <h2>{editSolId ? "Editar Solicitação" : "Nova Solicitação de Impressão"}</h2>
        <form onSubmit={handleSalvarSolicitacao} className="form-solicitacao">
          <input
            type="text"
            placeholder="Nome do Solicitante"
            value={solForm.solicitante}
            onChange={(e) => setSolForm({ ...solForm, solicitante: e.target.value })}
            required
          />
          <input
            type="text"
            placeholder="Descrição da Peça"
            value={solForm.descricao_peca}
            onChange={(e) => setSolForm({ ...solForm, descricao_peca: e.target.value })}
            required
          />
          <input
            type="date"
            value={solForm.data_pedido}
            onChange={(e) => setSolForm({ ...solForm, data_pedido: e.target.value })}
            required
          />
          <select
            value={solForm.situacao}
            onChange={(e) => setSolForm({ ...solForm, situacao: e.target.value })}
          >
            <option value="pendente">Pendente</option>
            <option value="imprimindo">Imprimindo</option>
            <option value="concluída">Concluída</option>
          </select>
          <select
            value={solForm.impressora_id}
            onChange={(e) => setSolForm({ ...solForm, impressora_id: e.target.value })}
            required
          >
            <option value="">Selecione uma impressora...</option>
            {impressoras.map((imp) => (
              <option key={imp.id} value={imp.id}>
                {imp.nome} ({imp.material})
              </option>
            ))}
          </select>
          <div className="file-input-wrapper">
            <label>Arquivo .STL (opcional): </label>
            <input
              type="file"
              accept=".stl"
              onChange={(e) => setArquivoStl(e.target.files[0] || null)}
            />
          </div>
          <div className="btn-group">
            <button type="submit" className="btn-primary">
              {editSolId ? "Atualizar Solicitação" : "Cadastrar Solicitação"}
            </button>
            {editSolId && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setEditSolId(null);
                  setArquivoStl(null);
                }}
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </section>

      {/* TABELA DE SOLICITAÇÕES */}
      <section className="card">
        <h2>
          Solicitações de Impressão{" "}
          {impressoraSelecionada
            ? `(Filtrado: ${getNomeImpressora(impressoraSelecionada)})`
            : "(Todas)"}
        </h2>
        {solicitacoesFiltradas.length === 0 ? (
          <p className="empty">Nenhuma solicitação encontrada.</p>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Solicitante</th>
                  <th>Peça</th>
                  <th>Impressora</th>
                  <th>Data</th>
                  <th>Situação</th>
                  <th>Arquivo STL</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {solicitacoesFiltradas.map((sol) => (
                  <tr key={sol.id}>
                    <td>#{sol.id}</td>
                    <td>{sol.solicitante}</td>
                    <td>{sol.descricao_peca}</td>
                    <td>{getNomeImpressora(sol.impressora_id)}</td>
                    <td>{sol.data_pedido}</td>
                    <td>
                      <span className={`status status-${sol.situacao}`}>{sol.situacao}</span>
                    </td>
                    <td>
                      <div className="stl-actions">
                        {sol.arquivo_stl ? (
                          <a
                            href={getDownloadStlUrl(sol.id)}
                            className="btn-link"
                            download
                          >
                            Baixar .STL
                          </a>
                        ) : (
                          <span className="muted">Sem arquivo</span>
                        )}
                        <label className="upload-label">
                          Enviar STL
                          <input
                            type="file"
                            accept=".stl"
                            hidden
                            onChange={(e) =>
                              handleUploadDireto(sol.id, e.target.files[0])
                            }
                          />
                        </label>
                      </div>
                    </td>
                    <td>
                      <div className="card-actions">
                        <button
                          className="btn-small"
                          onClick={() => handleEditarSolicitacao(sol)}
                        >
                          Editar
                        </button>
                        <button
                          className="btn-small btn-danger"
                          onClick={() => handleExcluirSolicitacao(sol.id)}
                        >
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}