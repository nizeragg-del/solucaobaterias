import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Search, ChevronRight, Edit2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Customers() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '', phone: '', vehicle_make_model: '', vehicle_year: ''
  });

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    const { data } = await supabase.from('customers').select('*').order('created_at', { ascending: false });
    if (data) setCustomers(data);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editingId) {
      await supabase.from('customers').update(formData).eq('id', editingId);
    } else {
      await supabase.from('customers').insert([formData]);
    }
    setIsModalOpen(false);
    setEditingId(null);
    setFormData({ name: '', phone: '', vehicle_make_model: '', vehicle_year: '' });
    fetchCustomers();
  };

  const handleEdit = (e, customer) => {
    e.stopPropagation(); // prevent row click
    setFormData({
      name: customer.name,
      phone: customer.phone || '',
      vehicle_make_model: customer.vehicle_make_model || '',
      vehicle_year: customer.vehicle_year || ''
    });
    setEditingId(customer.id);
    setIsModalOpen(true);
  };

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-2xl">Clientes</h1>
          <p className="text-muted">Lista de clientes e veículos.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} /> Novo Cliente
        </button>
      </div>

      <div className="glass-panel" style={{ padding: '1rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <Search className="text-muted" />
          <input 
            className="form-control" 
            placeholder="Buscar cliente por nome..." 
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
              <th>Nome</th>
              <th>Telefone</th>
              <th>Veículo / Modelo</th>
              <th>Ano</th>
              <th>Data de Cadastro</th>
              <th>Ação</th>
            </tr>
          </thead>
          <tbody>
            {filteredCustomers.map((c) => (
              <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/customers/${c.id}`)}>
                <td><strong>{c.name}</strong></td>
                <td>{c.phone || '-'}</td>
                <td>{c.vehicle_make_model || '-'}</td>
                <td>{c.vehicle_year || '-'}</td>
                <td>{new Date(c.created_at).toLocaleDateString()}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button className="btn btn-outline" style={{ padding: '0.4rem', border: 'none' }} onClick={(e) => handleEdit(e, c)}>
                      <Edit2 size={16} className="text-muted" />
                    </button>
                    <ChevronRight size={18} className="text-muted" />
                  </div>
                </td>
              </tr>
            ))}
            {filteredCustomers.length === 0 && (
              <tr><td colSpan="6" className="text-center text-muted" style={{padding:'2rem'}}>Nenhum cliente cadastrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content glass-panel" style={{ padding: '2rem' }} onClick={e => e.stopPropagation()}>
            <h2 className="text-xl mb-4">{editingId ? 'Editar Cliente' : 'Cadastrar Novo Cliente'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Nome Completo</label>
                <input required className="form-control" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">Telefone (Whatsapp)</label>
                <input className="form-control" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
              </div>
              <div className="grid-cols-2">
                <div className="form-group">
                  <label className="form-label">Marca e Modelo do Veículo</label>
                  <input className="form-control" placeholder="Ex: VW Gol, Ford Ka..." value={formData.vehicle_make_model} onChange={e => setFormData({...formData, vehicle_make_model: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Ano do Veículo</label>
                  <input className="form-control" value={formData.vehicle_year} onChange={e => setFormData({...formData, vehicle_year: e.target.value})} />
                </div>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => { setIsModalOpen(false); setEditingId(null); }}>Cancelar</button>
                <button type="submit" className="btn btn-primary">{editingId ? 'Salvar Alterações' : 'Salvar Cliente'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
