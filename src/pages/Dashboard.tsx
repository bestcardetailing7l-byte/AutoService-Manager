import { useStore } from '@/store/useStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { formatCurrency } from '@/lib/utils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Sector } from 'recharts';
import { useMemo, useState } from 'react';
import { Users, DollarSign, TrendingUp, Activity, ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';

export default function Dashboard() {
  const { transactions, services, collaborators } = useStore();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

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
        t.transaction_collaborators.forEach(tc => {
          const collabName = collaborators.find(c => c.id === tc.collaborator_id)?.name || 'Desconhecido';
          earnings[collabName] = (earnings[collabName] || 0) + tc.commission_value;
        });
      } else if ((t as any).collaborator_ids) {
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

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  const colors = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Dashboard</h1>
          <p className="text-slate-400 text-sm">Acompanhe seus resultados e faturamento em tempo real.</p>
        </div>
        <div className="px-4 py-2 glass-panel rounded-lg flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
          <span className="text-sm font-medium text-slate-300">Sistema Online</span>
        </div>
      </div>

      {/* KPI Cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid gap-6 md:grid-cols-2 lg:grid-cols-4"
      >
        <motion.div variants={itemVariants}>
          <Card className="glass-panel-hover">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent z-0"></div>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
              <CardTitle className="text-sm font-medium text-slate-400">Faturamento Total</CardTitle>
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <DollarSign className="h-4 w-4 text-blue-400" />
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-3xl font-bold text-white tracking-tight">{formatCurrency(stats.totalRevenue)}</div>
              <p className="text-xs text-emerald-400 flex items-center mt-1 font-medium">
                <ArrowUpRight className="h-3 w-3 mr-1" />
                +20.1% <span className="text-slate-500 text-xs ml-1 font-normal">este mês</span>
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="glass-panel-hover">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-transparent z-0"></div>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
              <CardTitle className="text-sm font-medium text-slate-400">Comissões a Pagar</CardTitle>
              <div className="p-2 bg-purple-500/10 rounded-lg">
                <Users className="h-4 w-4 text-purple-400" />
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-3xl font-bold text-white tracking-tight">{formatCurrency(stats.totalCommission)}</div>
              <p className="text-xs text-slate-400 mt-1">Total acumulado pendente da equipe</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="glass-panel-hover">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent z-0"></div>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
              <CardTitle className="text-sm font-medium text-slate-400">Lucro Líquido</CardTitle>
              <div className="p-2 bg-emerald-500/10 rounded-lg">
                <TrendingUp className="h-4 w-4 text-emerald-400" />
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-3xl font-bold text-emerald-400 tracking-tight drop-shadow-[0_0_8px_rgba(16,185,129,0.3)]">
                {formatCurrency(stats.netRevenue)}
              </div>
              <p className="text-xs text-slate-400 mt-1">Após dedução total de comissões</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card className="glass-panel-hover overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-pink-500/5 to-transparent z-0"></div>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
              <CardTitle className="text-sm font-medium text-slate-400">Vendas Realizadas</CardTitle>
              <div className="p-2 bg-pink-500/10 rounded-lg">
                <Activity className="h-4 w-4 text-pink-400" />
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-3xl font-bold text-white tracking-tight">{stats.count}</div>
              <p className="text-xs text-slate-400 mt-1">Serviços concluídos no período</p>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid gap-6 md:grid-cols-2 lg:grid-cols-7"
      >
        {/* Chart */}
        <motion.div variants={itemVariants} className="col-span-4 min-w-0">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="text-lg text-slate-100 font-semibold tracking-wide flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                Serviços Mais Populares
              </CardTitle>
            </CardHeader>
            <CardContent className="pl-0 pb-2">
              <div className="h-[320px] w-full min-w-0 pr-4 mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={serviceData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                    <XAxis
                      dataKey="name"
                      stroke="#94a3b8"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      dy={10}
                    />
                    <YAxis
                      stroke="#94a3b8"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => `${value}`}
                      dx={-10}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                        backdropFilter: 'blur(12px)',
                        borderRadius: '12px',
                        border: '1px solid rgba(255,255,255,0.1)',
                        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
                        color: '#f8fafc'
                      }}
                      itemStyle={{ color: '#e2e8f0', fontWeight: 600 }}
                    />
                    <Bar
                      dataKey="count"
                      radius={[6, 6, 0, 0]}
                      onMouseEnter={(_, index) => setActiveIndex(index)}
                      onMouseLeave={() => setActiveIndex(null)}
                      maxBarSize={60}
                    >
                      {serviceData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={colors[index % colors.length]}
                          style={{
                            filter: activeIndex === index ? `drop-shadow(0 0 8px ${colors[index % colors.length]}80)` : 'none',
                            transition: 'all 0.3s ease'
                          }}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Commission Table */}
        <motion.div variants={itemVariants} className="col-span-3">
          <Card className="h-full">
            <CardHeader className="border-b border-white/5 pb-4">
              <CardTitle className="text-lg text-slate-100 font-semibold tracking-wide flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-purple-500"></div>
                Ranking de Comissões
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-5">
                {collaboratorData.map((item, index) => (
                  <div key={index} className="flex items-center justify-between group">
                    <div className="flex items-center space-x-4">
                      <div className="relative">
                        <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${index === 0 ? 'from-amber-400 to-orange-500 shadow-[0_0_10px_rgba(245,158,11,0.3)]' :
                            index === 1 ? 'from-slate-300 to-slate-500' :
                              index === 2 ? 'from-amber-700 to-amber-900' :
                                'from-blue-600 to-indigo-800'
                          } flex items-center justify-center text-white font-bold text-sm border border-white/10 shrink-0 transition-transform group-hover:scale-105`}>
                          {item.name.substring(0, 2).toUpperCase()}
                        </div>
                        {index < 3 && (
                          <div className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-[#0b0f19] flex items-center justify-center border border-white/10 text-[8px] font-bold text-white">
                            {index + 1}
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-200 group-hover:text-blue-400 transition-colors">{item.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{transactions.filter(t => t.transaction_collaborators?.some(tc => tc.collaborator_id === collaborators.find(c => c.name === item.name)?.id)).length} serviços</p>
                      </div>
                    </div>
                    <div className="font-bold text-slate-100 bg-white/5 py-1 px-3 rounded-md border border-white/5 group-hover:bg-white/10 transition-colors">
                      {formatCurrency(item.value)}
                    </div>
                  </div>
                ))}
                {collaboratorData.length === 0 && (
                  <div className="text-center py-12 flex flex-col items-center justify-center border border-dashed border-white/10 rounded-xl bg-white/5">
                    <Users className="h-8 w-8 text-slate-500 mb-2 opacity-50" />
                    <p className="text-sm text-slate-500">Nenhum dado comissionado disponível.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </div>
  );
}
