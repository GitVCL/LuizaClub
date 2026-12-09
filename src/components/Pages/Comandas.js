import React, { useState, useEffect } from 'react';
import ResponsiveLayout from '../Layout/ResponsiveLayout';
import '../GlobalLayout.css';
import ProductSearch from '../ProductSearch';

const API_BASE = process.env.REACT_APP_API_BASE_URL || 'http://localhost:3000';
const SENHA_CANCELAMENTO = '202030';

const Comandas = () => {
  const [comandas, setComandas] = useState([]);
  const [comandaAberta, setComandaAberta] = useState(null);
  const [valorTotal, setValorTotal] = useState(0);
  const [itens, setItens] = useState([]);
  const [dono, setDono] = useState('');
  const [criando, setCriando] = useState(false);
  const [numeroComanda, setNumeroComanda] = useState('');
  const [garcom, setGarcom] = useState('');
  const [donoNovo, setDonoNovo] = useState('');
  const [senhaModal, setSenhaModal] = useState(null);
  const [senhaInput, setSenhaInput] = useState('');
  const [senhaErro, setSenhaErro] = useState('');
  const [produtos, setProdutos] = useState([]);
  const [modalExcluir, setModalExcluir] = useState(false);
  const [finalizadosVisivel, setFinalizadosVisivel] = useState(false);
  const [comandasFinalizadas, setComandasFinalizadas] = useState([]);
  const [finalizadosCarregando, setFinalizadosCarregando] = useState(false);
  const [filtroInicio, setFiltroInicio] = useState('');
  const [filtroFim, setFiltroFim] = useState('');
  const [filtroNome, setFiltroNome] = useState('');
  const [activeGirls, setActiveGirls] = useState([]);
  const [isCommissionModalOpen, setIsCommissionModalOpen] = useState(false);
  const [pendingCommissionItem, setPendingCommissionItem] = useState(null);
  const [finalizadoExpandido, setFinalizadoExpandido] = useState(null);


  useEffect(() => {
    carregarComandas();
    carregarProdutos();
    carregarMeninas();
  }, []);

  const carregarMeninas = async () => {
    try {
      const userId = localStorage.getItem('userId');
      const res = await fetch(`${API_BASE}/api/drinks/${userId}`);
      if (res.ok) {
        const data = await res.json();
        setActiveGirls(data);
      }
    } catch (err) {
      console.error('Erro ao carregar meninas:', err);
    }
  };

  const carregarComandas = async () => {
    try {
      const userId = localStorage.getItem('userId');
      const url = new URL(`${API_BASE}/api/comandas/${userId}`);
      url.searchParams.set('status', 'aberta');
      const res = await fetch(url.toString());
      const data = await res.json();
      setComandas(data);
    } catch (err) {
      console.error('Erro ao carregar comandas:', err);
    }
  };

  const carregarComandasFinalizadas = async () => {
    if (!filtroInicio && !filtroFim) {
      alert('Informe pelo menos uma data (início ou fim) para pesquisar os finalizados.');
      return;
    }
    setFinalizadosCarregando(true);
    try {
      const userId = localStorage.getItem('userId');
      const url = new URL(`${API_BASE}/api/comandas/${userId}`);
      url.searchParams.set('status', 'finalizada');
      if (filtroInicio) url.searchParams.set('dataInicio', filtroInicio);
      if (filtroFim) url.searchParams.set('dataFim', filtroFim);
      if (filtroNome.trim()) url.searchParams.set('nome', filtroNome.trim());
      const res = await fetch(url.toString());
      const data = await res.json();
      setComandasFinalizadas(data);
    } catch (err) {
      console.error('Erro ao carregar comandas finalizadas:', err);
    } finally {
      setFinalizadosCarregando(false);
    }
  };

  const carregarProdutos = async () => {
    try {
      const userId = localStorage.getItem('userId');
      const url = userId ? `${API_BASE}/api/produtos?userId=${userId}` : `${API_BASE}/api/produtos`;
      const res = await fetch(url);
      const data = await res.json();
      setProdutos(data);
    } catch (err) {
      console.error('Erro ao carregar produtos:', err);
    }
  };

  const criarComanda = async (numero, garcomNome, donoNome) => {
    const userId = localStorage.getItem('userId');
    const nova = {
      nome: `Comanda #${numero}`,
      itens: [],
      total: 0,
      dono: donoNome || '',
      garcom: garcomNome || '',
      userId,
      status: 'aberta',
      criadaEm: new Date()
    };

    try {
      const res = await fetch(`${API_BASE}/api/comandas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nova),
      });

      const data = await res.json();
      setComandas([...comandas, data]);
    } catch (err) {
      console.error('Erro ao criar comanda:', err);
    }
  };

  const abrirComanda = (comanda) => {
    setComandaAberta(comanda);
    setValorTotal(comanda.total || 0);
    setItens(comanda.itens || []);
    setDono(comanda.dono || '');
  };

  const fecharComanda = () => {
    setComandaAberta(null);
    setValorTotal(0);
    setItens([]);
    setDono('');
  };

  const salvarComandaNoBanco = async (comanda) => {
    try {
      await fetch(`${API_BASE}/api/comandas/${comanda.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(comanda),
      });
    } catch (err) {
      console.error('Erro ao salvar comanda:', err);
    }
  };

  const salvarEEncerrar = async () => {
    const confirmar = window.confirm("Você tem certeza que deseja encerrar essa comanda?");
    if (!confirmar) return;

    const comFinalizada = {
      ...comandaAberta,
      itens,
      total: valorTotal,
      dono,
      status: 'finalizada',
      encerradaEm: new Date()
    };

    try {
      await fetch(`${API_BASE}/api/comandas/${comFinalizada.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(comFinalizada)
      });

      const atualizadas = comandas.filter(c => c.id !== comFinalizada.id);
      setComandas(atualizadas);
      fecharComanda();
    } catch (err) {
      console.error('Erro ao encerrar comanda:', err);
    }
  };

  const adicionarItem = (produto) => {
    if (produto.comissionado) {
      setPendingCommissionItem({
        descricao: produto.nome,
        valorUnit: produto.valor,
        comissionado: true
      });
      setIsCommissionModalOpen(true);
      return;
    }

    const itemExistente = itens.find(item => item.descricao === produto.nome);
    let novosItens;

    if (itemExistente) {
      novosItens = itens.map(item =>
        item.descricao === produto.nome
          ? { ...item, qtd: item.qtd + 1 }
          : item
      );
    } else {
      novosItens = [...itens, {
        descricao: produto.nome,
        qtd: 1,
        valorUnit: produto.valor,
        comissionado: !!produto.comissionado
      }];
    }

    const novoTotal = novosItens.reduce((acc, item) => acc + item.qtd * item.valorUnit, 0);
    setItens(novosItens);
    setValorTotal(novoTotal);

    const comAtualizada = { ...comandaAberta, itens: novosItens, total: novoTotal };
    setComandaAberta(comAtualizada);
    setComandas(comandas.map(c => c.id === comAtualizada.id ? comAtualizada : c));
    salvarComandaNoBanco(comAtualizada);
  };

  const adicionarQuantidade = (idx) => {
    const item = itens[idx];
    if (item.comissionado) {
      setPendingCommissionItem(item);
      setIsCommissionModalOpen(true);
      return;
    }

    const novosItens = [...itens];
    novosItens[idx].qtd += 1;
    const novoTotal = valorTotal + novosItens[idx].valorUnit;
    setItens(novosItens);
    setValorTotal(novoTotal);
    const comAtualizada = { ...comandaAberta, itens: novosItens, total: novoTotal };
    setComandaAberta(comAtualizada);
    setComandas(comandas.map(c => c.id === comAtualizada.id ? comAtualizada : c));
    salvarComandaNoBanco(comAtualizada);
  };

  const removerQuantidade = (idx) => solicitarCancelamento('qtd', idx);

  const removerItem = (idx) => solicitarCancelamento('item', idx);

  // Abre o modal de senha para cancelar/reduzir um produto
  const solicitarCancelamento = (tipo, idx) => {
    // O produto "Serviço Garçom" pode ser removido sem senha
    const item = itens[idx];
    if (item && item.descricao === 'Serviço') {
      if (tipo === 'qtd') {
        executarRemocaoQuantidade(idx);
      } else {
        executarRemocaoItem(idx);
      }
      return;
    }
    setSenhaInput('');
    setSenhaErro('');
    setSenhaModal({ tipo, idx });
  };

  // Reduz a quantidade do item (senha já validada)
  const executarRemocaoQuantidade = (idx) => {
    const novosItens = [...itens];
    if (novosItens[idx].qtd > 1) {
      novosItens[idx].qtd -= 1;
      const novoTotal = valorTotal - novosItens[idx].valorUnit;
      setItens(novosItens);
      setValorTotal(novoTotal);
      const comAtualizada = { ...comandaAberta, itens: novosItens, total: novoTotal };
      setComandaAberta(comAtualizada);
      setComandas(comandas.map(c => c.id === comAtualizada.id ? comAtualizada : c));
      salvarComandaNoBanco(comAtualizada);
    } else {
      executarRemocaoItem(idx);
    }
  };

  // Remove o item inteiro (senha já validada)
  const executarRemocaoItem = (idx) => {
    const itemRemovido = itens[idx];
    const novosItens = itens.filter((_, i) => i !== idx);
    const novoTotal = valorTotal - (itemRemovido.valorUnit * itemRemovido.qtd);
    setItens(novosItens);
    setValorTotal(novoTotal);
    const comAtualizada = { ...comandaAberta, itens: novosItens, total: novoTotal };
    setComandaAberta(comAtualizada);
    setComandas(comandas.map(c => c.id === comAtualizada.id ? comAtualizada : c));
    salvarComandaNoBanco(comAtualizada);
  };

  const validarSenhaCancelamento = () => {
    if (senhaInput !== SENHA_CANCELAMENTO) {
      setSenhaErro('Senha incorreta. Tente novamente.');
      setSenhaInput('');
      return;
    }
    const acao = senhaModal;
    setSenhaModal(null);
    setSenhaInput('');
    setSenhaErro('');
    if (!acao) return;
    if (acao.tipo === 'qtd') {
      executarRemocaoQuantidade(acao.idx);
    } else {
      executarRemocaoItem(acao.idx);
    }
  };

  const adicionar10PorCento = () => {
  const taxa = valorTotal * 0.10;
  const novosItens = [...itens, {
    descricao: 'Serviço',
    qtd: 1,
    valorUnit: taxa
  }];
  const novoTotal = valorTotal + taxa;

  setItens(novosItens);
  setValorTotal(novoTotal);

  const comAtualizada = { ...comandaAberta, itens: novosItens, total: novoTotal };
  setComandaAberta(comAtualizada);
  setComandas(comandas.map(c => c.id === comAtualizada.id ? comAtualizada : c));
  salvarComandaNoBanco(comAtualizada);
};


const handleSelectGirlForCommission = async (girl) => {
    if (!pendingCommissionItem) return;

    try {
      // 1. Registrar o drink para a funcionária (Ação de bastidores)
      const resDrink = await fetch(`${API_BASE}/api/drinks/${girl.id}/add`, {
        method: 'PATCH'
      });

      if (!resDrink.ok) {
        alert('Erro ao registrar comissão para a funcionária.');
        return;
      }

      // 2. Adicionar o item à comanda (Sem o nome da menina na descrição)
      const descricaoFinal = pendingCommissionItem.descricao;
      const itemExistente = itens.find(item => item.descricao === descricaoFinal);
      let novosItens;

      if (itemExistente) {
        novosItens = itens.map(item =>
          item.descricao === descricaoFinal
            ? {
                ...item,
                qtd: item.qtd + 1,
                bebedores: [...(Array.isArray(item.bebedores) ? item.bebedores : []), girl.funcionaria]
              }
            : item
        );
      } else {
        novosItens = [...itens, {
          descricao: descricaoFinal,
          qtd: 1,
          valorUnit: pendingCommissionItem.valorUnit,
          comissionado: true,
          bebedores: [girl.funcionaria]
        }];
      }

      const novoTotal = novosItens.reduce((acc, item) => acc + item.qtd * item.valorUnit, 0);
      
      // Atualizar estados locais
      setItens(novosItens);
      setValorTotal(novoTotal);

      // Atualizar a comanda específica que está aberta
      const comAtualizada = { ...comandaAberta, itens: novosItens, total: novoTotal };
      setComandaAberta(comAtualizada);
      
      // Atualizar na lista geral de comandas
      setComandas(comandas.map(c => c.id === comAtualizada.id ? comAtualizada : c));
      
      // Salvar no banco de dados
      await salvarComandaNoBanco(comAtualizada);

      // 3. Fechar modal e limpar estado
      setIsCommissionModalOpen(false);
      setPendingCommissionItem(null);
      
      // Atualiza a lista de meninas para refletir a nova contagem
      carregarMeninas();

    } catch (err) {
      console.error('Erro ao processar comissão:', err);
      alert('Erro ao processar comissão.');
    }
  };

  const exportarPDF = () => {
    if (!comandaAberta) return alert('Comanda não encontrada.');

  // Cria uma nova janela para impressão
  const printWindow = window.open('', '_blank');
  
  // Conteúdo HTML para a nova janela
  const printHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Comanda - ${comandaAberta?.nome}</title>
      <style>
        @page {
          size: 80mm auto;
          margin: 0;
        }
        body {
          font-family: Arial, sans-serif;
          margin: 0;
          padding: 3mm;
          width: 80mm;
          max-width: 80mm;
          font-size: 12px;
          text-align: center;
          color: black;
          background: white;
        }
        .nota-container {
          width: 80mm;
          max-width: 300px;
          margin: 0 auto;
        }
        h3 {
          text-align: center;
          font-size: 16px;
          margin-bottom: 10px;
          font-weight: bold;
        }
        p {
          font-size: 10px;
          margin-bottom: 8px;
          text-align: center;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 5px 0;
          font-size: 14px;
        }
        th, td {
          padding: 2px 3px;
          font-size: 14px;
          line-height: 1.2;
          border: none;
        }
        th:first-child, td:first-child {
          text-align: left;
          width: 40%;
        }
        th:nth-child(2), td:nth-child(2) {
          text-align: center;
          width: 15%;
        }
        th:nth-child(3), td:nth-child(3) {
          text-align: right;
          width: 20%;
        }
        th:last-child, td:last-child {
          text-align: right;
          width: 25%;
        }
        th {
          font-weight: bold;
          border-bottom: 1px solid #000;
        }
        .total {
          margin-top: 8px;
          font-weight: bold;
          font-size: 18px;
          text-align: left;
          border-top: 1px solid #000;
          padding-top: 5px;
          width: 100%;
          display: block;
        }
        .footer {
          font-size: 8px;
          text-align: center;
          margin-top: 10px;
          font-style: italic;
        }
        @media print {
          body { margin: 0; }
          .nota-container { width: 100%; max-width: none; }
        }
      </style>
    </head>
    <body>
      <div class="nota-container">
         <h3>${comandaAberta?.nome}</h3>
        <table>
          <thead>
            <tr>
              <th>Desc</th>
              <th>Qtd</th>
              <th>V. Unit</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            ${itens.map(item => `
              <tr>
                <td>${item.descricao}</td>
                <td style="text-align: center">${item.qtd}</td>
                <td style="text-align: right">R$ ${item.valorUnit.toFixed(2)}</td>
                <td style="text-align: right">R$ ${(item.valorUnit * item.qtd).toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="total">Total: R$ ${valorTotal.toFixed(2)}</div>
        <div class="footer">Obrigado pela preferência!</div>
      </div>
    </body>
    </html>
  `;

  // Escreve o conteúdo na nova janela
  printWindow.document.write(printHTML);
  printWindow.document.close();
  
  // Aguarda o carregamento e imprime
  printWindow.onload = () => {
    printWindow.print();
    printWindow.close();
  };
};


  const confirmarExclusaoComanda = () => {
  setModalExcluir(true);
};

  const exportarPDFFinalizada = (comanda) => {
    if (!comanda) return alert('Comanda não encontrada.');
    const itensLista = Array.isArray(comanda.itens) ? comanda.itens : [];
    const totalValor = Number(comanda.total || 0);

    const printWindow = window.open('', '_blank');

    const printHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Comanda - ${comanda.nome}</title>
        <style>
          @page {
            size: 80mm auto;
            margin: 0;
          }
          body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 3mm;
            width: 80mm;
            max-width: 80mm;
            font-size: 12px;
            text-align: center;
            color: black;
            background: white;
          }
          .nota-container {
            width: 80mm;
            max-width: 300px;
            margin: 0 auto;
          }
          h3 {
            text-align: center;
            font-size: 16px;
            margin-bottom: 10px;
            font-weight: bold;
          }
          p {
            font-size: 10px;
            margin-bottom: 8px;
            text-align: center;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin: 5px 0;
            font-size: 14px;
          }
          th, td {
            padding: 2px 3px;
            font-size: 14px;
            line-height: 1.2;
            border: none;
          }
          th:first-child, td:first-child {
            text-align: left;
            width: 40%;
          }
          th:nth-child(2), td:nth-child(2) {
            text-align: center;
            width: 15%;
          }
          th:nth-child(3), td:nth-child(3) {
            text-align: right;
            width: 20%;
          }
          th:last-child, td:last-child {
            text-align: right;
            width: 25%;
          }
          th {
            font-weight: bold;
            border-bottom: 1px solid #000;
          }
          .total {
            margin-top: 8px;
            font-weight: bold;
            font-size: 18px;
            text-align: left;
            border-top: 1px solid #000;
            padding-top: 5px;
            width: 100%;
            display: block;
          }
          .info-line {
            font-size: 10px;
            margin-bottom: 4px;
            text-align: left;
            border-top: 1px dashed #000;
            padding-top: 4px;
            margin-top: 6px;
          }
          .footer {
            font-size: 8px;
            text-align: center;
            margin-top: 10px;
            font-style: italic;
          }
          @media print {
            body { margin: 0; }
            .nota-container { width: 100%; max-width: none; }
          }
        </style>
      </head>
      <body>
        <div class="nota-container">
           <h3>${comanda.nome}</h3>
           ${comanda.dono ? `<p><strong>Dono:</strong> ${comanda.dono}</p>` : ''}
           ${comanda.encerradaEm ? `<p><strong>Encerrada:</strong> ${new Date(comanda.encerradaEm).toLocaleString()}</p>` : ''}
          <table>
            <thead>
              <tr>
                <th>Desc</th>
                <th>Qtd</th>
                <th>V. Unit</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${itensLista.map(item => `
                <tr>
                  <td>${item?.descricao || 'Item'}</td>
                  <td style="text-align: center">${item?.qtd || 0}</td>
                  <td style="text-align: right">R$ ${Number(item?.valorUnit || 0).toFixed(2)}</td>
                  <td style="text-align: right">R$ ${((Number(item?.valorUnit || 0)) * (Number(item?.qtd || 0))).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="total">Total: R$ ${totalValor.toFixed(2)}</div>
          ${itensLista.some(i => i?.comissionado) ? '<div class="info-line">* COM = Item comissionado</div>' : ''}
          <div class="footer">Obrigado pela preferência!</div>
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(printHTML);
    printWindow.document.close();

    printWindow.onload = () => {
      printWindow.print();
    };
  };

const excluirComandaConfirmada = async () => {
  if (!comandaAberta) return;

  try {
    await fetch(`${API_BASE}/api/comandas/${comandaAberta.id}`, {
      method: 'DELETE'
    });

    const atualizadas = comandas.filter(c => c.id !== comandaAberta.id);
    setComandas(atualizadas);
    fecharComanda();
    setModalExcluir(false);
  } catch (err) {
    console.error('Erro ao excluir comanda:', err);
  }
};


  return (
    <ResponsiveLayout title="Comandas">
      <>
        {/* Header com botão de nova comanda */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '25px',
        flexWrap: 'wrap',
        gap: '15px'
      }}>
        {!criando ? (
          <button 
            className="btn-primary"
            onClick={() => setCriando(true)}
          >
            + Nova Comanda
          </button>
        ) : (
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '10px',
            flexWrap: 'wrap'
          }}>
            <label style={{ color: '#e10600', fontWeight: 'bold' }}>
              QUAL NÚMERO DA COMANDA:
            </label>
            <input
              type="text"
              value={numeroComanda}
              onChange={(e) => setNumeroComanda(e.target.value)}
              placeholder="Ex: 12"
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '2px solid #e10600',
                backgroundColor: 'rgba(0, 0, 0, 0.7)',
                color: '#e10600',
                minWidth: '120px'
              }}
            />
            <label style={{ color: '#e10600', fontWeight: 'bold' }}>
              NOME DO GARÇOM:
            </label>
            <input
              type="text"
              value={garcom}
              onChange={(e) => setGarcom(e.target.value)}
              placeholder="Ex: João"
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '2px solid #e10600',
                backgroundColor: 'rgba(0, 0, 0, 0.7)',
                color: '#e10600',
                minWidth: '160px'
              }}
            />
            <label style={{ color: '#e10600', fontWeight: 'bold' }}>
              DONO (CLIENTE):
            </label>
            <input
              type="text"
              value={donoNovo}
              onChange={(e) => setDonoNovo(e.target.value)}
              placeholder="Ex: Cliente (opcional)"
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '2px solid #e10600',
                backgroundColor: 'rgba(0, 0, 0, 0.7)',
                color: '#e10600',
                minWidth: '160px'
              }}
            />
            <button 
              className="btn-primary"
              onClick={() => {
                if (numeroComanda.trim() !== '' && garcom.trim() !== '') {
                  criarComanda(numeroComanda, garcom.trim(), donoNovo.trim());
                  setNumeroComanda('');
                  setGarcom('');
                  setDonoNovo('');
                  setCriando(false);
                } else {
                  alert('Informe o número da comanda e o nome do garçom.');
                }
              }}
            >
              Confirmar
            </button>
            <button 
              className="btn-secondary"
              onClick={() => {
                setCriando(false);
                setNumeroComanda('');
                setGarcom('');
                setDonoNovo('');
              }}
            >
              Cancelar
            </button>
          </div>
        )}
      </div>

      {/* Grid de comandas responsivo */}
      <div className="responsive-grid">
        {comandas.map((c) => (
          <div key={c.id} className="card">
            <h3 style={{ 
              margin: '0 0 15px', 
              fontSize: '20px',
              color: '#e10600'
            }}>
              {c.nome}
            </h3>
            <p style={{ 
              fontSize: '16px', 
              marginBottom: '10px',
              color: 'white'
            }}>
              <strong>Total:</strong> R$ {c.total.toFixed(2)}
            </p>
            <p style={{ 
              fontSize: '16px', 
              marginBottom: '15px',
              color: 'white'
            }}>
              <strong>Dono:</strong> {c.dono || '---'}
            </p>
            <p style={{ 
              fontSize: '16px', 
              marginBottom: '15px',
              color: 'white'
            }}>
              <strong>Garçom:</strong> {c.garcom || '---'}
            </p>
            <button 
              className="btn-primary"
              onClick={() => abrirComanda(c)}
              style={{ width: '100%' }}
            >
              Abrir
            </button>
          </div>
        ))}
      </div>

      {comandaAberta && (
        <div className="modal-overlay" onClick={fecharComanda}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ 
            width: '95vw', 
            maxWidth: '1000px',
            maxHeight: '90vh',
            overflow: 'auto',
            padding: '20px',
            backgroundColor: '#1a1a2e',
            border: '2px solid #e10600',
            borderRadius: '12px'
          }}>
            {/* Header da Comanda */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '25px',
              paddingBottom: '15px',
              borderBottom: '2px solid #e10600'
            }}>
              <div>
                <h2 style={{ 
                  margin: 0, 
                  color: '#e10600', 
                  fontSize: 'clamp(20px, 4vw, 28px)',
                  fontWeight: 'bold'
                }}>
                  {comandaAberta.nome}
                </h2>
                {comandaAberta.garcom && (
                  <div style={{ color: '#ffc107', fontSize: '14px', marginTop: '4px' }}>
                    Garçom: {comandaAberta.garcom}
                  </div>
                )}
                {comandaAberta.dono && (
                  <div style={{ color: '#ffc107', fontSize: '14px', marginTop: '2px' }}>
                    Dono: {comandaAberta.dono}
                  </div>
                )}
              </div>
              <button 
                onClick={fecharComanda}
                style={{
                  background: '#ff4444',
                  color: 'white',
                  border: 'none',
                  borderRadius: '50%',
                  width: '40px',
                  height: '40px',
                  fontSize: '20px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                ×
              </button>
            </div>

            {/* Seção Adicionar Item */}
            <div style={{
              marginBottom: '25px',
              padding: '20px',
              backgroundColor: 'rgba(225, 6, 0, 0.1)',
              borderRadius: '8px',
              border: '1px solid rgba(225, 6, 0, 0.3)'
            }}>
              <label style={{ 
                color: '#e10600', 
                fontWeight: 'bold',
                marginBottom: '12px',
                display: 'block',
                fontSize: '16px'
              }}>
                Adicionar item:
              </label>
              <ProductSearch 
                produtos={produtos} 
                onAddProduct={adicionarItem}
              />
            </div>

            {/* Info Topo - Valor Total */}
            <div style={{
              marginBottom: '25px',
              padding: '20px',
              backgroundColor: 'rgba(0, 0, 0, 0.3)',
              borderRadius: '8px',
              textAlign: 'center'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px'
              }}>
                <span style={{ 
                  color: '#e10600', 
                  fontWeight: 'bold',
                  fontSize: '18px'
                }}>
                  Valor Total:
                </span>
                <span style={{ 
                  color: 'white', 
                  fontSize: '20px',
                  fontWeight: 'bold'
                }}>
                  R$ {valorTotal.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Tabela de Itens - Responsiva */}
            <div style={{
              marginBottom: '25px',
              overflowX: 'auto',
              backgroundColor: 'rgba(0, 0, 0, 0.2)',
              borderRadius: '8px',
              border: '1px solid rgba(225, 6, 0, 0.3)'
            }}>
              {window.innerWidth <= 768 ? (
                // Layout Mobile - Cards
                <div style={{ padding: '15px' }}>
                  {itens.map((item, idx) => (
                    <div key={idx} style={{
                      backgroundColor: 'rgba(0, 0, 0, 0.4)',
                      padding: '15px',
                      marginBottom: '15px',
                      borderRadius: '8px',
                      border: '1px solid rgba(225, 6, 0, 0.2)'
                    }}>
                      <div style={{ 
                        color: '#e10600', 
                        fontWeight: 'bold', 
                        marginBottom: '10px',
                        fontSize: '16px'
                      }}>
                        {item.descricao}
                        {Array.isArray(item.bebedores) && item.bebedores.length > 0 && (
                          <div style={{ color: '#ffc107', fontSize: '13px', fontWeight: 'normal', marginTop: '4px' }}>
                            🍸 {item.bebedores.join(', ')}
                          </div>
                        )}
                      </div>
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: '10px',
                        marginBottom: '15px',
                        color: 'white'
                      }}>
                        <div><strong>Qtd:</strong> {item.qtd}</div>
                        <div><strong>Unit:</strong> R$ {item.valorUnit.toFixed(2)}</div>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <strong>Total:</strong> R$ {(item.valorUnit * item.qtd).toFixed(2)}
                        </div>
                      </div>
                      <div style={{
                        display: 'flex',
                        gap: '8px',
                        justifyContent: 'center'
                      }}>
                        <button 
                          onClick={() => adicionarQuantidade(idx)}
                          style={{
                            background: '#e10600',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            padding: '8px 12px',
                            cursor: 'pointer',
                            fontSize: '16px',
                            fontWeight: 'bold'
                          }}
                        >
                          +
                        </button>
                        <button 
                          onClick={() => removerQuantidade(idx)}
                          style={{
                            background: '#ffc107',
                            color: 'black',
                            border: 'none',
                            borderRadius: '6px',
                            padding: '8px 12px',
                            cursor: 'pointer',
                            fontSize: '16px',
                            fontWeight: 'bold'
                          }}
                        >
                          -
                        </button>
                        <button 
                          onClick={() => removerItem(idx)}
                          style={{
                            background: '#dc3545',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            padding: '8px 12px',
                            cursor: 'pointer',
                            fontSize: '16px'
                          }}
                        >
                          🗑
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                // Layout Desktop - Tabela
                <table style={{ 
                  width: '100%', 
                  borderCollapse: 'collapse',
                  fontSize: '14px'
                }}>
                  <thead>
                    <tr style={{ backgroundColor: 'rgba(225, 6, 0, 0.1)' }}>
                      <th style={{ 
                        padding: '12px 8px', 
                        color: '#e10600', 
                        fontWeight: 'bold',
                        textAlign: 'left',
                        borderBottom: '2px solid #e10600'
                      }}>
                        Descrição
                      </th>
                      <th style={{ 
                        padding: '12px 8px', 
                        color: '#e10600', 
                        fontWeight: 'bold',
                        textAlign: 'center',
                        borderBottom: '2px solid #e10600'
                      }}>
                        Qtd.
                      </th>
                      <th style={{ 
                        padding: '12px 8px', 
                        color: '#e10600', 
                        fontWeight: 'bold',
                        textAlign: 'right',
                        borderBottom: '2px solid #e10600'
                      }}>
                        Vr. Unitário
                      </th>
                      <th style={{ 
                        padding: '12px 8px', 
                        color: '#e10600', 
                        fontWeight: 'bold',
                        textAlign: 'right',
                        borderBottom: '2px solid #e10600'
                      }}>
                        Total
                      </th>
                      <th style={{ 
                        padding: '12px 8px', 
                        color: '#e10600', 
                        fontWeight: 'bold',
                        textAlign: 'center',
                        borderBottom: '2px solid #e10600'
                      }}>
                        Ações
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {itens.map((item, idx) => (
                      <tr key={idx} style={{ 
                        borderBottom: '1px solid rgba(225, 6, 0, 0.2)',
                        '&:hover': { backgroundColor: 'rgba(225, 6, 0, 0.05)' }
                      }}>
                        <td style={{ 
                          padding: '12px 8px', 
                          color: 'white',
                          fontWeight: '500'
                        }}>
                          {item.descricao}
                          {Array.isArray(item.bebedores) && item.bebedores.length > 0 && (
                            <div style={{ color: '#ffc107', fontSize: '12px', fontWeight: 'normal', marginTop: '2px' }}>
                              🍸 {item.bebedores.join(', ')}
                            </div>
                          )}
                        </td>
                        <td style={{ 
                          padding: '12px 8px', 
                          color: 'white',
                          textAlign: 'center'
                        }}>
                          {item.qtd}
                        </td>
                        <td style={{ 
                          padding: '12px 8px', 
                          color: 'white',
                          textAlign: 'right'
                        }}>
                          R$ {item.valorUnit.toFixed(2)}
                        </td>
                        <td style={{ 
                          padding: '12px 8px', 
                          color: 'white',
                          textAlign: 'right',
                          fontWeight: 'bold'
                        }}>
                          R$ {(item.valorUnit * item.qtd).toFixed(2)}
                        </td>
                        <td style={{ 
                          padding: '12px 8px',
                          textAlign: 'center'
                        }}>
                          <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                            <button 
                              onClick={() => adicionarQuantidade(idx)}
                              style={{
                                background: '#e10600',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                padding: '6px 10px',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: 'bold'
                              }}
                            >
                              +
                            </button>
                            <button 
                              onClick={() => removerQuantidade(idx)}
                              style={{
                                background: '#ffc107',
                                color: 'black',
                                border: 'none',
                                borderRadius: '4px',
                                padding: '6px 10px',
                                cursor: 'pointer',
                                fontSize: '14px',
                                fontWeight: 'bold'
                              }}
                            >
                              -
                            </button>
                            <button 
                              onClick={() => removerItem(idx)}
                              style={{
                                background: '#dc3545',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                padding: '6px 8px',
                                cursor: 'pointer',
                                fontSize: '12px'
                              }}
                            >
                              🗑
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Botões de Ação */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: window.innerWidth <= 768 ? '1fr' : 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '12px',
              marginTop: '20px'
            }}>
              <button 
                onClick={adicionar10PorCento}
                style={{
                  padding: '12px 16px',
                  backgroundColor: '#17a2b8',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 'bold',
                  transition: 'all 0.3s ease'
                }}
              >
                Serviço Garçom
              </button>
              <button 
                onClick={exportarPDF}
                style={{
                  padding: '12px 16px',
                  backgroundColor: '#6f42c1',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 'bold',
                  transition: 'all 0.3s ease'
                }}
              >
                Imprimir
              </button>
              <button 
                onClick={confirmarExclusaoComanda}
                style={{
                  padding: '12px 16px',
                  backgroundColor: '#dc3545',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 'bold',
                  transition: 'all 0.3s ease'
                }}
              >
                Excluir
              </button>
              <button 
                onClick={salvarEEncerrar}
                style={{
                  padding: '12px 16px',
                  backgroundColor: '#e10600',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 'bold',
                  transition: 'all 0.3s ease'
                }}
              >
                Salvar e Encerrar
              </button>
            </div>


          </div>
        </div>
      )}
      {modalExcluir && (
        <div className="modal-overlay" onClick={() => setModalExcluir(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center', maxWidth: '400px' }}>
            <h3 style={{ marginBottom: '20px', color: '#ff4444' }}>
              Deseja realmente excluir esta comanda?
            </h3>
            <div style={{ display: 'flex', gap: '15px', justifyContent: 'center' }}>
              <button className="btn-primary" onClick={excluirComandaConfirmada}>
                Sim
              </button>
              <button className="btn-secondary" onClick={() => setModalExcluir(false)}>
                Não
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Finalizados inline com botão para abrir/fechar e filtros */}
      <div
        className="card"
        style={{ marginTop: 24 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0 }}>Finalizados</h3>
          <button className="btn-secondary" onClick={() => {
            setFinalizadosVisivel(v => !v);
            if (finalizadosVisivel) {
              setComandasFinalizadas([]);
            }
          }}>
            {finalizadosVisivel ? 'Ocultar' : 'Mostrar'}
          </button>
        </div>

        {finalizadosVisivel && (
          <div style={{ marginTop: 12 }}>
            {/* Filtros */}
            <div className="form-grid" style={{ marginBottom: 12 }}>
              <div className="form-group">
                <label className="form-label">Data Início *</label>
                <input type="date" className="form-input" value={filtroInicio} onChange={e => setFiltroInicio(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Data Fim *</label>
                <input type="date" className="form-input" value={filtroFim} onChange={e => setFiltroFim(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Buscar por Nome</label>
                <input type="text" className="form-input" placeholder="Ex: Maria" value={filtroNome} onChange={e => setFiltroNome(e.target.value)} />
              </div>
              <div className="form-group" style={{ alignSelf: 'end', display: 'flex', gap: '8px' }}>
                <button className="btn-primary" onClick={carregarComandasFinalizadas}>🔍 Buscar</button>
                <button className="btn-secondary" onClick={() => { setFiltroInicio(''); setFiltroFim(''); setFiltroNome(''); setComandasFinalizadas([]); }}>Limpar</button>
              </div>
            </div>

            <div style={{ marginBottom: 12, padding: '10px 12px', backgroundColor: 'rgba(225, 6, 0, 0.08)', borderRadius: '6px', border: '1px solid rgba(225, 6, 0, 0.3)', color: '#aaa', fontSize: '13px' }}>
              ⚠️ Informe um período (Data Início e/ou Data Fim) e clique em <strong style={{color:'#e10600'}}>BUSCAR</strong> para carregar as comandas finalizadas do período.
            </div>

            {/* Lista */}
            {finalizadosCarregando ? (
              <div>Carregando...</div>
            ) : (
              (() => {
                const filtrados = comandasFinalizadas;

                return (
                  <>
                    {comandasFinalizadas.length > 0 && (
                      <div style={{ marginBottom: 8, color: '#e10600', fontWeight: 'bold' }}>
                        Total encontrados: {filtrados.length}
                      </div>
                    )}
                    {comandasFinalizadas.length === 0 ? (
                      <div className="card">Nenhuma comanda finalizada encontrada para o período informado.</div>
                    ) : (
                      <div className="responsive-grid">
                        {filtrados.map((c) => {
                          const isExpanded = finalizadoExpandido === c.id;
                          const itensLista = Array.isArray(c.itens) ? c.itens : [];

                          return (
                            <div key={c.id} className="card">
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                  <h3 style={{ margin: 0 }}>{c.nome}</h3>
                                  {c.dono && (
                                    <p style={{ margin: 0, color: '#aaa' }}>Dono: {c.dono}</p>
                                  )}
                                </div>
                                <span className="badge" style={{ backgroundColor: '#888' }}>finalizada</span>
                              </div>

                              <div style={{ marginTop: 8, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                <div>
                                  <p style={{ margin: 0 }}>Itens: <strong>{itensLista.length}</strong></p>
                                  <p style={{ margin: 0 }}>Total: <strong style={{ color: '#e10600' }}>R$ {(c.total || 0).toFixed(2)}</strong></p>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                  <p style={{ margin: 0 }}>Encerrada em:</p>
                                  <p style={{ margin: 0, fontWeight: 'bold' }}>{new Date(c.encerradaEm).toLocaleString()}</p>
                                </div>
                              </div>

                              <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                <button
                                  className="btn-secondary"
                                  onClick={() => setFinalizadoExpandido(isExpanded ? null : c.id)}
                                >
                                  {isExpanded ? '▲ Ocultar' : '▼ Ver Itens'}
                                </button>
                                <button
                                  onClick={() => exportarPDFFinalizada(c)}
                                  style={{
                                    padding: '10px 14px',
                                    backgroundColor: '#6f42c1',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontSize: '14px',
                                    fontWeight: 'bold',
                                    transition: 'all 0.3s ease'
                                  }}
                                  onMouseEnter={(e) => { e.target.style.backgroundColor = '#5a32a3'; }}
                                  onMouseLeave={(e) => { e.target.style.backgroundColor = '#6f42c1'; }}
                                >
                                  🖨 Imprimir
                                </button>
                              </div>

                              {isExpanded && (
                                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid rgba(225, 6, 0, 0.3)' }}>
                                  <div style={{
                                    overflowX: 'auto',
                                    backgroundColor: 'rgba(0, 0, 0, 0.3)',
                                    borderRadius: '8px',
                                    border: '1px solid rgba(225, 6, 0, 0.2)'
                                  }}>
                                    {window.innerWidth <= 768 ? (
                                      <div style={{ padding: '10px' }}>
                                        {itensLista.length === 0 ? (
                                          <p style={{ color: '#888', textAlign: 'center', padding: '10px' }}>Nenhum item registrado</p>
                                        ) : (
                                          itensLista.map((item, idx) => (
                                            <div key={idx} style={{
                                              backgroundColor: 'rgba(0, 0, 0, 0.4)',
                                              padding: '12px',
                                              marginBottom: '8px',
                                              borderRadius: '6px',
                                              border: '1px solid rgba(225, 6, 0, 0.15)'
                                            }}>
                                              <div style={{ color: '#e10600', fontWeight: 'bold', marginBottom: '6px' }}>
                                                {item?.descricao || 'Item'}
                                                {item?.comissionado && (
                                                  <span style={{ fontSize: '10px', backgroundColor: '#ffc107', color: '#000', padding: '2px 6px', borderRadius: '4px', marginLeft: '6px' }}>COM</span>
                                                )}
                                                {Array.isArray(item?.bebedores) && item.bebedores.length > 0 && (
                                                  <div style={{ color: '#ffc107', fontSize: '12px', fontWeight: 'normal', marginTop: '2px' }}>
                                                    🍸 {item.bebedores.join(', ')}
                                                  </div>
                                                )}
                                              </div>
                                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', color: 'white', fontSize: '13px' }}>
                                                <div><strong>Qtd:</strong> {item?.qtd || 0}</div>
                                                <div><strong>Unit:</strong> R$ {Number(item?.valorUnit || 0).toFixed(2)}</div>
                                                <div style={{ gridColumn: '1 / -1', color: '#e10600', fontWeight: 'bold' }}>
                                                  Subtotal: R$ {((Number(item?.valorUnit || 0)) * (Number(item?.qtd || 0))).toFixed(2)}
                                                </div>
                                              </div>
                                            </div>
                                          ))
                                        )}
                                      </div>
                                    ) : (
                                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                                        <thead>
                                          <tr style={{ backgroundColor: 'rgba(225, 6, 0, 0.08)' }}>
                                            <th style={{ padding: '8px 10px', color: '#e10600', fontWeight: 'bold', textAlign: 'left', borderBottom: '1px solid rgba(225, 6, 0, 0.3)' }}>Descrição</th>
                                            <th style={{ padding: '8px 10px', color: '#e10600', fontWeight: 'bold', textAlign: 'center', borderBottom: '1px solid rgba(225, 6, 0, 0.3)' }}>Qtd</th>
                                            <th style={{ padding: '8px 10px', color: '#e10600', fontWeight: 'bold', textAlign: 'right', borderBottom: '1px solid rgba(225, 6, 0, 0.3)' }}>V. Unit</th>
                                            <th style={{ padding: '8px 10px', color: '#e10600', fontWeight: 'bold', textAlign: 'right', borderBottom: '1px solid rgba(225, 6, 0, 0.3)' }}>Subtotal</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {itensLista.length === 0 ? (
                                            <tr>
                                              <td colSpan="4" style={{ padding: '16px', color: '#888', textAlign: 'center' }}>
                                                Nenhum item registrado
                                              </td>
                                            </tr>
                                          ) : (
                                            itensLista.map((item, idx) => {
                                              const unit = Number(item?.valorUnit || 0);
                                              const qtd = Number(item?.qtd || 0);
                                              return (
                                                <tr key={idx} style={{ borderBottom: '1px solid rgba(225, 6, 0, 0.1)' }}>
                                                  <td style={{ padding: '8px 10px', color: 'white' }}>
                                                    {item?.descricao || 'Item'}
                                                    {item?.comissionado && (
                                                      <span style={{ fontSize: '10px', backgroundColor: '#ffc107', color: '#000', padding: '1px 5px', borderRadius: '3px', marginLeft: '6px' }}>COM</span>
                                                    )}
                                                    {Array.isArray(item?.bebedores) && item.bebedores.length > 0 && (
                                                      <div style={{ color: '#ffc107', fontSize: '12px', fontWeight: 'normal', marginTop: '2px' }}>
                                                        🍸 {item.bebedores.join(', ')}
                                                      </div>
                                                    )}
                                                  </td>
                                                  <td style={{ padding: '8px 10px', color: 'white', textAlign: 'center' }}>{qtd}</td>
                                                  <td style={{ padding: '8px 10px', color: 'white', textAlign: 'right' }}>R$ {unit.toFixed(2)}</td>
                                                  <td style={{ padding: '8px 10px', color: '#e10600', fontWeight: 'bold', textAlign: 'right' }}>R$ {(unit * qtd).toFixed(2)}</td>
                                                </tr>
                                              );
                                            })
                                          )}
                                        </tbody>
                                      </table>
                                    )}
                                  </div>

                                  {itensLista.length > 0 && (
                                    <div style={{
                                      marginTop: 10,
                                      padding: '10px 12px',
                                      backgroundColor: 'rgba(225, 6, 0, 0.08)',
                                      border: '1px solid rgba(225, 6, 0, 0.3)',
                                      borderRadius: '6px',
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center'
                                    }}>
                                      <span style={{ color: 'white', fontWeight: 'bold' }}>Total Geral:</span>
                                      <span style={{ color: '#e10600', fontWeight: 'bold', fontSize: '16px' }}>
                                        R$ {(c.total || 0).toFixed(2)}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                );
              })()
            )}
          </div>
        )}
      </div>
      </>
      {/* Modal de Comissão (Quem está tomando) */}
      {isCommissionModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.9)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 2000, // Z-index bem alto para sobrepor a comanda
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#1a1a1a',
            border: '2px solid #e10600',
            borderRadius: '15px',
            padding: '30px',
            width: '100%',
            maxWidth: '500px',
            textAlign: 'center',
            boxShadow: '0 0 30px rgba(225, 6, 0, 0.2)'
          }}>
            <h2 style={{ color: '#e10600', marginBottom: '25px', fontSize: '24px' }}>
              Quem está tomando?
            </h2>
            <p style={{ color: 'white', marginBottom: '20px', fontSize: '18px' }}>
              Selecione a funcionária para registrar a comissão:<br/>
              <strong style={{ color: '#e10600' }}>{pendingCommissionItem?.descricao}</strong>
            </p>

            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '15px',
              maxHeight: '350px',
              overflowY: 'auto',
              padding: '10px'
            }}>
              {activeGirls.length > 0 ? (
                activeGirls.map(girl => (
                  <button
                    key={girl.id}
                    onClick={() => handleSelectGirlForCommission(girl)}
                    style={{
                      padding: '15px',
                      backgroundColor: 'rgba(225, 6, 0, 0.1)',
                      border: '1px solid #e10600',
                      borderRadius: '8px',
                      color: '#e10600',
                      cursor: 'pointer',
                      fontSize: '16px',
                      transition: '0.3s',
                      fontWeight: 'bold'
                    }}
                    onMouseOver={(e) => e.target.style.backgroundColor = 'rgba(225, 6, 0, 0.3)'}
                    onMouseOut={(e) => e.target.style.backgroundColor = 'rgba(225, 6, 0, 0.1)'}
                  >
                    {girl.funcionaria}
                  </button>
                ))
              ) : (
                <p style={{ color: '#ff4444', gridColumn: 'span 2' }}>
                  Nenhuma funcionária registrada na página de Drinks!
                </p>
              )}
            </div>

            <button
              onClick={() => {
                setIsCommissionModalOpen(false);
                setPendingCommissionItem(null);
              }}
              style={{
                marginTop: '30px',
                padding: '12px 30px',
                backgroundColor: 'transparent',
                border: '1px solid #ff4444',
                color: '#ff4444',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '16px',
                fontWeight: 'bold'
              }}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Modal de Senha para cancelar/reduzir produto */}
      {senhaModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.9)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 2100,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: '#1a1a1a',
            border: '2px solid #e10600',
            borderRadius: '15px',
            padding: '30px',
            width: '100%',
            maxWidth: '420px',
            textAlign: 'center',
            boxShadow: '0 0 30px rgba(225, 6, 0, 0.2)'
          }}>
            <h2 style={{ color: '#e10600', marginBottom: '15px', fontSize: '22px' }}>
              🔒 Senha necessária
            </h2>
            <p style={{ color: 'white', marginBottom: '20px', fontSize: '15px' }}>
              Informe a senha para {senhaModal.tipo === 'qtd' ? 'reduzir a quantidade' : 'cancelar o produto'}:
            </p>
            <form
              autoComplete="off"
              onSubmit={(e) => {
                e.preventDefault();
                validarSenhaCancelamento();
              }}
            >
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                autoComplete="new-password"
                name="senha-cancelamento-item"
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
                  padding: '12px',
                  borderRadius: '8px',
                  border: '2px solid #e10600',
                  backgroundColor: 'rgba(0, 0, 0, 0.7)',
                  color: '#e10600',
                  fontSize: '18px',
                  textAlign: 'center',
                  letterSpacing: '4px'
                }}
              />
            </form>
            {senhaErro && (
              <div style={{ color: '#ff5c5c', marginTop: '10px', fontSize: '13px' }}>
                {senhaErro}
              </div>
            )}
            <div style={{ display: 'flex', gap: '12px', marginTop: '25px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={validarSenhaCancelamento}
                style={{
                  padding: '12px 30px',
                  backgroundColor: '#e10600',
                  border: 'none',
                  color: '#000',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '16px',
                  fontWeight: 'bold'
                }}
              >
                Confirmar
              </button>
              <button
                onClick={() => {
                  setSenhaModal(null);
                  setSenhaInput('');
                  setSenhaErro('');
                }}
                style={{
                  padding: '12px 30px',
                  backgroundColor: 'transparent',
                  border: '1px solid #ff4444',
                  color: '#ff4444',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '16px',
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

export default Comandas;

