import React, { useEffect, useState } from 'react';
import ResponsiveLayout from '../Layout/ResponsiveLayout';
import '../GlobalLayout.css';

const SENHA_RESET = '202030';

// Status em que o campo de valor deve ser exibido e salvo
const STATUS_COM_VALOR_CASA = ['metade'];
const STATUS_COM_VALOR_UBER = ['sim', 'metade'];

const Taxa = () => {
  const [taxas, setTaxas] = useState([]);
  const [nome, setNome] = useState('');
  const [pagouCasa, setPagouCasa] = useState('nao');
  const [pagouCasaValor, setPagouCasaValor] = useState('');
  const [deveUber, setDeveUber] = useState('nao');
  const [deveUberValor, setDeveUberValor] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [resetModal, setResetModal] = useState(false);
  const [senhaInput, setSenhaInput] = useState('');
  const [senhaErro, setSenhaErro] = useState('');

  const userId = localStorage.getItem('userId');

  // Base da API configurável por env, com fallback para localhost
  // Protege contra apontar acidentalmente para a porta do frontend (3001)
  const API = (() => {
    const base = process.env.REACT_APP_API_BASE_URL || 'http://localhost:3000';
    try {
      const u = new URL(base);
      if (u.port === '3001') return 'http://localhost:3000/api/taxas';
      return `${base}/api/taxas`;
    } catch {
      return 'http://localhost:3000/api/taxas';
    }
  })();

  const carregar = async () => {
    if (!userId) {
      setCarregando(false);
      return;
    }

    setCarregando(true);
    try {
      const res = await fetch(`${API}/${encodeURIComponent(userId)}`);
      const data = await res.json();
      setTaxas(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Erro ao carregar cards:', err);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, [API, userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const adicionar = async () => {
    if (!nome.trim()) {
      alert('Informe o nome.');
      return;
    }

    if (!userId) {
      alert('Sessão não encontrada. Faça logout e login novamente.');
      return;
    }

    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: nome.trim(),
          pagouCasa,
          pagouCasaValor: STATUS_COM_VALOR_CASA.includes(pagouCasa) ? Number(pagouCasaValor) || 0 : null,
          deveUber,
          deveUberValor: STATUS_COM_VALOR_UBER.includes(deveUber) ? Number(deveUberValor) || 0 : null,
          userId
        })
      });

      if (!res.ok) {
        const erro = await res.json().catch(() => ({}));
        throw new Error(erro.error || `Erro ${res.status}`);
      }

      const nova = await res.json();
      setTaxas([nova, ...taxas]);
      setNome('');
      setPagouCasa('nao');
      setPagouCasaValor('');
      setDeveUber('nao');
      setDeveUberValor('');
    } catch (err) {
      console.error('Erro ao adicionar card:', err);
      alert(`Erro ao adicionar card: ${err.message}`);
    }
  };

  const atualizarCampo = async (card, dados) => {
    setTaxas((prev) => prev.map((t) => (t.id === card.id ? { ...t, ...dados } : t)));

    try {
      const res = await fetch(`${API}/${card.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados)
      });

      if (!res.ok) throw new Error(`Erro ${res.status}`);
    } catch (err) {
      console.error('Erro ao atualizar card:', err);
      setTaxas((prev) => prev.map((t) => (t.id === card.id ? card : t)));
    }
  };

  const excluir = async (card) => {
    if (!window.confirm(`Remover o card de "${card.nome}"?`)) return;

    try {
      await fetch(`${API}/${card.id}`, { method: 'DELETE' });
      setTaxas(taxas.filter(t => t.id !== card.id));
    } catch (err) {
      console.error('Erro ao remover card:', err);
    }
  };

  const abrirReset = () => {
    setSenhaInput('');
    setSenhaErro('');
    setResetModal(true);
  };

  const confirmarReset = async () => {
    if (senhaInput !== SENHA_RESET) {
      setSenhaErro('Senha incorreta. Tente novamente.');
      setSenhaInput('');
      return;
    }

    try {
      await fetch(`${API}/reset/${encodeURIComponent(userId)}`, { method: 'DELETE' });
      setTaxas([]);
      setResetModal(false);
      setSenhaInput('');
      setSenhaErro('');
    } catch (err) {
      console.error('Erro ao resetar cards:', err);
      alert('Erro ao resetar cards.');
    }
  };

  // Caixas de decisão: não / sim / pagou metade (com valor)
  const OPCOES_STATUS = [
    { chave: 'nao', texto: 'Não', cor: '#ff5c5c', fundo: 'rgba(255, 92, 92, 0.12)' },
    { chave: 'sim', texto: 'Sim', cor: '#00ff00', fundo: 'rgba(0, 255, 0, 0.12)' },
    { chave: 'metade', texto: 'Pagou metade', cor: '#ffb300', fundo: 'rgba(255, 179, 0, 0.12)' }
  ];

  // Seletor de status com campo de valor opcional
  const EscolhaStatus = ({
    valor,
    onChange,
    valorMetade,
    onChangeValorMetade,
    onBlurValorMetade,
    mostrarInputPara = ['metade'],
    placeholderInput = 'Valor'
  }) => {
    const opcaoAtual = OPCOES_STATUS.find((o) => o.chave === valor);
    const corInput = opcaoAtual?.cor || '#ffb300';

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {OPCOES_STATUS.map((op) => {
            const selecionado = valor === op.chave;

            return (
              <button
                key={op.chave}
                type="button"
                onClick={() => onChange(op.chave)}
                style={{
                  flex: '1 1 110px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: `2px solid ${selecionado ? op.cor : '#444'}`,
                  backgroundColor: selecionado ? op.fundo : 'transparent',
                  color: selecionado ? op.cor : '#aaa',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  fontSize: 14,
                  textAlign: 'left',
                  transition: 'all 0.3s ease'
                }}
              >
                <span
                  style={{
                    width: 20,
                    height: 20,
                    flexShrink: 0,
                    borderRadius: 4,
                    border: `2px solid ${selecionado ? op.cor : '#555'}`,
                    backgroundColor: selecionado ? op.cor : 'transparent',
                    color: '#000',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 14,
                    lineHeight: 1
                  }}
                >
                  {selecionado ? '✓' : ''}
                </span>
                {op.texto}
              </button>
            );
          })}
        </div>

        {mostrarInputPara.includes(valor) && (
          <input
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder={placeholderInput}
            value={valorMetade ?? ''}
            onChange={(e) => onChangeValorMetade(e.target.value)}
            onBlur={onBlurValorMetade}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: 12,
              borderRadius: 8,
              border: `2px solid ${corInput}`,
              backgroundColor: 'rgba(0, 0, 0, 0.7)',
              color: corInput,
              fontSize: 16
            }}
          />
        )}
      </div>
    );
  };

  return (
    <ResponsiveLayout title="💃 Funcionária">
      {/* Formulário de nova funcionária */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ margin: '0 0 15px', color: '#e10600', fontSize: 18 }}>Adicionar Funcionária</h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: 6, color: '#e10600' }}>
              Nome
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="Digite o nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') adicionar();
              }}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: 8,
                border: '2px solid #e10600',
                backgroundColor: 'rgba(0, 0, 0, 0.7)',
                color: '#e10600',
                fontSize: 16
              }}
            />
          </div>

          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: 6, color: '#e10600' }}>
              Ela já pagou a casa?
            </label>
            <EscolhaStatus
              valor={pagouCasa}
              onChange={setPagouCasa}
              valorMetade={pagouCasaValor}
              onChangeValorMetade={setPagouCasaValor}
              mostrarInputPara={STATUS_COM_VALOR_CASA}
              placeholderInput="Valor pago"
            />
          </div>

          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: 6, color: '#e10600' }}>
              Ela deve uber?
            </label>
            <EscolhaStatus
              valor={deveUber}
              onChange={setDeveUber}
              valorMetade={deveUberValor}
              onChangeValorMetade={setDeveUberValor}
              mostrarInputPara={STATUS_COM_VALOR_UBER}
              placeholderInput="Valor devido"
            />
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 4 }}>
            <button className="btn-primary" onClick={adicionar}>
              + Adicionar Funcionária
            </button>
            <button
              onClick={abrirReset}
              style={{
                padding: '12px 24px',
                backgroundColor: '#dc3545',
                color: 'white',
                border: 'none',
                borderRadius: 8,
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              Resetar
            </button>
          </div>
        </div>
      </div>

      {/* Lista de cards */}
      {carregando ? (
        <div style={{ color: '#e10600' }}>Carregando...</div>
      ) : taxas.length === 0 ? (
        <div style={{ color: '#aaa', fontSize: 14 }}>Nenhuma funcionária registrada.</div>
      ) : (
        <>
          <div style={{ marginBottom: 8, color: '#e10600', fontWeight: 'bold' }}>
            Total: {taxas.length} funcionária(s)
          </div>

          <div className="responsive-grid">
            {taxas.map((c) => (
              <div key={c.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <h3 style={{ margin: 0, fontSize: 20, color: '#e10600' }}>{c.nome}</h3>
                  <button
                    onClick={() => excluir(c)}
                    title="Remover funcionária"
                    style={{
                      background: 'transparent',
                      border: '1px solid #ff5c5c',
                      color: '#ff5c5c',
                      borderRadius: 6,
                      cursor: 'pointer',
                      padding: '4px 8px',
                      fontSize: 12,
                      flexShrink: 0
                    }}
                  >
                    ✕
                  </button>
                </div>

                <div style={{ marginTop: 15 }}>
                  <div style={{ marginBottom: 6, color: '#e10600', fontSize: 13, fontWeight: 'bold' }}>
                    Ela já pagou a casa?
                  </div>
                  <EscolhaStatus
                    valor={c.pagouCasa}
                    onChange={(v) =>
                      atualizarCampo(c, {
                        pagouCasa: v,
                        pagouCasaValor: STATUS_COM_VALOR_CASA.includes(v) ? c.pagouCasaValor ?? 0 : null
                      })
                    }
                    valorMetade={c.pagouCasaValor}
                    onChangeValorMetade={(v) =>
                      setTaxas((prev) => prev.map((t) => (t.id === c.id ? { ...t, pagouCasaValor: v } : t)))
                    }
                    onBlurValorMetade={() => atualizarCampo(c, { pagouCasaValor: Number(c.pagouCasaValor) || 0 })}
                    mostrarInputPara={STATUS_COM_VALOR_CASA}
                    placeholderInput="Valor pago"
                  />
                </div>

                <div style={{ marginTop: 15 }}>
                  <div style={{ marginBottom: 6, color: '#e10600', fontSize: 13, fontWeight: 'bold' }}>
                    Ela deve uber?
                  </div>
                  <EscolhaStatus
                    valor={c.deveUber}
                    onChange={(v) =>
                      atualizarCampo(c, {
                        deveUber: v,
                        deveUberValor: STATUS_COM_VALOR_UBER.includes(v) ? c.deveUberValor ?? 0 : null
                      })
                    }
                    valorMetade={c.deveUberValor}
                    onChangeValorMetade={(v) =>
                      setTaxas((prev) => prev.map((t) => (t.id === c.id ? { ...t, deveUberValor: v } : t)))
                    }
                    onBlurValorMetade={() => atualizarCampo(c, { deveUberValor: Number(c.deveUberValor) || 0 })}
                    mostrarInputPara={STATUS_COM_VALOR_UBER}
                    placeholderInput="Valor devido"
                  />
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Modal de senha para resetar */}
      {resetModal && (
        <div className="modal-overlay" onClick={() => setResetModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center', maxWidth: 420, width: '100%' }}>
            <h2 style={{ color: '#e10600', marginBottom: 15, fontSize: 22 }}>🔒 Senha necessária</h2>
            <p style={{ color: 'white', marginBottom: 20, fontSize: 15 }}>
              Informe a senha para <strong>resetar todos os cards</strong>:
            </p>

            <form
              autoComplete="off"
              onSubmit={(e) => {
                e.preventDefault();
                confirmarReset();
              }}
            >
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                autoComplete="new-password"
                name="senha-reset-taxa"
                data-lpignore="true"
                data-1p-ignore="true"
                data-bwignore="true"
                data-form-type="other"
                spellCheck={false}
                value={senhaInput}
                onChange={(e) => setSenhaInput(e.target.value)}
                placeholder="Senha"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: 12,
                  borderRadius: 8,
                  border: '2px solid #e10600',
                  backgroundColor: 'rgba(0, 0, 0, 0.7)',
                  color: '#e10600',
                  fontSize: 18,
                  textAlign: 'center',
                  letterSpacing: 4
                }}
              />
            </form>

            {senhaErro && (
              <div style={{ color: '#ff5c5c', marginTop: 10, fontSize: 13 }}>{senhaErro}</div>
            )}

            <div style={{ display: 'flex', gap: 12, marginTop: 25, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn-primary" onClick={confirmarReset}>
                Confirmar
              </button>
              <button
                onClick={() => {
                  setResetModal(false);
                  setSenhaInput('');
                  setSenhaErro('');
                }}
                style={{
                  padding: '12px 30px',
                  backgroundColor: 'transparent',
                  border: '1px solid #ff4444',
                  color: '#ff4444',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 16,
                  fontWeight: 'bold'
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </ResponsiveLayout>
  );
};

export default Taxa;
