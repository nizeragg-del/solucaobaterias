import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Battery, Users, ShoppingCart, Zap, History } from 'lucide-react';

export default function Sidebar() {
  const navigate = useNavigate();
  const links = [
    { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={20} /> },
    { name: 'Estoque (Baterias)', path: '/inventory', icon: <Battery size={20} /> },
    { name: 'Clientes', path: '/customers', icon: <Users size={20} /> },
    { name: 'Vendas (PDV)', path: '/pos', icon: <ShoppingCart size={20} /> },
    { name: 'Histórico de Vendas', path: '/sales-history', icon: <History size={20} /> },
  ];

  return (
    <aside className="sidebar">
      <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div style={{ 
          background: 'linear-gradient(135deg, var(--accent), #d97706)',
          color: '#fff',
          padding: '0.5rem',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Zap size={24} />
        </div>
        <h2 style={{ fontSize: '1.25rem', marginBottom: 0 }}>Solução Baterias</h2>
      </div>

      <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {links.map((link) => (
          <NavLink 
            key={link.path} 
            to={link.path}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              color: isActive ? '#fff' : 'var(--text-muted)',
              background: isActive ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
              textDecoration: 'none',
              fontWeight: isActive ? '600' : '400',
              borderLeft: isActive ? '3px solid var(--primary)' : '3px solid transparent',
              transition: 'all 0.2s ease'
            })}
          >
            {link.icon}
            {link.name}
          </NavLink>
        ))}
      </nav>

      <div style={{ marginTop: 'auto' }}>
        <button 
          className="btn btn-accent" 
          style={{ width: '100%' }}
          onClick={() => navigate('/pos')}
        >
          <Zap size={18} />
          Venda Rápida
        </button>
      </div>
    </aside>
  );
}
