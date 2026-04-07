import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { ShoppingCart, Zap, Trash2, Plus } from 'lucide-react';

export default function POS() {
  const [batteries, setBatteries] = useState([]);
  const [customers, setCustomers] = useState([]);
  
  const [cart, setCart] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [customerFormData, setCustomerFormData] = useState({
    name: '', phone: '', vehicle_make_model: '', vehicle_year: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const { data: bData } = await supabase.from('batteries').select('*').gt('stock_quantity', 0);
    const { data: cData } = await supabase.from('customers').select('*');
    if (bData) setBatteries(bData);
    if (cData) setCustomers(cData);
  };

  const addToCart = (battery) => {
    const existing = cart.find(i => i.id === battery.id);
    if (existing) {
      setCart(cart.map(i => i.id === battery.id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setCart([...cart, { ...battery, quantity: 1 }]);
    }
  };

  const removeFromCart = (id) => {
    setCart(cart.filter(i => i.id !== id));
  };

  const total = cart.reduce((acc, curr) => acc + (curr.selling_price * curr.quantity), 0);

  const processCheckout = async (customerIdToUse = selectedCustomerId) => {
    setIsProcessing(true);
    
    // 1. Create Sale
    const { data: saleData, error: saleError } = await supabase
      .from('sales')
      .insert([{ customer_id: customerIdToUse || null, total_amount: total }])
      .select('*')
      .single();

    if (saleError || !saleData) {
      alert('Erro ao finalizar venda');
      setIsProcessing(false);
      return;
    }

    // 2. Insert Items and decrease stock
    for (const item of cart) {
      await supabase.from('sale_items').insert([{
        sale_id: saleData.id,
        battery_id: item.id,
        quantity: item.quantity,
        price_at_sale: item.selling_price
      }]);
      
      const newStock = item.stock_quantity - item.quantity;
      await supabase.from('batteries').update({ stock_quantity: newStock }).eq('id', item.id);
    }

    alert('Venda finalizada com sucesso!');
    setCart([]);
    setSelectedCustomerId('');
    setCustomerSearchTerm('');
    fetchData(); // refresh stock
    setIsProcessing(false);
    setIsCustomerModalOpen(false);
  };

  const handleCheckoutClick = () => {
    if (cart.length === 0) return;
    
    let idToUse = selectedCustomerId;
    if (!idToUse && customerSearchTerm) {
      const found = customers.find(c => c.name.toLowerCase() === customerSearchTerm.toLowerCase());
      if (found) idToUse = found.id;
    }

    if (!idToUse) {
      setIsCustomerModalOpen(true);
    } else {
      processCheckout(idToUse);
    }
  };

  const handleQuickCustomerSubmit = async (e) => {
    e.preventDefault();
    setIsProcessing(true);
    const { data: newCustomer, error } = await supabase
      .from('customers')
      .insert([customerFormData])
      .select('*')
      .single();
    
    if (newCustomer) {
      setCustomerFormData({ name: '', phone: '', vehicle_make_model: '', vehicle_year: '' });
      await fetchData(); // refresh customers list
      await processCheckout(newCustomer.id);
    } else {
      alert('Erro ao registrar cliente');
      setIsProcessing(false);
    }
  };

  return (
    <div style={{ display: 'flex', gap: '2rem', height: '100%' }}>
      {/* Products Selection */}
      <div style={{ flex: 2, display: 'flex', flexDirection: 'column' }}>
        <h1 className="text-2xl mb-4"><Zap style={{verticalAlign: 'middle', marginRight:'5px', color:'var(--accent)'}} /> Painel de Vendas</h1>
        
        <div className="grid-cols-3">
          {batteries.map(battery => (
            <div key={battery.id} className="glass-panel" style={{ padding: '1.5rem', cursor: 'pointer' }} onClick={() => addToCart(battery)}>
              <h3 style={{ margin: 0, color: 'var(--primary)', fontSize: '1.2rem' }}>{battery.brand}</h3>
              <p className="text-muted" style={{ margin: '0.5rem 0' }}>{battery.model} - {battery.amperage}Ah</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
                <span style={{ fontSize: '1.25rem', fontWeight: 600 }}>R$ {battery.selling_price}</span>
                <button className="btn btn-primary" style={{ padding: '0.4rem 0.8rem' }}><Plus size={16}/></button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Shopping Cart */}
      <div className="glass-panel" style={{ flex: 1, padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
        <h2 className="text-xl mb-4" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ShoppingCart /> Carrinho
        </h2>

        <div className="form-group" style={{ position: 'relative' }}>
          <label className="form-label">Vincular Cliente (Opcional)</label>
          <input 
            className="form-control" 
            placeholder="Pesquise o nome do cliente..."
            value={customerSearchTerm}
            onFocus={() => setShowCustomerDropdown(true)}
            onBlur={() => setTimeout(() => setShowCustomerDropdown(false), 200)}
            onChange={(e) => {
              setCustomerSearchTerm(e.target.value);
              setSelectedCustomerId('');
              setShowCustomerDropdown(true);
            }}
          />
          
          {showCustomerDropdown && (
            <div style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              background: 'var(--bg-panel)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              marginTop: '4px',
              maxHeight: '200px',
              overflowY: 'auto',
              zIndex: 50,
              boxShadow: '0 10px 25px rgba(0,0,0,0.5)'
            }}>
              {customers.filter(c => c.name.toLowerCase().includes(customerSearchTerm.toLowerCase())).map(c => (
                <div 
                  key={c.id}
                  style={{ padding: '0.75rem 1rem', cursor: 'pointer', borderBottom: '1px solid rgba(255,255,255,0.05)', transition: 'background 0.2s' }}
                  onClick={() => {
                    setCustomerSearchTerm(c.name);
                    setSelectedCustomerId(c.id);
                    setShowCustomerDropdown(false);
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <div style={{ fontWeight: '600', color: 'var(--text-main)' }}>{c.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{c.vehicle_make_model || 'Sem veículo'}</div>
                </div>
              ))}
              {customers.filter(c => c.name.toLowerCase().includes(customerSearchTerm.toLowerCase())).length === 0 && (
                <div style={{ padding: '1rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                  Nenhum cliente encontrado.
                </div>
              )}
            </div>
          )}
        </div>

        <div style={{ flex: 1, overflowY: 'auto', borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)', margin: '1rem 0', padding: '1rem 0' }}>
          {cart.length === 0 ? (
            <p className="text-muted text-center" style={{ paddingTop: '2rem' }}>Carrinho vazio</p>
          ) : (
            cart.map(item => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div>
                  <h4 style={{ margin: 0 }}>{item.brand} {item.model}</h4>
                  <span className="text-muted" style={{ fontSize: '0.875rem' }}>{item.quantity}x R$ {item.selling_price}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <strong>R$ {(item.quantity * item.selling_price).toFixed(2)}</strong>
                  <button className="btn btn-outline" style={{ border: 'none', padding: '0.5rem', color: 'var(--danger)' }} onClick={() => removeFromCart(item.id)}>
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontSize: '1.25rem', fontWeight: 600 }}>
            <span>Total:</span>
            <span>R$ {total.toFixed(2)}</span>
          </div>
          <button 
            className="btn btn-accent" 
            style={{ width: '100%', fontSize: '1.1rem', padding: '1rem' }}
            disabled={cart.length === 0 || isProcessing}
            onClick={handleCheckoutClick}
          >
            {isProcessing ? 'Processando...' : 'Finalizar Venda'}
          </button>
        </div>
      </div>

      {isCustomerModalOpen && (
        <div className="modal-overlay" onClick={() => setIsCustomerModalOpen(false)}>
          <div className="modal-content glass-panel" style={{ padding: '2rem' }} onClick={e => e.stopPropagation()}>
            <h2 className="text-xl mb-4">Cliente não selecionado</h2>
            <p className="text-muted mb-4">Deseja cadastrar o cliente para histórico ou seguir de forma anônima?</p>
            
            <form onSubmit={handleQuickCustomerSubmit}>
              <div className="form-group">
                <label className="form-label">Nome Completo</label>
                <input required className="form-control" value={customerFormData.name} onChange={e => setCustomerFormData({...customerFormData, name: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Telefone</label>
                <input className="form-control" value={customerFormData.phone} onChange={e => setCustomerFormData({...customerFormData, phone: e.target.value})} />
              </div>
              <div className="grid-cols-2">
                <div className="form-group">
                  <label className="form-label">Veículo (Marca/Modelo)</label>
                  <input className="form-control" value={customerFormData.vehicle_make_model} onChange={e => setCustomerFormData({...customerFormData, vehicle_make_model: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Ano do Veículo</label>
                  <input className="form-control" value={customerFormData.vehicle_year} onChange={e => setCustomerFormData({...customerFormData, vehicle_year: e.target.value})} />
                </div>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => processCheckout(null)}>Vender Sem Cadastro</button>
                <button type="submit" className="btn btn-primary" disabled={isProcessing}>{isProcessing ? 'Processando...' : 'Cadastrar e Finalizar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
