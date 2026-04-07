import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { History, XCircle, Search } from 'lucide-react';

export default function SalesHistory() {
  const [sales, setSales] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    fetchSales();
  }, []);

  const fetchSales = async () => {
    // Busca as vendas em ordem decrescente, incluindo dados de clientes e itens
    const { data } = await supabase
      .from('sales')
      .select(`
        id,
        total_amount,
        created_at,
        customers ( name ),
        sale_items (
          quantity,
          price_at_sale,
          battery_id,
          batteries ( brand, model, amperage )
        )
      `)
      .order('created_at', { ascending: false });
    
    if (data) setSales(data);
  };

  const handleCancelSale = async (sale) => {
    const confirmCancel = window.confirm(`Tem certeza que deseja cancelar esta venda de R$ ${sale.total_amount}? Os produtos retornarão ao estoque original.`);
    if (!confirmCancel) return;

    setIsProcessing(true);

    try {
      // 1. Devolver itens ao estoque
      for (const item of sale.sale_items) {
        if (item.battery_id) {
          // Busca o estoque atual da bateria
          const { data: batteryData } = await supabase
            .from('batteries')
            .select('stock_quantity')
            .eq('id', item.battery_id)
            .single();

          if (batteryData) {
            const newStock = batteryData.stock_quantity + item.quantity;
            // Atualiza com novo estoque
            await supabase
              .from('batteries')
              .update({ stock_quantity: newStock })
              .eq('id', item.battery_id);
          }
        }
      }

      // 2. Apagar os itens da venda (sale_items)
      await supabase.from('sale_items').delete().eq('sale_id', sale.id);

      // 3. Apagar o registro da venda (sales)
      await supabase.from('sales').delete().eq('id', sale.id);

      alert('Venda cancelada e itens devolvidos ao estoque com sucesso!');
      fetchSales(); // Atualiza a lista
    } catch (error) {
      console.error(error);
      alert('Erro crítico ao cancelar a venda.');
    } finally {
      setIsProcessing(false);
    }
  };

  const filteredSales = sales.filter(s => {
    const customerName = s.customers?.name || 'venda anônima';
    return customerName.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-2xl">Histórico de Vendas</h1>
          <p className="text-muted">Acompanhe e gerencie as transações realizadas.</p>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <Search className="text-muted" />
          <input 
            className="form-control" 
            placeholder="Buscar transação pelo nome do cliente..." 
            style={{ border: 'none', background: 'transparent' }} 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="glass-panel" style={{ overflowX: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th>Data/Hora</th>
              <th>Cliente</th>
              <th>Itens da Venda</th>
              <th>Total</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {filteredSales.map((s) => (
              <tr key={s.id}>
                <td>{new Date(s.created_at).toLocaleString()}</td>
                <td><strong>{s.customers?.name || 'Venda Anônima'}</strong></td>
                <td>
                  {s.sale_items?.map((item, idx) => (
                    <div key={idx} style={{ fontSize: '0.85rem' }}>
                      <span className="text-muted">{item.quantity}x</span> {item.batteries?.brand} {item.batteries?.model} (R$ {item.price_at_sale})
                    </div>
                  ))}
                </td>
                <td className="font-bold" style={{ color: 'var(--secondary)' }}>
                  R$ {s.total_amount}
                </td>
                <td>
                  <button 
                    className="btn btn-outline" 
                    style={{ padding: '0.4rem', border: 'none', color: 'var(--danger)' }} 
                    onClick={() => handleCancelSale(s)}
                    disabled={isProcessing}
                    title="Cancelar Venda"
                  >
                    <XCircle size={18} />
                  </button>
                </td>
              </tr>
            ))}
            {filteredSales.length === 0 && (
              <tr><td colSpan="5" className="text-center text-muted" style={{padding:'2rem'}}>Nenhuma venda encontrada.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
