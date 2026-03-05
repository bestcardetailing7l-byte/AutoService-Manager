import React, { useState, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { formatCurrency } from '@/lib/utils';
import { Check, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function NewSale() {
  const navigate = useNavigate();
  const { services, collaborators, addTransaction } = useStore();
  
  // Form State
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

  // Effects
  useEffect(() => {
    if (selectedService) {
      setAppliedPrice(selectedService.default_price);
      setStageCommissions({}); // Reset selections when service changes
      setAdditionalCommissions({});
    }
  }, [selectedServiceId, services]);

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

    addTransaction({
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

    alert("Venda registrada com sucesso!");
    navigate('/');
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Nova Venda</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Vehicle Info */}
        <Card>
          <CardHeader>
            <CardTitle>Veículo (Opcional)</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

        {/* Service & Pricing */}
        <Card>
          <CardHeader>
            <CardTitle>Serviço e Valores</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="service">Serviço Realizado</Label>
              <select
                id="service"
                className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                required
              >
                <option value="">Selecione um serviço...</option>
                {services.filter(s => s.active).map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} ({service.category}) - {formatCurrency(service.default_price)}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price">Preço Cobrado (R$)</Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  step="0.01"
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
                  value={discountValue}
                  onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>

            <div className="p-4 bg-blue-50 rounded-lg border border-blue-100 flex justify-between items-center">
              <span className="text-blue-700 font-medium">Valor Final</span>
              <span className="text-2xl font-bold text-blue-900">{formatCurrency(finalPrice)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Collaborators & Commission */}
        {selectedService && (
          <Card>
            <CardHeader>
              <CardTitle>Equipe e Comissões</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {selectedService.commissions && selectedService.commissions.map((stage) => {
                const stageTotal = (finalPrice * stage.commission_percent) / 100;
                const stageData = stageCommissions[stage.name] || {};
                const selectedCollabs = Object.keys(stageData);
                
                // Calculate current total for this stage based on manual edits
                const currentStageSum = (Object.values(stageData) as number[]).reduce((a, b) => a + b, 0);

                return (
                  <div key={stage.id} className="space-y-3 border border-slate-200 rounded-lg p-4 bg-slate-50">
                    <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                      <Label className="text-base font-semibold text-slate-800">
                        {stage.name} <span className="text-slate-500 font-normal">({stage.commission_percent}%)</span>
                      </Label>
                      <div className="text-right">
                        <span className="text-xs text-slate-500 block">Sugerido: {formatCurrency(stageTotal)}</span>
                        <span className={`font-medium ${currentStageSum !== stageTotal && selectedCollabs.length > 0 ? 'text-amber-600' : 'text-slate-700'}`}>
                          Total: {formatCurrency(currentStageSum)}
                        </span>
                      </div>
                    </div>
                    
                    <Label className="text-sm text-slate-600">Quem realizou esta etapa?</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                      {collaborators.filter(c => c.active && (!c.commission_type || c.commission_type === 'stage')).map((collab) => {
                        const isSelected = stageData[collab.id] !== undefined;
                        const commValue = stageData[collab.id] || 0;
                        
                        return (
                          <div
                            key={collab.id}
                            className={`
                              rounded-md border p-3 transition-all
                              ${isSelected 
                                ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' 
                                : 'border-slate-200 hover:border-slate-300 hover:bg-white bg-white'}
                            `}
                          >
                            <div 
                              className="flex items-center justify-between cursor-pointer"
                              onClick={() => toggleCollaboratorForStage(stage.name, collab.id, stageTotal)}
                            >
                              <span className={`text-sm font-medium ${isSelected ? 'text-blue-800' : 'text-slate-700'}`}>
                                {collab.name}
                              </span>
                              {isSelected && <Check className="h-4 w-4 text-blue-600" />}
                            </div>
                            
                            {isSelected && (
                              <div className="mt-3 pt-3 border-t border-blue-200" onClick={(e) => e.stopPropagation()}>
                                <Label htmlFor={`comm-${stage.id}-${collab.id}`} className="text-xs text-blue-700 mb-1 block">
                                  Valor da Comissão (R$)
                                </Label>
                                <Input
                                  id={`comm-${stage.id}-${collab.id}`}
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={commValue}
                                  onChange={(e) => updateCommissionValue(stage.name, collab.id, parseFloat(e.target.value) || 0)}
                                  className="h-8 text-sm bg-white"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {collaborators.filter(c => c.active && c.commission_type && c.commission_type !== 'stage').length > 0 && (
                <div className="space-y-3 border border-slate-200 rounded-lg p-4 bg-slate-50">
                  <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                    <Label className="text-base font-semibold text-slate-800">
                      Outros Colaboradores
                    </Label>
                  </div>
                  
                  <Label className="text-sm text-slate-600">Adicionar comissões fixas ou por faturamento:</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                    {collaborators.filter(c => c.active && c.commission_type && c.commission_type !== 'stage').map((collab) => {
                      const isSelected = additionalCommissions[collab.id] !== undefined;
                      const commValue = additionalCommissions[collab.id] || 0;
                      
                      return (
                        <div
                          key={collab.id}
                          className={`
                            rounded-md border p-3 transition-all
                            ${isSelected 
                              ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' 
                              : 'border-slate-200 hover:border-slate-300 hover:bg-white bg-white'}
                          `}
                        >
                          <div 
                            className="flex items-center justify-between cursor-pointer"
                            onClick={() => toggleAdditionalCollaborator(collab)}
                          >
                            <div>
                              <span className={`text-sm font-medium block ${isSelected ? 'text-blue-800' : 'text-slate-700'}`}>
                                {collab.name}
                              </span>
                              <span className="text-xs text-slate-500">
                                {collab.commission_type === 'per_vehicle' ? `Fixo: R$ ${collab.commission_value?.toFixed(2)}` : `${collab.commission_value}% do Bruto`}
                              </span>
                            </div>
                            {isSelected && <Check className="h-4 w-4 text-blue-600" />}
                          </div>
                          
                          {isSelected && (
                            <div className="mt-3 pt-3 border-t border-blue-200" onClick={(e) => e.stopPropagation()}>
                              <Label htmlFor={`comm-add-${collab.id}`} className="text-xs text-blue-700 mb-1 block">
                                Valor da Comissão (R$)
                              </Label>
                              <Input
                                id={`comm-add-${collab.id}`}
                                type="number"
                                min="0"
                                step="0.01"
                                value={commValue}
                                onChange={(e) => updateAdditionalCommissionValue(collab.id, parseFloat(e.target.value) || 0)}
                                className="h-8 text-sm bg-white"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {txCollaborators.length === 0 && (
                <p className="text-xs text-amber-600 flex items-center mt-1">
                  <AlertCircle className="h-3 w-3 mr-1" />
                  Nenhum colaborador selecionado. A venda será registrada sem comissões.
                </p>
              )}

              <div className="mt-4 space-y-2 text-sm text-slate-600 bg-white p-3 rounded-md border border-slate-200">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-slate-900">Total de Comissões (Todas as etapas):</span>
                  <span className="font-bold text-green-600 text-lg">{formatCurrency(totalCommission)}</span>
                </div>
              </div>
              
              <div className="space-y-2 pt-2">
                <Label htmlFor="notes">Observações (Opcional)</Label>
                <Input
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Cliente reclamou de mancha no banco..."
                />
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex gap-4 pt-4">
          <Button type="button" variant="outline" className="flex-1" onClick={() => navigate('/')}>
            Cancelar
          </Button>
          <Button type="submit" className="flex-1 text-lg h-12">
            Finalizar Venda
          </Button>
        </div>
      </form>
    </div>
  );
}
