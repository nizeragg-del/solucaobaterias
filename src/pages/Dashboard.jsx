import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Users, Battery, DollarSign, TrendingUp, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { subDays, subMonths, format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ totalSales: 0, batteriesSold: 0, customersCount: 0, lowStockCount: 0 });
  const [chartData, setChartData] = useState([]);
  const [recentSales, setRecentSales] = useState([]);
  const [timeFilter, setTimeFilter] = useState('week'); // week, month, year

  useEffect(() => {
    fetchStats();
    fetchRecentSales();
  }, []);

  useEffect(() => {
    fetchChartData(timeFilter);
  }, [timeFilter]);

  const fetchStats = async () => {
    const { count: customersCount } = await supabase.from('customers').select('*', { count: 'exact', head: true });
    
    // Total sales ever
    const { data: salesData } = await supabase.from('sales').select('total_amount');
    const totalSales = salesData?.reduce((acc, curr) => acc + Number(curr.total_amount), 0) || 0;
    
    // Batteries sold today
    const startOfToday = new Date();
    startOfToday.setHours(0,0,0,0);
    const { data: saleItemsData } = await supabase.from('sale_items').select('quantity').gte('created_at', startOfToday.toISOString());
    const batteriesSold = saleItemsData?.reduce((acc, curr) => acc + curr.quantity, 0) || 0;

    const { count: lowStockCount } = await supabase.from('batteries').select('*', { count: 'exact', head: true }).lt('stock_quantity', 5);
    
    setStats({ totalSales, batteriesSold, customersCount: customersCount || 0, lowStockCount: lowStockCount || 0 });
  };

  const fetchChartData = async (filter) => {
    let dateRange = new Date();
    if (filter === 'week') dateRange = subDays(new Date(), 7);
    if (filter === 'month') dateRange = subDays(new Date(), 30);
    if (filter === 'year') dateRange = subMonths(new Date(), 12);

    const { data: salesData } = await supabase
      .from('sales')
      .select('total_amount, created_at')
      .gte('created_at', dateRange.toISOString());
      
    // Group by date
    const grouped = {};
    if (salesData) {
      salesData.forEach(sale => {
        const d = format(parseISO(sale.created_at), filter === 'year' ? 'MMM yy' : 'dd MMM', { locale: ptBR });
        grouped[d] = (grouped[d] || 0) + Number(sale.total_amount);
      });
    }

    const arr = Object.keys(grouped).map(key => ({ date: key, amount: grouped[key] }));
    setChartData(arr);
  };

  const fetchRecentSales = async () => {
    const { data } = await supabase.from('sales')
      .select(`
        id,
        total_amount,
        created_at,
        customers ( name )
      `)
      .order('created_at', { ascending: false })
      .limit(5);
    if (data) setRecentSales(data);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-2xl">Dashboard</h1>
          <p className="text-muted">Bem-vindo(a) ao gerenciador Solução Baterias.</p>
        </div>
        <button className="btn btn-accent" onClick={() => navigate('/pos')}>
          <Zap size={18} /> Nova Venda Rápida
        </button>
      </div>

      <div className="grid-cols-4 mb-4">
        {/* Same cards as before */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <p className="text-muted" style={{ fontSize: '0.875rem' }}>Faturamento</p>
              <h2 style={{ fontSize: '1.75rem', marginTop: '0.5rem' }}>R$ {stats.totalSales.toFixed(2)}</h2>
            </div>
            <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '0.75rem', borderRadius: '50%', color: 'var(--secondary)' }}>
              <DollarSign size={24} />
            </div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <p className="text-muted" style={{ fontSize: '0.875rem' }}>Baterias Vendidas</p>
              <h2 style={{ fontSize: '1.75rem', marginTop: '0.5rem' }}>{stats.batteriesSold} <span style={{fontSize:'1rem', color:'var(--text-muted)'}}>hoje</span></h2>
            </div>
            <div style={{ background: 'rgba(59, 130, 246, 0.1)', padding: '0.75rem', borderRadius: '50%', color: 'var(--primary)' }}>
              <TrendingUp size={24} />
            </div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <p className="text-muted" style={{ fontSize: '0.875rem' }}>Clientes Cadastrados</p>
              <h2 style={{ fontSize: '1.75rem', marginTop: '0.5rem' }}>{stats.customersCount}</h2>
            </div>
            <div style={{ background: 'rgba(245, 158, 11, 0.1)', padding: '0.75rem', borderRadius: '50%', color: 'var(--accent)' }}>
              <Users size={24} />
            </div>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '1.5rem', borderLeft: stats.lowStockCount > 0 ? '3px solid var(--danger)' : '' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <p className="text-muted" style={{ fontSize: '0.875rem' }}>Estoque Baixo</p>
              <h2 style={{ fontSize: '1.75rem', marginTop: '0.5rem', color: stats.lowStockCount > 0 ? 'var(--danger)' : '' }}>{stats.lowStockCount} items</h2>
            </div>
            <div style={{ background: 'rgba(239, 68, 68, 0.1)', padding: '0.75rem', borderRadius: '50%', color: 'var(--danger)' }}>
              <Battery size={24} />
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '2rem', marginTop: '2rem' }}>
        <div className="glass-panel" style={{ flex: 2, padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
            <h2 className="text-xl">Faturamento</h2>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <select className="form-control" style={{ width: 'auto' }} value={timeFilter} onChange={(e) => setTimeFilter(e.target.value)}>
                <option value="week">Últimos 7 dias</option>
                <option value="month">Últimos 30 dias</option>
                <option value="year">Último ano</option>
              </select>
            </div>
          </div>
          
          <div style={{ width: '100%', height: '300px' }}>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="date" stroke="var(--text-muted)" tick={{fontSize: 12}} />
                  <YAxis stroke="var(--text-muted)" tick={{fontSize: 12}} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--bg-panel)', border: '1px solid var(--border-color)', borderRadius: '8px' }}
                    itemStyle={{ color: 'var(--primary)' }}
                  />
                  <Area type="monotone" dataKey="amount" stroke="var(--primary)" strokeWidth={3} fillOpacity={1} fill="url(#colorAmount)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="text-muted">
                Sem dados para o período
              </div>
            )}
          </div>
        </div>

        <div className="glass-panel" style={{ flex: 1, padding: '2rem' }}>
          <h2 className="text-xl mb-4">Últimas Vendas</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {recentSales.map(sale => (
              <div key={sale.id} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                <div>
                  <p className="font-bold">{sale.customers?.name || 'Venda Anônima'}</p>
                  <p className="text-muted" style={{ fontSize: '0.85rem' }}>{format(parseISO(sale.created_at), "dd/MM/yyyy 'às' HH:mm")}</p>
                </div>
                <div className="font-bold text-xl" style={{ color: 'var(--secondary)' }}>
                  R$ {sale.total_amount}
                </div>
              </div>
            ))}
            {recentSales.length === 0 && <p className="text-muted">Nenhuma venda realizada.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
