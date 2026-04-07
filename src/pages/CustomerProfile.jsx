import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { ArrowLeft, User, Car, Calendar, ShoppingBag } from 'lucide-react';

export default function CustomerProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState(null);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    const { data: customerData } = await supabase.from('customers').select('*').eq('id', id).single();
    if (customerData) setCustomer(customerData);

    const { data: salesData } = await supabase
      .from('sales')
      .select(`
        *,
        sale_items (
          quantity,
          price_at_sale,
          batteries ( brand, model, amperage )
        )
      `)
      .eq('customer_id', id)
      .order('created_at', { ascending: false });
    
    if (salesData) setSales(salesData);
    setLoading(false);
  };

  if (loading) return <div style={{ padding: '2rem' }}>Carregando...</div>;
  if (!customer) return <div style={{ padding: '2rem' }}>Cliente não encontrado.</div>;

  const totalSpent = sales.reduce((acc, s) => acc + Number(s.total_amount), 0);

  return (
    <div>
      <div className="page-header" style={{ marginBottom: '1rem' }}>
        <button className="btn btn-outline" onClick={() => navigate(-1)}>
          <ArrowLeft size={18} /> Voltar
        </button>
      </div>

      <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', gap: '2rem', alignItems: 'flex-start' }}>
          <div style={{ background: 'var(--primary)', padding: '1.5rem', borderRadius: '50%' }}>
            <User size={48} color="#fff" />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl mb-4">{customer.name}</h1>
            <div className="grid-cols-3">
              <div>
                <p className="text-muted"><Car size={16} style={{verticalAlign: 'bottom', marginRight: 4}}/>Veículo</p>
                <p className="font-bold">{customer.vehicle_make_model || 'Não informado'}</p>
              </div>
              <div>
                <p className="text-muted"><Calendar size={16} style={{verticalAlign: 'bottom', marginRight: 4}}/>Ano</p>
                <p className="font-bold">{customer.vehicle_year || 'Não informado'}</p>
              </div>
              <div>
                <p className="text-muted"><ShoppingBag size={16} style={{verticalAlign: 'bottom', marginRight: 4}}/>Total Gasto</p>
                <p className="font-bold" style={{color: 'var(--secondary)'}}>R$ {totalSpent.toFixed(2)}</p>
              </div>
            </div>
            <div className="mt-4">
              <p className="text-muted">Telefone: <span style={{color:'var(--text-main)'}}>{customer.phone || 'Sem telefone'}</span></p>
              <p className="text-muted mt-4">Cadastrado em: {new Date(customer.created_at).toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      </div>

      <h2 className="text-xl mb-4">Histórico de Compras</h2>
      <div className="glass-panel" style={{ overflowX: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Itens</th>
              <th>Valor Total</th>
            </tr>
          </thead>
          <tbody>
            {sales.map(s => (
              <tr key={s.id}>
                <td>{new Date(s.created_at).toLocaleString()}</td>
                <td>
                  {s.sale_items?.map(si => (
                    <div key={si.id} style={{fontSize: '0.85rem'}}>
                      {si.quantity}x {si.batteries?.brand} {si.batteries?.model} (R$ {si.price_at_sale})
                    </div>
                  ))}
                </td>
                <td className="font-bold">R$ {s.total_amount}</td>
              </tr>
            ))}
            {sales.length === 0 && (
              <tr><td colSpan="3" className="text-center text-muted" style={{padding:'2rem'}}>Nenhum histórico de compra.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
