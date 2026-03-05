import React, { useState } from 'react';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Trash2, Edit2, Plus, Check, X } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

import { v4 as uuidv4 } from 'uuid';

export default function Settings() {
  const [activeTab, setActiveTab] = useState<'services' | 'collaborators'>('services');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Configurações</h1>
        <div className="flex space-x-2 bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('services')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
              activeTab === 'services' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Serviços
          </button>
          <button
            onClick={() => setActiveTab('collaborators')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
              activeTab === 'collaborators' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Colaboradores
          </button>
        </div>
      </div>

      {activeTab === 'services' ? <ServicesManager /> : <CollaboratorsManager />}
    </div>
  );
}

function ServicesManager() {
  const { services, addService, deleteService, updateService, toggleService } = useStore();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const defaultFormData = { 
    name: '', 
    category: 'Geral', 
    default_price: 0, 
    commissions: [{ id: uuidv4(), name: 'Geral', commission_percent: 30 }] 
  };
  const [formData, setFormData] = useState(defaultFormData);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updateService(editingId, formData);
      setEditingId(null);
    } else {
      addService(formData);
    }
    setFormData({ ...defaultFormData, commissions: [{ id: uuidv4(), name: 'Geral', commission_percent: 30 }] });
    setIsAdding(false);
  };

  const startEdit = (service: any) => {
    setEditingId(service.id);
    setFormData({
      name: service.name,
      category: service.category,
      default_price: service.default_price,
      commissions: service.commissions?.length > 0 ? service.commissions : [{ id: uuidv4(), name: 'Geral', commission_percent: 0 }]
    });
    setIsAdding(true);
  };

  const cancelAction = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({ ...defaultFormData, commissions: [{ id: uuidv4(), name: 'Geral', commission_percent: 30 }] });
  };

  const addCommissionStage = () => {
    setFormData(prev => ({
      ...prev,
      commissions: [...prev.commissions, { id: uuidv4(), name: '', commission_percent: 0 }]
    }));
  };

  const removeCommissionStage = (id: string) => {
    setFormData(prev => ({
      ...prev,
      commissions: prev.commissions.filter(c => c.id !== id)
    }));
  };

  const updateCommissionStage = (id: string, field: 'name' | 'commission_percent', value: string | number) => {
    setFormData(prev => ({
      ...prev,
      commissions: prev.commissions.map(c => c.id === id ? { ...c, [field]: value } : c)
    }));
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{editingId ? 'Editar Serviço' : 'Gerenciar Serviços'}</CardTitle>
        <Button onClick={() => isAdding ? cancelAction() : setIsAdding(true)} size="sm" variant={isAdding ? "outline" : "primary"}>
          {isAdding ? <X className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
          {isAdding ? 'Cancelar' : 'Novo Serviço'}
        </Button>
      </CardHeader>
      <CardContent>
        {isAdding && (
          <form onSubmit={handleSubmit} className="mb-6 p-4 bg-slate-50 rounded-lg border border-blue-200 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome do Serviço</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  placeholder="Ex: Lavagem Completa"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Categoria</Label>
                <select
                  id="category"
                  className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                >
                  <option value="Pequeno">Pequeno (Hatch)</option>
                  <option value="Médio">Médio (Sedan)</option>
                  <option value="Grande">Grande (SUV/Pickup)</option>
                  <option value="Moto">Moto</option>
                  <option value="Geral">Geral</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Preço Padrão (R$)</Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.default_price}
                  onChange={(e) => setFormData({ ...formData, default_price: parseFloat(e.target.value) || 0 })}
                  required
                />
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold text-slate-800">Etapas de Comissão</Label>
                <Button type="button" variant="outline" size="sm" onClick={addCommissionStage}>
                  <Plus className="h-4 w-4 mr-2" /> Adicionar Etapa
                </Button>
              </div>
              
              <div className="space-y-3">
                {formData.commissions.map((comm) => (
                  <div key={comm.id} className="flex items-end gap-3 bg-white p-3 rounded-md border border-slate-200">
                    <div className="flex-1 space-y-1">
                      <Label className="text-xs text-slate-500">Nome da Etapa</Label>
                      <Input 
                        value={comm.name} 
                        onChange={(e) => updateCommissionStage(comm.id, 'name', e.target.value)}
                        placeholder="Ex: Lavação, Acabamento..."
                        required
                      />
                    </div>
                    <div className="w-32 space-y-1">
                      <Label className="text-xs text-slate-500">Comissão (%)</Label>
                      <Input 
                        type="number" 
                        min="0" 
                        max="100" 
                        value={comm.commission_percent} 
                        onChange={(e) => updateCommissionStage(comm.id, 'commission_percent', parseFloat(e.target.value) || 0)}
                        required
                      />
                    </div>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      className="text-red-500 hover:text-red-700 hover:bg-red-50 px-2"
                      onClick={() => removeCommissionStage(comm.id)}
                      disabled={formData.commissions.length === 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              {editingId && <Button type="button" variant="outline" onClick={cancelAction}>Cancelar</Button>}
              <Button type="submit">{editingId ? 'Atualizar Serviço' : 'Salvar Serviço'}</Button>
            </div>
          </form>
        )}

        <div className="rounded-md border border-slate-200 overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3">Preço</th>
                <th className="px-4 py-3">Comissões</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {services.map((service) => (
                <tr key={service.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-900">{service.name}</td>
                  <td className="px-4 py-3 text-slate-500">
                    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800">
                      {service.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatCurrency(service.default_price)}</td>
                  <td className="px-4 py-3 text-slate-600">
                    <div className="flex flex-wrap gap-1">
                      {service.commissions?.map(c => (
                        <span key={c.id} className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 border border-blue-100">
                          {c.name}: {c.commission_percent}%
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => toggleService(service.id, service.active)}
                      className={`inline-flex h-5 w-9 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 ${
                        service.active ? 'bg-green-500' : 'bg-slate-200'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                          service.active ? 'translate-x-4.5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => startEdit(service)}
                        className="text-slate-400 hover:text-blue-600 transition-colors p-1"
                        title="Editar"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => deleteService(service.id)}
                        className="text-slate-400 hover:text-red-600 transition-colors p-1"
                        title="Excluir"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {services.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Nenhum serviço cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function CollaboratorsManager() {
  const { collaborators, addCollaborator, deleteCollaborator, updateCollaborator, toggleCollaborator } = useStore();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<{
    name: string;
    commission_type: 'stage' | 'per_vehicle' | 'gross_revenue';
    commission_value: number;
  }>({
    name: '',
    commission_type: 'stage',
    commission_value: 0
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    
    if (editingId) {
      updateCollaborator(editingId, formData);
      setEditingId(null);
    } else {
      addCollaborator(formData);
    }
    
    setFormData({ name: '', commission_type: 'stage', commission_value: 0 });
    setIsAdding(false);
  };

  const startEdit = (collab: any) => {
    setEditingId(collab.id);
    setFormData({
      name: collab.name,
      commission_type: collab.commission_type || 'stage',
      commission_value: collab.commission_value || 0
    });
    setIsAdding(true);
  };

  const cancelAction = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({ name: '', commission_type: 'stage', commission_value: 0 });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{editingId ? 'Editar Colaborador' : 'Gerenciar Colaboradores'}</CardTitle>
        <Button onClick={() => isAdding ? cancelAction() : setIsAdding(true)} size="sm" variant={isAdding ? "outline" : "primary"}>
          {isAdding ? <X className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
          {isAdding ? 'Cancelar' : 'Novo Colaborador'}
        </Button>
      </CardHeader>
      <CardContent>
        {isAdding && (
          <form onSubmit={handleSubmit} className="mb-6 p-4 bg-slate-50 rounded-lg border border-blue-200 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="collab-name">Nome do Colaborador</Label>
                <Input
                  id="collab-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  placeholder="Ex: João Silva"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="commission-type">Tipo de Comissão</Label>
                <select
                  id="commission-type"
                  className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                  value={formData.commission_type}
                  onChange={(e) => setFormData({ ...formData, commission_type: e.target.value as any })}
                >
                  <option value="stage">Por Etapa do Serviço</option>
                  <option value="per_vehicle">Valor Fixo por Veículo</option>
                  <option value="gross_revenue">% do Faturamento Bruto</option>
                </select>
              </div>
              {formData.commission_type !== 'stage' && (
                <div className="space-y-2">
                  <Label htmlFor="commission-value">
                    {formData.commission_type === 'per_vehicle' ? 'Valor Fixo (R$)' : 'Porcentagem (%)'}
                  </Label>
                  <Input
                    id="commission-value"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.commission_value}
                    onChange={(e) => setFormData({ ...formData, commission_value: Number(e.target.value) })}
                    required
                  />
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              {editingId && <Button type="button" variant="outline" onClick={cancelAction}>Cancelar</Button>}
              <Button type="submit">{editingId ? 'Atualizar' : 'Salvar'}</Button>
            </div>
          </form>
        )}

        <div className="rounded-md border border-slate-200 overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3">Tipo de Comissão</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {collaborators.map((collab) => (
                <tr key={collab.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-900">{collab.name}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {collab.commission_type === 'per_vehicle' ? `Fixo: R$ ${collab.commission_value?.toFixed(2)}` :
                     collab.commission_type === 'gross_revenue' ? `${collab.commission_value}% do Bruto` :
                     'Por Etapa'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => toggleCollaborator(collab.id, collab.active)}
                      className={`inline-flex h-5 w-9 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 ${
                        collab.active ? 'bg-green-500' : 'bg-slate-200'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                          collab.active ? 'translate-x-4.5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => startEdit(collab)}
                        className="text-slate-400 hover:text-blue-600 transition-colors p-1"
                        title="Editar"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => deleteCollaborator(collab.id)}
                        className="text-slate-400 hover:text-red-600 transition-colors p-1"
                        title="Excluir"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {collaborators.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-slate-500">
                    Nenhum colaborador cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
