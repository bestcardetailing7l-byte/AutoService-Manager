import React, { useState } from 'react';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { formatCurrency } from '@/lib/utils';
import { Service, Collaborator, ServiceCommission } from '@/types';
import { Plus, Edit2, Check, X, Shield, Settings2, Users, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

type CollaboratorCommissionType = NonNullable<Collaborator['commission_type']>;

export default function Settings() {
  const {
    services,
    collaborators,
    addService,
    updateService,
    deleteService,
    addCollaborator,
    updateCollaborator,
    deleteCollaborator
  } = useStore();

  const [activeTab, setActiveTab] = useState<'services' | 'collaborators'>('services');

  // Service Form State
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [serviceName, setServiceName] = useState('');
  const [serviceCategory, setServiceCategory] = useState('');
  const [servicePrice, setServicePrice] = useState<number>(0);
  const [serviceCommissions, setServiceCommissions] = useState<ServiceCommission[]>([]);

  // Collaborator Form State
  const [editingCollaborator, setEditingCollaborator] = useState<Collaborator | null>(null);
  const [collabName, setCollabName] = useState('');
  const [collabType, setCollabType] = useState<CollaboratorCommissionType>('stage');
  const [collabValue, setCollabValue] = useState<number>(0);

  // --- Handlers for Services ---
  const handleServiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const serviceData = {
      name: serviceName,
      category: serviceCategory,
      default_price: servicePrice,
      commissions: serviceCommissions
    };

    if (editingService) {
      updateService(editingService.id, serviceData);
    } else {
      addService(serviceData);
    }

    resetServiceForm();
  };

  const editServiceAction = (service: Service) => {
    setEditingService(service);
    setServiceName(service.name);
    setServiceCategory(service.category);
    setServicePrice(service.default_price);
    setServiceCommissions(service.commissions || []);
  };

  const toggleServiceStatus = (service: Service) => {
    updateService(service.id, { active: !service.active });
  };

  const resetServiceForm = () => {
    setEditingService(null);
    setServiceName('');
    setServiceCategory('');
    setServicePrice(0);
    setServiceCommissions([]);
  };

  const addCommissionStage = () => {
    setServiceCommissions([
      ...serviceCommissions,
      { id: Date.now().toString(), name: '', commission_percent: 0 }
    ]);
  };

  const updateCommissionStage = (index: number, field: keyof ServiceCommission, value: any) => {
    const newCommissions = [...serviceCommissions];
    newCommissions[index] = { ...newCommissions[index], [field]: value };
    setServiceCommissions(newCommissions);
  };

  const removeCommissionStage = (index: number) => {
    setServiceCommissions(serviceCommissions.filter((_, i) => i !== index));
  };


  // --- Handlers for Collaborators ---
  const handleCollabSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const collabData = {
      name: collabName,
      commission_type: collabType,
      commission_value: collabType === 'stage' ? undefined : collabValue
    };

    if (editingCollaborator) {
      updateCollaborator(editingCollaborator.id, collabData);
    } else {
      addCollaborator(collabData);
    }

    resetCollabForm();
  };

  const editCollabAction = (collab: Collaborator) => {
    setEditingCollaborator(collab);
    setCollabName(collab.name);
    setCollabType(collab.commission_type || 'stage');
    setCollabValue(collab.commission_value || 0);
  };

  const toggleCollabStatus = (collab: Collaborator) => {
    updateCollaborator(collab.id, { active: !collab.active });
  };

  const resetCollabForm = () => {
    setEditingCollaborator(null);
    setCollabName('');
    setCollabType('stage');
    setCollabValue(0);
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      <div className="flex items-center gap-3 border-b border-white/10 pb-6">
        <div className="p-3 rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 border border-white/10">
          <Settings2 className="h-6 w-6 text-slate-300" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Configurações</h1>
          <p className="text-slate-400 text-sm">Gerencie os serviços, etapas, e colaboradores do sistema.</p>
        </div>
      </div>

      <div className="flex space-x-2 border-b border-white/10 mb-6">
        <button
          className={`flex items - center gap - 2 px - 6 py - 3 font - medium transition - all relative ${activeTab === 'services'
            ? 'text-blue-400'
            : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 rounded-t-lg'
            } `}
          onClick={() => setActiveTab('services')}
        >
          <Shield className="h-4 w-4" />
          Serviços e Comissões
          {activeTab === 'services' && (
            <motion.div
              layoutId="activeTabBadge"
              className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-blue-500 shadow-[0_-2px_10px_rgba(59,130,246,0.6)]"
            />
          )}
        </button>
        <button
          className={`flex items - center gap - 2 px - 6 py - 3 font - medium transition - all relative ${activeTab === 'collaborators'
            ? 'text-purple-400'
            : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 rounded-t-lg'
            } `}
          onClick={() => setActiveTab('collaborators')}
        >
          <Users className="h-4 w-4" />
          Colaboradores
          {activeTab === 'collaborators' && (
            <motion.div
              layoutId="activeTabBadge"
              className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-purple-500 shadow-[0_-2px_10px_rgba(168,85,247,0.6)]"
            />
          )}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'services' ? (
          <motion.div
            key="services"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            {/* Form Column */}
            <div className="lg:col-span-1 space-y-6">
              <Card className="glass-panel border-blue-500/20 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                <CardHeader className="border-b border-white/5 pb-4 relative z-10">
                  <CardTitle className="text-slate-200 flex items-center gap-2 text-lg">
                    {editingService ? <Edit2 className="h-4 w-4 text-blue-400" /> : <Plus className="h-4 w-4 text-blue-400" />}
                    {editingService ? 'Editar Serviço' : 'Novo Serviço'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 relative z-10">
                  <form onSubmit={handleServiceSubmit} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="s_name">Nome do Serviço</Label>
                      <Input
                        id="s_name"
                        value={serviceName}
                        onChange={(e) => setServiceName(e.target.value)}
                        required
                        placeholder="Ex: Polimento Cristalizado"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="s_category">Categoria</Label>
                      <Input
                        id="s_category"
                        value={serviceCategory}
                        onChange={(e) => setServiceCategory(e.target.value)}
                        required
                        placeholder="Ex: Estética"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="s_price">Preço Padrão (R$)</Label>
                      <Input
                        id="s_price"
                        type="number"
                        min="0"
                        step="0.01"
                        value={servicePrice}
                        onChange={(e) => setServicePrice(parseFloat(e.target.value) || 0)}
                        required
                      />
                    </div>

                    <div className="pt-4 border-t border-white/5">
                      <div className="flex justify-between items-center mb-4">
                        <Label className="text-sm font-semibold text-slate-300">Etapas de Comissão</Label>
                        <Button type="button" variant="outline" size="sm" onClick={addCommissionStage} className="h-8 border-white/10 text-xs bg-white/5 hover:bg-white/10 text-slate-300">
                          <Plus className="h-3 w-3 mr-1" /> Adicionar Etapa
                        </Button>
                      </div>

                      {serviceCommissions.length === 0 && (
                        <p className="text-xs text-slate-500 italic mb-4">Nenhuma etapa definida. Todo o serviço ficará sem comissionamento automático em etapas.</p>
                      )}

                      <div className="space-y-3">
                        {serviceCommissions.map((stage, index) => (
                          <div key={index} className="flex gap-2 items-start bg-[#0b0f19]/50 p-3 rounded-lg border border-white/5">
                            <div className="flex-1 space-y-3">
                              <Input
                                placeholder="Nome da Etapa (Ex: Lavagem)"
                                value={stage.name}
                                onChange={(e) => updateCommissionStage(index, 'name', e.target.value)}
                                required
                                className="h-9 text-sm"
                              />
                              <div className="flex items-center gap-2">
                                <Input
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="0.1"
                                  placeholder="%"
                                  value={stage.commission_percent}
                                  onChange={(e) => updateCommissionStage(index, 'commission_percent', parseFloat(e.target.value) || 0)}
                                  required
                                  className="h-9 text-sm w-24"
                                />
                                <span className="text-xs text-slate-400">% do valor final</span>
                              </div>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-red-400 hover:text-red-300 hover:bg-red-400/10 mt-0.5 shrink-0 rounded-md"
                              onClick={() => removeCommissionStage(index)}
                              title="Remover Etapa"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>

                      {serviceCommissions.length > 0 && (
                        <div className="mt-3 text-xs flex justify-between px-1">
                          <span className="text-slate-400">Total distribuído:</span>
                          <span className={`font - semibold ${serviceCommissions.reduce((a, b) => a + b.commission_percent, 0) > 100 ? 'text-red-400' : 'text-blue-400'} `}>
                            {serviceCommissions.reduce((a, b) => a + b.commission_percent, 0).toFixed(1)}%
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-4 flex gap-3">
                      <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_15px_rgba(37,99,235,0.3)]">
                        {editingService ? 'Atualizar' : 'Salvar Novo'}
                      </Button>
                      {editingService && (
                        <Button type="button" variant="outline" onClick={resetServiceForm} className="border-white/10 hover:bg-white/5 text-slate-300">
                          Cancelar
                        </Button>
                      )}
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>

            {/* List Column */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="glass-panel">
                <CardHeader className="border-b border-white/5 pb-4">
                  <CardTitle className="text-slate-200">Serviços Cadastrados</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/5 bg-white/5 text-slate-300 text-left">
                          <th className="px-6 py-4 font-semibold">Nome</th>
                          <th className="px-6 py-4 font-semibold">Categoria</th>
                          <th className="px-6 py-4 font-semibold">Preço Base</th>
                          <th className="px-6 py-4 font-semibold text-center">Etapas</th>
                          <th className="px-6 py-4 font-semibold text-center">Status</th>
                          <th className="px-6 py-4 font-semibold text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {services.map((service) => (
                          <tr key={service.id} className="border-b border-white/5 transition-colors hover:bg-white/[0.02]">
                            <td className="px-6 py-4 font-medium text-slate-200">{service.name}</td>
                            <td className="px-6 py-4 text-slate-400">{service.category}</td>
                            <td className="px-6 py-4 font-medium text-emerald-400">{formatCurrency(service.default_price)}</td>
                            <td className="px-6 py-4 text-center">
                              <span className="inline-flex items-center justify-center px-2 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 text-xs font-medium">
                                {service.commissions?.length || 0}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <span className={`inline - flex items - center px - 2.5 py - 1 rounded - full text - xs font - medium border ${service.active
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]'
                                : 'bg-slate-800 text-slate-400 border-white/10'
                                } `}>
                                {service.active ? 'Ativo' : 'Inativo'}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => editServiceAction(service)}
                                  className="p-2 rounded-md text-white hover:bg-white/10 transition-colors"
                                  title="Editar Serviço"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /><path d="m15 5 4 4" /></svg>
                                </button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => toggleServiceStatus(service)}
                                  className={`h - 8 px - 2 text - xs font - medium ${service.active ? 'text-amber-400 hover:text-amber-300 hover:bg-amber-400/10' : 'text-emerald-400 hover:text-emerald-300 hover:bg-emerald-400/10'
                                    } `}
                                  title={service.active ? 'Desativar Serviço' : 'Ativar Serviço'}
                                >
                                  {service.active ? 'Desativar' : 'Ativar'}
                                </Button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm('Tem certeza que deseja excluir este serviço? Esta ação não pode ser desfeita.')) {
                                      deleteService(service.id);
                                    }
                                  }}
                                  className="p-2 rounded-md text-white hover:bg-red-500/20 transition-colors"
                                  title="Excluir Serviço"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /><line x1="10" x2="10" y1="11" y2="17" /><line x1="14" x2="14" y1="11" y2="17" /></svg>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {services.length === 0 && (
                          <tr>
                            <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                              Nenhum serviço cadastrado ainda.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="collaborators"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            {/* Form Column */}
            <div className="lg:col-span-1 space-y-6">
              <Card className="glass-panel border-purple-500/20 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                <CardHeader className="border-b border-white/5 pb-4 relative z-10">
                  <CardTitle className="text-slate-200 flex items-center gap-2 text-lg">
                    {editingCollaborator ? <Edit2 className="h-4 w-4 text-purple-400" /> : <Plus className="h-4 w-4 text-purple-400" />}
                    {editingCollaborator ? 'Editar Colaborador' : 'Novo Colaborador'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 relative z-10">
                  <form onSubmit={handleCollabSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="c_name">Nome</Label>
                      <Input
                        id="c_name"
                        value={collabName}
                        onChange={(e) => setCollabName(e.target.value)}
                        required
                        placeholder="Ex: João Silva"
                      />
                    </div>

                    <div className="space-y-2 pt-2 border-t border-white/5">
                      <Label>Regra de Comissão</Label>
                      <div className="space-y-2 mt-2">
                        <label className="flex items-start gap-3 p-3 rounded-lg border border-white/5 bg-[#0b0f19]/40 cursor-pointer hover:bg-white/5 transition-colors group">
                          <input
                            type="radio"
                            name="comm_type"
                            className="mt-1 accent-purple-500"
                            checked={collabType === 'stage'}
                            onChange={() => setCollabType('stage')}
                          />
                          <div>
                            <span className={`block text - sm font - medium ${collabType === 'stage' ? 'text-purple-400' : 'text-slate-300'} `}>Por Etapa de Serviço</span>
                            <span className="block text-xs text-slate-500 mt-0.5">Participa das divisões de comissão definidas em cada serviço.</span>
                          </div>
                        </label>

                        <label className="flex items-start gap-3 p-3 rounded-lg border border-white/5 bg-[#0b0f19]/40 cursor-pointer hover:bg-white/5 transition-colors group">
                          <input
                            type="radio"
                            name="comm_type"
                            className="mt-1 accent-purple-500"
                            checked={collabType === 'gross_revenue'}
                            onChange={() => setCollabType('gross_revenue')}
                          />
                          <div className="flex-1">
                            <span className={`block text - sm font - medium ${collabType === 'gross_revenue' ? 'text-purple-400' : 'text-slate-300'} `}>Porcentagem do Faturamento</span>
                            <span className="block text-xs text-slate-500 mt-0.5 mb-2">Ganha um % do valor final de qualquer venda (Ex: Gerentes).</span>
                            <AnimatePresence>
                              {collabType === 'gross_revenue' && (
                                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                                  <div className="flex items-center gap-2 mt-1">
                                    <Input
                                      type="number" min="0" max="100" step="0.1"
                                      value={collabValue}
                                      onChange={(e) => setCollabValue(parseFloat(e.target.value) || 0)}
                                      className="h-8 text-sm w-24 bg-[#0f172a] border-purple-500/30"
                                      required={collabType === 'gross_revenue'}
                                    />
                                    <span className="text-sm text-slate-400">%</span>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </label>

                        <label className="flex items-start gap-3 p-3 rounded-lg border border-white/5 bg-[#0b0f19]/40 cursor-pointer hover:bg-white/5 transition-colors group">
                          <input
                            type="radio"
                            name="comm_type"
                            className="mt-1 accent-purple-500"
                            checked={collabType === 'per_vehicle'}
                            onChange={() => setCollabType('per_vehicle')}
                          />
                          <div className="flex-1">
                            <span className={`block text - sm font - medium ${collabType === 'per_vehicle' ? 'text-purple-400' : 'text-slate-300'} `}>Fixo por Veículo</span>
                            <span className="block text-xs text-slate-500 mt-0.5 mb-2">Ganha um valor fixo por serviço pago.</span>
                            <AnimatePresence>
                              {collabType === 'per_vehicle' && (
                                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className="text-sm text-slate-400">R$</span>
                                    <Input
                                      type="number" min="0" step="0.5"
                                      value={collabValue}
                                      onChange={(e) => setCollabValue(parseFloat(e.target.value) || 0)}
                                      className="h-8 text-sm w-24 bg-[#0f172a] border-purple-500/30"
                                      required={collabType === 'per_vehicle'}
                                    />
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </label>
                      </div>
                    </div>

                    <div className="pt-4 flex gap-3">
                      <Button type="submit" className="flex-1 bg-purple-600 hover:bg-purple-500 text-white shadow-[0_0_15px_rgba(147,51,234,0.3)]">
                        {editingCollaborator ? 'Atualizar' : 'Salvar Novo'}
                      </Button>
                      {editingCollaborator && (
                        <Button type="button" variant="outline" onClick={resetCollabForm} className="border-white/10 hover:bg-white/5 text-slate-300">
                          Cancelar
                        </Button>
                      )}
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>

            {/* List Column */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="glass-panel">
                <CardHeader className="border-b border-white/5 pb-4">
                  <CardTitle className="text-slate-200">Equipe Cadastrada</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-white/5 bg-white/5 text-slate-300 text-left">
                          <th className="px-6 py-4 font-semibold">Nome</th>
                          <th className="px-6 py-4 font-semibold">Regra de Comissão</th>
                          <th className="px-6 py-4 font-semibold text-center">Status</th>
                          <th className="px-6 py-4 font-semibold text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {collaborators.map((collab) => (
                          <tr key={collab.id} className="border-b border-white/5 transition-colors hover:bg-white/[0.02]">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white font-bold text-xs shadow-[0_0_10px_rgba(168,85,247,0.3)]">
                                  {collab.name.substring(0, 2).toUpperCase()}
                                </div>
                                <div>
                                  <div className="font-medium text-slate-200">{collab.name}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              {(!collab.commission_type || collab.commission_type === 'stage') && (
                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                  Por Etapa do Serviço
                                </span>
                              )}
                              {collab.commission_type === 'gross_revenue' && (
                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                  {collab.commission_value}% do Faturamento
                                </span>
                              )}
                              {collab.commission_type === 'per_vehicle' && (
                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                  Fixo ({formatCurrency(collab.commission_value || 0)})
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-center">
                              <span className={`inline - flex items - center px - 2.5 py - 1 rounded - full text - xs font - medium border ${collab.active
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]'
                                : 'bg-slate-800 text-slate-400 border-white/10'
                                } `}>
                                {collab.active ? 'Ativo' : 'Inativo'}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => editCollabAction(collab)}
                                  className="p-2 rounded-md text-white hover:bg-white/10 transition-colors"
                                  title="Editar Colaborador"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /><path d="m15 5 4 4" /></svg>
                                </button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => toggleCollabStatus(collab)}
                                  className={`h - 8 px - 2 text - xs font - medium ${collab.active ? 'text-amber-400 hover:text-amber-300 hover:bg-amber-400/10' : 'text-emerald-400 hover:text-emerald-300 hover:bg-emerald-400/10'
                                    } `}
                                  title={collab.active ? 'Desativar Colaborador' : 'Ativar Colaborador'}
                                >
                                  {collab.active ? 'Desativar' : 'Ativar'}
                                </Button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm('Tem certeza que deseja excluir este colaborador? Esta ação não pode ser desfeita.')) {
                                      deleteCollaborator(collab.id);
                                    }
                                  }}
                                  className="p-2 rounded-md text-white hover:bg-red-500/20 transition-colors"
                                  title="Excluir Colaborador"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /><line x1="10" x2="10" y1="11" y2="17" /><line x1="14" x2="14" y1="11" y2="17" /></svg>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {collaborators.length === 0 && (
                          <tr>
                            <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                              Nenhum colaborador cadastrado ainda.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
