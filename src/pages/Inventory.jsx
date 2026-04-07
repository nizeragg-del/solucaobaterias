import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Search, Edit2, Trash2 } from 'lucide-react';

export default function Inventory() {
  const [batteries, setBatteries] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    brand: '', model: '', amperage: '', cca: '', dimensions: '', pole_position: 'Right', cost_price: '', selling_price: '', stock_quantity: ''
  });

  useEffect(() => {
    fetchBatteries();
  }, []);

  const fetchBatteries = async () => {
    const { data } = await supabase.from('batteries').select('*').order('created_at', { ascending: false });
    if (data) setBatteries(data);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editingId) {
      await supabase.from('batteries').update(formData).eq('id', editingId);
    } else {
      await supabase.from('batteries').insert([formData]);
    }
    setIsModalOpen(false);
    setEditingId(null);
    setFormData({ brand: '', model: '', amperage: '', cca: '', dimensions: '', pole_position: 'Right', cost_price: '', selling_price: '', stock_quantity: '' });
    fetchBatteries();
  };

  const handleEdit = (battery) => {
    setFormData({
      brand: battery.brand, model: battery.model, amperage: battery.amperage, 
      cca: battery.cca, dimensions: battery.dimensions || '', 
      pole_position: battery.pole_position, cost_price: battery.cost_price, 
      selling_price: battery.selling_price, stock_quantity: battery.stock_quantity
    });
    setEditingId(battery.id);
    setIsModalOpen(true);
  };
  
  const filteredBatteries = batteries.filter(b => 
    `${b.brand} ${b.model}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-2xl">Estoque de Baterias</h1>
          <p className="text-muted">Gerencie suas baterias cadastradas.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} /> Cadastrar Nova
        </button>
      </div>

      <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <Search className="text-muted" />
          <input 
            className="form-control" 
            placeholder="Buscar por marca ou modelo..." 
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
              <th>Marca/Modelo</th>
              <th>Ah / CCA</th>
              <th>Polo</th>
              <th>Preço Venda</th>
              <th>Estoque</th>
              <th>Status</th>
              <th>Ação</th>
            </tr>
          </thead>
          <tbody>
            {filteredBatteries.map((b) => (
              <tr key={b.id}>
                <td><strong>{b.brand}</strong> <br/><span className="text-muted">{b.model}</span></td>
                <td>{b.amperage}Ah / {b.cca}</td>
                <td>{b.pole_position === 'Right' ? 'Direito' : 'Esquerdo'}</td>
                <td>R$ {b.selling_price}</td>
                <td>{b.stock_quantity} un</td>
                <td>
                  {b.stock_quantity > 0 ? 
                    <span className="badge badge-success">Em Estoque</span> : 
                    <span className="badge badge-warning">Sem Estoque</span>
                  }
                </td>
                <td>
                  <button className="btn btn-outline" style={{ padding: '0.4rem', border: 'none' }} onClick={() => handleEdit(b)}>
                    <Edit2 size={16} className="text-muted" />
                  </button>
                </td>
              </tr>
            ))}
            {filteredBatteries.length === 0 && (
              <tr><td colSpan="7" className="text-center text-muted" style={{padding:'2rem'}}>Nenhuma bateria encontrada.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content glass-panel" style={{ padding: '2rem' }} onClick={e => e.stopPropagation()}>
            <h2 className="text-xl mb-4">{editingId ? 'Editar Bateria' : 'Nova Bateria'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="grid-cols-2">
                <div className="form-group">
                  <label className="form-label">Marca (ex: Moura)</label>
                  <input required className="form-control" value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Modelo</label>
                  <input required className="form-control" value={formData.model} onChange={e => setFormData({...formData, model: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Amperagem (Ah)</label>
                  <input required type="number" step="0.1" className="form-control" value={formData.amperage} onChange={e => setFormData({...formData, amperage: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">CCA</label>
                  <input required type="number" className="form-control" value={formData.cca} onChange={e => setFormData({...formData, cca: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Dimensões</label>
                  <input className="form-control" value={formData.dimensions} onChange={e => setFormData({...formData, dimensions: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Posição do Polo</label>
                  <select className="form-control" value={formData.pole_position} onChange={e => setFormData({...formData, pole_position: e.target.value})}>
                    <option value="Right">Direito (+)</option>
                    <option value="Left">Esquerdo (+)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Preço Custo (R$)</label>
                  <input required type="number" step="0.01" className="form-control" value={formData.cost_price} onChange={e => setFormData({...formData, cost_price: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Preço Venda (R$)</label>
                  <input required type="number" step="0.01" className="form-control" value={formData.selling_price} onChange={e => setFormData({...formData, selling_price: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estoque Inicial</label>
                  <input required type="number" className="form-control" value={formData.stock_quantity} onChange={e => setFormData({...formData, stock_quantity: e.target.value})} />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => { setIsModalOpen(false); setEditingId(null); }}>Cancelar</button>
                <button type="submit" className="btn btn-primary">{editingId ? 'Salvar Alterações' : 'Salvar Bateria'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
