import { useStore } from '@/store/useStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { formatCurrency } from '@/lib/utils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useMemo } from 'react';
import { Users, DollarSign, TrendingUp, Activity } from 'lucide-react';

export default function Dashboard() {
  const { transactions, services, collaborators } = useStore();

  const stats = useMemo(() => {
    const totalRevenue = transactions.reduce((acc, t) => acc + t.final_price, 0);
    const totalCommission = transactions.reduce((acc, t) => acc + t.total_commission_value, 0);
    const netRevenue = totalRevenue - totalCommission;
    const count = transactions.length;

    return { totalRevenue, totalCommission, netRevenue, count };
  }, [transactions]);

  const serviceData = useMemo(() => {
    const counts: Record<string, number> = {};
    transactions.forEach(t => {
      const serviceName = services.find(s => s.id === t.service_id)?.name || 'Desconhecido';
      counts[serviceName] = (counts[serviceName] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [transactions, services]);

  const collaboratorData = useMemo(() => {
    const earnings: Record<string, number> = {};
    
    transactions.forEach(t => {
      if (t.transaction_collaborators && t.transaction_collaborators.length > 0) {
        // New structure
        t.transaction_collaborators.forEach(tc => {
          const collabName = collaborators.find(c => c.id === tc.collaborator_id)?.name || 'Desconhecido';
          earnings[collabName] = (earnings[collabName] || 0) + tc.commission_value;
        });
      } else if ((t as any).collaborator_ids) {
        // Fallback for old data structure (if any exists in local storage)
        const oldIds = (t as any).collaborator_ids as string[];
        const commissionPerPerson = t.total_commission_value / (oldIds.length || 1);
        oldIds.forEach(cId => {
          const collabName = collaborators.find(c => c.id === cId)?.name || 'Desconhecido';
          earnings[collabName] = (earnings[collabName] || 0) + commissionPerPerson;
        });
      }
    });

    return Object.entries(earnings)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [transactions, collaborators]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
      
      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Faturamento Total</CardTitle>
            <DollarSign className="h-4 w-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{formatCurrency(stats.totalRevenue)}</div>
            <p className="text-xs text-slate-500">+20.1% em relação ao mês anterior</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Comissões a Pagar</CardTitle>
            <Users className="h-4 w-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{formatCurrency(stats.totalCommission)}</div>
            <p className="text-xs text-slate-500">Total acumulado pendente</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Lucro Líquido</CardTitle>
            <TrendingUp className="h-4 w-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{formatCurrency(stats.netRevenue)}</div>
            <p className="text-xs text-slate-500">Após dedução de comissões</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Vendas Realizadas</CardTitle>
            <Activity className="h-4 w-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{stats.count}</div>
            <p className="text-xs text-slate-500">Serviços concluídos</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        {/* Chart */}
        <Card className="col-span-4 min-w-0">
          <CardHeader>
            <CardTitle>Serviços Mais Populares</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            <div className="h-[300px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={serviceData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis 
                    dataKey="name" 
                    stroke="#64748b" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                  />
                  <YAxis 
                    stroke="#64748b" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={(value) => `${value}`} 
                  />
                  <Tooltip 
                    cursor={{ fill: '#f1f5f9' }}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                    {serviceData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={['#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe', '#dbeafe'][index % 5]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Commission Table */}
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Comissões por Colaborador</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {collaboratorData.map((item, index) => (
                <div key={index} className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                  <div className="flex items-center space-x-4">
                    <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-xs">
                      {item.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium leading-none text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500 mt-1">Acumulado</p>
                    </div>
                  </div>
                  <div className="font-bold text-slate-900">{formatCurrency(item.value)}</div>
                </div>
              ))}
              {collaboratorData.length === 0 && (
                <p className="text-sm text-slate-500 text-center py-4">Nenhum dado disponível.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
