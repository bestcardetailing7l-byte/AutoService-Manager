import React, { useState, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { formatCurrency } from '@/lib/utils';
import { Check, AlertCircle, ShoppingCart } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';

export default function EditSale() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { services, collaborators, transactions, updateTransaction } = useStore();

  // Form State
  const [customerName, setCustomerName] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [appliedPrice, setAppliedPrice] = useState<number>(0);
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [notes, setNotes] = useState('');

  // stageCommissions: { [stageName]: { [collabId]: number } }
  const [stageCommissions, setStageCommissions] = useState<Record<string, Record<string, number>>>({});

  // additionalCommissions: { [collabId]: number }
  const [additionalCommissions, setAdditionalCommissions] = useState<Record<string, number>>({});

  // Derived State
  const selectedService = services.find(s => s.id === selectedServiceId);
  const finalPrice = Math.max(0, appliedPrice - discountValue);

  // Load existing data
  useEffect(() => {
    if (id && transactions.length > 0) {
      const tx = transactions.find(t => t.id === id);
      if (!tx) {
        navigate('/');
        return;
      }

      setCustomerName(tx.customer_name || '');
      setVehiclePlate(tx.vehicle_plate || '');
      setVehicleModel(tx.vehicle_model || '');
      setSelectedServiceId(tx.service_id);
      setAppliedPrice(tx.applied_price);
      setDiscountValue(tx.discount_value);
      setNotes(tx.notes || '');

      // Reconstruct stage Commissions and additional commissions
      const stagesData: Record<string, Record<string, number>> = {};
      const addData: Record<string, number> = {};

      tx.transaction_collaborators?.forEach(tc => {
        if (tc.stage_name === 'Fixo por Veículo' || tc.stage_name === 'Faturamento Bruto') {
          addData[tc.collaborator_id] = tc.commission_value;
        } else {
          if (!stagesData[tc.stage_name]) stagesData[tc.stage_name] = {};
          stagesData[tc.stage_name][tc.collaborator_id] = tc.commission_value;
        }
      });

      setStageCommissions(stagesData);
      setAdditionalCommissions(addData);
    }
  }, [id, transactions, navigate]);

  // Handle service change pricing only if it's not the initial load of a pre-selected service
  const handleServiceChange = (newServiceId: string) => {
    setSelectedServiceId(newServiceId);
    const service = services.find(s => s.id === newServiceId);
    if (service) {
      setAppliedPrice(service.default_price);
      setStageCommissions({}); // Reset selections when service changes manually
      setAdditionalCommissions({});
    }
  };

  const toggleCollaboratorForStage = (stageName: string, collabId: string, stageTotal: number) => {
    setStageCommissions(prev => {
      const stageData = { ...(prev[stageName] || {}) };

      if (stageData[collabId] !== undefined) {
        // Remove collaborator
        delete stageData[collabId];
      } else {
        // Add collaborator
        stageData[collabId] = 0;
      }

      // Auto-split equally among selected to provide a good default
      const selectedIds = Object.keys(stageData);
      if (selectedIds.length > 0) {
        const perPerson = stageTotal / selectedIds.length;
        selectedIds.forEach(id => {
          stageData[id] = perPerson;
        });
      }

      return { ...prev, [stageName]: stageData };
    });
  };

  const updateCommissionValue = (stageName: string, collabId: string, value: number) => {
    setStageCommissions(prev => ({
      ...prev,
      [stageName]: {
        ...(prev[stageName] || {}),
        [collabId]: value
      }
    }));
  };

  const toggleAdditionalCollaborator = (collab: any) => {
    setAdditionalCommissions(prev => {
      const next = { ...prev };
      if (next[collab.id] !== undefined) {
        delete next[collab.id];
      } else {
        if (collab.commission_type === 'per_vehicle') {
          next[collab.id] = collab.commission_value || 0;
        } else if (collab.commission_type === 'gross_revenue') {
          next[collab.id] = (finalPrice * (collab.commission_value || 0)) / 100;
        } else {
          next[collab.id] = 0;
        }
      }
      return next;
    });
  };

  const updateAdditionalCommissionValue = (collabId: string, value: number) => {
    setAdditionalCommissions(prev => ({
      ...prev,
      [collabId]: value
    }));
  };

  // Calculate total commission from the edited values
  let totalCommission = 0;
  const txCollaborators: { collaborator_id: string, stage_name: string, commission_value: number }[] = [];

  Object.entries(stageCommissions).forEach(([stageName, collabs]) => {
    Object.entries(collabs).forEach(([collabId, value]) => {
      totalCommission += value;
      txCollaborators.push({
        collaborator_id: collabId,
        stage_name: stageName,
        commission_value: value
      });
    });
  });

  Object.entries(additionalCommissions).forEach(([collabId, value]: [string, number]) => {
    totalCommission += value;
    const collab = collaborators.find(c => c.id === collabId);
    txCollaborators.push({
      collaborator_id: collabId,
      stage_name: collab?.commission_type === 'per_vehicle' ? 'Fixo por Veículo' : 'Faturamento Bruto',
      commission_value: value
    });
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedServiceId) {
      alert("Selecione um serviço.");
      return;
    }

    if (!id) return;

    updateTransaction(id, {
      customer_name: customerName,
      vehicle_plate: vehiclePlate.toUpperCase(),
      vehicle_model: vehicleModel,
      service_id: selectedServiceId,
      applied_price: appliedPrice,
      discount_value: discountValue,
      final_price: finalPrice,
      total_commission_value: totalCommission,
      transaction_collaborators: txCollaborators,
      notes
    });

    navigate('/');
  };

  return (
    <div className="space-y-8 max-w-3xl mx-auto pb-12">
      <div className="flex items-center gap-3 border-b border-white/10 pb-6">
        <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 border border-blue-500/30">
          <ShoppingCart className="h-6 w-6 text-blue-400" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Editar Venda</h1>
          <p className="text-slate-400 text-sm">Atualize os dados e comissões da venda registrada.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }}>
          <Card className="glass-panel">
            <CardHeader className="border-b border-white/5 pb-4">
              <CardTitle className="text-slate-200">Cliente e Veículo</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6">
              <div className="space-y-2">
                <Label htmlFor="customer">Nome do Cliente</Label>
                <Input
                  id="customer"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex: João Silva"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="plate">Placa</Label>
                <Input
                  id="plate"
                  value={vehiclePlate}
                  onChange={(e) => setVehiclePlate(e.target.value)}
                  placeholder="ABC-1234"
                  className="uppercase"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="model">Modelo</Label>
                <Input
                  id="model"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  placeholder="Ex: Honda Civic"
                />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}>
          <Card className="glass-panel">
            <CardHeader className="border-b border-white/5 pb-4">
              <CardTitle className="text-slate-200">Serviço e Valores</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
              <div className="space-y-2">
                <Label htmlFor="service">Serviço Realizado</Label>
                <div className="relative">
                  <select
                    id="service"
                    className="flex h-12 w-full appearance-none rounded-lg border border-white/10 bg-[#0f172a]/80 px-4 py-2 text-sm text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-all cursor-pointer"
                    value={selectedServiceId}
                    onChange={(e) => handleServiceChange(e.target.value)}
                    required
                  >
                    <option value="" className="bg-[#0f172a]">Selecione um serviço...</option>
                    {services.filter(s => s.active).map((service) => (
                      <option key={service.id} value={service.id} className="bg-[#0f172a]">
                        {service.name} ({service.category}) - {formatCurrency(service.default_price)}
                      </option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-400">
                    <svg className="h-4 w-4 fill-current" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                      <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="price">Preço Cobrado (R$)</Label>
                  <Input
                    id="price"
                    type="number"
                    min="0"
                    step="0.01"
                    className="h-12 text-lg"
                    value={appliedPrice}
                    onChange={(e) => setAppliedPrice(parseFloat(e.target.value) || 0)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="discount">Desconto (R$)</Label>
                  <Input
                    id="discount"
                    type="number"
                    min="0"
                    step="0.01"
                    className="h-12 text-lg"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="p-5 bg-gradient-to-r from-blue-500/10 to-transparent rounded-xl border border-blue-500/20 flex justify-between items-center relative overflow-hidden group">
                <div className="absolute inset-0 bg-blue-500/5 group-hover:bg-blue-500/10 transition-colors"></div>
                <span className="text-blue-400 font-medium relative z-10">Valor Final</span>
                <span className="text-3xl font-bold text-white tracking-tight relative z-10">{formatCurrency(finalPrice)}</span>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {selectedService && (
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}>
            <Card className="glass-panel border-purple-500/20 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
              <CardHeader className="border-b border-white/5 pb-4 relative z-10">
                <CardTitle className="text-slate-200 flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-purple-500"></div>
                  Equipe e Comissões
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-8 pt-6 relative z-10">
                {selectedService.commissions && selectedService.commissions.map((stage) => {
                  const stageTotal = (finalPrice * stage.commission_percent) / 100;
                  const stageData = stageCommissions[stage.name] || {};
                  const selectedCollabs = Object.keys(stageData);

                  const currentStageSum = (Object.values(stageData) as number[]).reduce((a, b) => a + b, 0);

                  return (
                    <div key={stage.id} className="space-y-4 border border-white/5 rounded-xl p-5 bg-[#0b0f19]/40 backdrop-blur-sm">
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center border-b border-white/5 pb-3 gap-2">
                        <Label className="text-lg font-semibold text-white flex items-center gap-2">
                          {stage.name}
                          <span className="text-purple-400 font-normal text-sm bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20">
                            {stage.commission_percent}%
                          </span>
                        </Label>
                        <div className="text-left sm:text-right">
                          <span className="text-xs text-slate-400 block mb-0.5">Sugerido: {formatCurrency(stageTotal)}</span>
                          <span className={`text-sm font-medium ${currentStageSum !== stageTotal && selectedCollabs.length > 0 ? 'text-amber-400' : 'text-slate-300'}`}>
                            Total: {formatCurrency(currentStageSum)}
                          </span>
                        </div>
                      </div>

                      <Label className="text-sm text-slate-400">Quem realizou esta etapa?</Label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
                        {collaborators.filter(c => c.active && (!c.commission_type || c.commission_type === 'stage')).map((collab) => {
                          const isSelected = stageData[collab.id] !== undefined;
                          const commValue = stageData[collab.id] || 0;

                          return (
                            <div
                              key={collab.id}
                              className={`
                                rounded-xl border p-4 transition-all duration-300 relative overflow-hidden group
                                ${isSelected
                                  ? 'border-blue-500/50 bg-blue-500/10 shadow-[0_0_15px_rgba(59,130,246,0.1)]'
                                  : 'border-white/10 hover:border-white/20 hover:bg-white/5 bg-[#0f172a]/40'}
                              `}
                            >
                              <div
                                className="flex items-center justify-between cursor-pointer"
                                onClick={() => toggleCollaboratorForStage(stage.name, collab.id, stageTotal)}
                              >
                                <div className="flex items-center gap-3">
                                  <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${isSelected ? 'bg-blue-500 text-white shadow-[0_0_10px_rgba(59,130,246,0.5)]' : 'bg-slate-800 text-slate-400 group-hover:bg-slate-700'}`}>
                                    {collab.name.substring(0, 2).toUpperCase()}
                                  </div>
                                  <span className={`text-sm font-medium transition-colors ${isSelected ? 'text-white' : 'text-slate-300 group-hover:text-slate-200'}`}>
                                    {collab.name}
                                  </span>
                                </div>
                                <div className={`h-5 w-5 rounded-full border flex items-center justify-center transition-colors ${isSelected ? 'border-blue-400 bg-blue-500/20' : 'border-slate-600'}`}>
                                  {isSelected && <Check className="h-3 w-3 text-blue-400" />}
                                </div>
                              </div>

                              <AnimatePresence>
                                {isSelected && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="overflow-hidden"
                                  >
                                    <div className="mt-4 pt-4 border-t border-blue-500/20" onClick={(e) => e.stopPropagation()}>
                                      <Label htmlFor={`comm-${stage.id}-${collab.id}`} className="text-xs text-blue-300 mb-1.5 block">
                                        Valor da Comissão (R$)
                                      </Label>
                                      <Input
                                        id={`comm-${stage.id}-${collab.id}`}
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={commValue}
                                        onChange={(e) => updateCommissionValue(stage.name, collab.id, parseFloat(e.target.value) || 0)}
                                        className="h-9 text-sm bg-[#0b0f19]/80 border-blue-500/30 focus-visible:border-blue-400"
                                      />
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {collaborators.filter(c => c.active && c.commission_type && c.commission_type !== 'stage').length > 0 && (
                  <div className="space-y-4 border border-white/5 rounded-xl p-5 bg-[#0b0f19]/40 backdrop-blur-sm">
                    <div className="flex justify-between items-center border-b border-white/5 pb-3">
                      <Label className="text-lg font-semibold text-white flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-emerald-500"></div>
                        Outros Colaboradores
                      </Label>
                    </div>

                    <Label className="text-sm text-slate-400">Adicionar comissões fixas ou por faturamento:</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
                      {collaborators.filter(c => c.active && c.commission_type && c.commission_type !== 'stage').map((collab) => {
                        const isSelected = additionalCommissions[collab.id] !== undefined;
                        const commValue = additionalCommissions[collab.id] || 0;

                        return (
                          <div
                            key={collab.id}
                            className={`
                              rounded-xl border p-4 transition-all duration-300 relative overflow-hidden group
                              ${isSelected
                                ? 'border-emerald-500/50 bg-emerald-500/10 shadow-[0_0_15px_rgba(16,185,129,0.1)]'
                                : 'border-white/10 hover:border-white/20 hover:bg-white/5 bg-[#0f172a]/40'}
                            `}
                          >
                            <div
                              className="flex items-center justify-between cursor-pointer"
                              onClick={() => toggleAdditionalCollaborator(collab)}
                            >
                              <div className="flex gap-3">
                                <div className={`h-10 w-10 mt-0.5 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${isSelected ? 'bg-emerald-500 text-white shadow-[0_0_10px_rgba(16,185,129,0.5)]' : 'bg-slate-800 text-slate-400 group-hover:bg-slate-700'}`}>
                                  {collab.name.substring(0, 2).toUpperCase()}
                                </div>
                                <div>
                                  <span className={`text-sm font-medium block transition-colors ${isSelected ? 'text-white' : 'text-slate-300 group-hover:text-slate-200'}`}>
                                    {collab.name}
                                  </span>
                                  <span className="text-[11px] text-slate-500 mt-0.5 block">
                                    {collab.commission_type === 'per_vehicle' ? `Fixo: R$ ${collab.commission_value?.toFixed(2)}` : `${collab.commission_value}% do Bruto`}
                                  </span>
                                </div>
                              </div>
                              <div className={`h-5 w-5 rounded-full border flex items-center justify-center transition-colors shrink-0 ${isSelected ? 'border-emerald-400 bg-emerald-500/20' : 'border-slate-600'}`}>
                                {isSelected && <Check className="h-3 w-3 text-emerald-400" />}
                              </div>
                            </div>

                            <AnimatePresence>
                              {isSelected && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  className="overflow-hidden"
                                >
                                  <div className="mt-4 pt-4 border-t border-emerald-500/20" onClick={(e) => e.stopPropagation()}>
                                    <Label htmlFor={`comm-add-${collab.id}`} className="text-xs text-emerald-300 mb-1.5 block">
                                      Valor da Comissão (R$)
                                    </Label>
                                    <Input
                                      id={`comm-add-${collab.id}`}
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={commValue}
                                      onChange={(e) => updateAdditionalCommissionValue(collab.id, parseFloat(e.target.value) || 0)}
                                      className="h-9 text-sm bg-[#0b0f19]/80 border-emerald-500/30 focus-visible:border-emerald-400"
                                    />
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {txCollaborators.length === 0 && (
                  <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-medium text-amber-200">Atenção</h4>
                      <p className="text-sm text-amber-400/80 mt-1">Nenhum colaborador selecionado. A venda será registrada sem comissões alocadas.</p>
                    </div>
                  </div>
                )}

                <div className="mt-6 p-5 rounded-xl border border-white/5 bg-[#0f172a]/60">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-slate-300">Total de Comissões (Todas as etapas):</span>
                    <span className="font-bold text-emerald-400 text-2xl drop-shadow-[0_0_8px_rgba(16,185,129,0.3)]">{formatCurrency(totalCommission)}</span>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <Label htmlFor="notes">Observações (Opcional)</Label>
                  <Input
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex: Cliente reclamou de mancha no banco..."
                    className="bg-[#0f172a]/80"
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }} className="flex gap-4 pt-6">
          <Button type="button" variant="outline" className="flex-1 border-white/10 text-slate-300 hover:text-white hover:bg-white/5 h-14" onClick={() => navigate('/')}>
            Cancelar
          </Button>
          <Button type="submit" className="flex-1 text-lg h-14 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-[0_4px_20px_rgba(59,130,246,0.4)] border-none">
            Finalizar Venda
          </Button>
        </motion.div>
      </form>
    </div>
  );
}
