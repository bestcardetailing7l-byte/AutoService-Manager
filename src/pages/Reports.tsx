import React, { useState, useMemo } from 'react';
import { useStore } from '@/store/useStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { formatCurrency } from '@/lib/utils';
import { Transaction, TransactionCollaborator } from '@/types';
import { FileText, Download, Calendar, DollarSign, Users, Target, Edit2, Trash2 } from 'lucide-react';
import { format, parseISO, isAfter, isBefore, startOfDay, endOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

export default function Reports() {
    const navigate = useNavigate();
    const { transactions, collaborators, services, deleteTransaction } = useStore();

    const [dateStart, setDateStart] = useState<string>('');
    const [dateEnd, setDateEnd] = useState<string>('');
    const [selectedCollaborator, setSelectedCollaborator] = useState<string>('all');

    // Utility to get collaborator name
    const getCollabName = (id: string) => {
        return collaborators.find(c => c.id === id)?.name || 'Colaborador Desconhecido';
    };

    // Utility to get service name
    const getServiceName = (id: string) => {
        return services.find(s => s.id === id)?.name || 'Serviço Desconhecido';
    };

    const filteredTransactions = useMemo(() => {
        return transactions.filter(t => {
            // Date Filter
            if (dateStart) {
                if (isBefore(parseISO(t.date), startOfDay(parseISO(dateStart)))) return false;
            }
            if (dateEnd) {
                if (isAfter(parseISO(t.date), endOfDay(parseISO(dateEnd)))) return false;
            }

            // Collaborator Filter
            if (selectedCollaborator !== 'all') {
                const hasCollab = t.transaction_collaborators?.some(
                    tc => tc.collaborator_id === selectedCollaborator
                );
                if (!hasCollab) return false;
            }

            return true;
        }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [transactions, dateStart, dateEnd, selectedCollaborator]);

    const kpis = useMemo(() => {
        let totalRevenue = 0;
        let totalCommission = 0;
        let totalServicesCount = filteredTransactions.length;

        filteredTransactions.forEach(t => {
            totalRevenue += t.final_price;

            if (selectedCollaborator !== 'all') {
                // Only sum commission for the selected collaborator
                const collabCommissions = t.transaction_collaborators?.filter(
                    tc => tc.collaborator_id === selectedCollaborator
                );
                if (collabCommissions) {
                    totalCommission += collabCommissions.reduce((acc, curr) => acc + curr.commission_value, 0);
                }
            } else {
                // Sum total commission for everyone
                totalCommission += t.total_commission_value;
            }
        });

        return { totalRevenue, totalCommission, totalServicesCount };
    }, [filteredTransactions, selectedCollaborator]);

    const handleDelete = (id: string) => {
        if (window.confirm('Tem certeza que deseja excluir esta venda? A ação não pode ser desfeita e todas as comissões serão removidas.')) {
            deleteTransaction(id);
        }
    };

    // Export to PDF
    const exportPDF = () => {
        const doc = new jsPDF();

        // Header
        doc.setFontSize(18);
        doc.text('Relatório de Comissões e Serviços - AutoService', 14, 22);

        doc.setFontSize(11);
        doc.setTextColor(100);
        const dateRange = `${dateStart ? format(parseISO(dateStart), 'dd/MM/yyyy') : 'Início'} Até ${dateEnd ? format(parseISO(dateEnd), 'dd/MM/yyyy') : 'Hoje'}`;
        const collabText = selectedCollaborator === 'all' ? 'Todos os Colaboradores' : getCollabName(selectedCollaborator);
        doc.text(`Período: ${dateRange}`, 14, 30);
        doc.text(`Colaborador: ${collabText}`, 14, 36);

        // KPIs Summary
        doc.text(`Total Faturado: ${formatCurrency(kpis.totalRevenue)}`, 14, 46);
        doc.text(`Total Comissões: ${formatCurrency(kpis.totalCommission)}`, 14, 52);
        doc.text(`Total de Serviços: ${kpis.totalServicesCount}`, 14, 58);

        // Table Data
        const tableColumn = ["Data", "Cliente / Veículo", "Serviço", "Valor Final", "Comissão"];
        const tableRows = filteredTransactions.map(t => {
            let commissionValue = t.total_commission_value;

            if (selectedCollaborator !== 'all') {
                const collabCommissions = t.transaction_collaborators?.filter(
                    tc => tc.collaborator_id === selectedCollaborator
                );
                commissionValue = collabCommissions?.reduce((acc, curr) => acc + curr.commission_value, 0) || 0;
            }

            return [
                format(parseISO(t.date), "dd/MM/yyyy HH:mm"),
                `${t.customer_name ? t.customer_name + '\n' : ''}${t.vehicle_model || 'N/A'} - ${t.vehicle_plate || 'N/A'}`,
                getServiceName(t.service_id),
                formatCurrency(t.final_price),
                formatCurrency(commissionValue)
            ];
        });

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 65,
            theme: 'striped',
            headStyles: { fillColor: [59, 130, 246] }
        });

        doc.save(`Relatorio_AutoService_${format(new Date(), 'dd-MM-yyyy')}.pdf`);
    };

    // Export to Excel
    const exportExcel = () => {
        const wsData = filteredTransactions.map(t => {
            let commissionValue = t.total_commission_value;
            let collabDetails = "Vários";

            if (selectedCollaborator !== 'all') {
                const collabCommissions = t.transaction_collaborators?.filter(
                    tc => tc.collaborator_id === selectedCollaborator
                );
                commissionValue = collabCommissions?.reduce((acc, curr) => acc + curr.commission_value, 0) || 0;
                collabDetails = getCollabName(selectedCollaborator);
            } else {
                // Create a string summarizing collaborators for this transaction
                if (t.transaction_collaborators && t.transaction_collaborators.length > 0) {
                    collabDetails = t.transaction_collaborators.map(tc => `${getCollabName(tc.collaborator_id)} (${formatCurrency(tc.commission_value)})`).join(' | ');
                } else {
                    collabDetails = "Nenhum";
                }
            }

            return {
                'Data': format(parseISO(t.date), "dd/MM/yyyy HH:mm"),
                'Cliente': t.customer_name || 'Não informado',
                'Veículo Modelo': t.vehicle_model || '',
                'Veículo Placa': t.vehicle_plate || '',
                'Serviço': getServiceName(t.service_id),
                'Valor Faturado (R$)': t.final_price,
                'Valor Comissão (R$)': commissionValue,
                'Detalhes Comissão': collabDetails
            }
        });

        const worksheet = XLSX.utils.json_to_sheet(wsData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Relatório");

        // Auto-size columns roughly
        const wscols = [
            { wch: 18 }, { wch: 20 }, { wch: 15 }, { wch: 12 }, { wch: 25 }, { wch: 18 }, { wch: 18 }, { wch: 40 }
        ];
        worksheet['!cols'] = wscols;

        XLSX.writeFile(workbook, `Relatorio_AutoService_${format(new Date(), 'yyyyMMdd_HHmm')}.xlsx`);
    };

    return (
        <div className="space-y-8 max-w-7xl mx-auto pb-12">
            <div className="flex items-center gap-3 border-b border-white/10 pb-6">
                <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 border border-white/10 shadow-[0_0_20px_rgba(59,130,246,0.3)]">
                    <FileText className="h-6 w-6 text-white" />
                </div>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Relatórios</h1>
                    <p className="text-slate-400 text-sm">Gere relatórios de faturamento e comissões e exporte os dados.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Filters Panel left */}
                <div className="lg:col-span-1 space-y-6">
                    <Card className="glass-panel border-blue-500/20">
                        <CardHeader className="border-b border-white/5 pb-4">
                            <CardTitle className="text-slate-200 text-lg flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-blue-400" />
                                Filtros
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-5">
                            <div className="space-y-2">
                                <Label htmlFor="dateStart" className="text-slate-300">Data Inicial</Label>
                                <Input
                                    id="dateStart"
                                    type="date"
                                    value={dateStart}
                                    onChange={(e) => setDateStart(e.target.value)}
                                    className="bg-[#0b0f19]/60"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="dateEnd" className="text-slate-300">Data Final</Label>
                                <Input
                                    id="dateEnd"
                                    type="date"
                                    value={dateEnd}
                                    onChange={(e) => setDateEnd(e.target.value)}
                                    className="bg-[#0b0f19]/60"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="collab" className="text-slate-300">Colaborador</Label>
                                <select
                                    id="collab"
                                    value={selectedCollaborator}
                                    onChange={(e) => setSelectedCollaborator(e.target.value)}
                                    className="flex h-10 w-full rounded-md border border-white/10 bg-[#0b0f19]/60 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
                                >
                                    <option value="all">Todos os Colaboradores</option>
                                    {collaborators.map(c => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="pt-4 border-t border-white/5 space-y-3">
                                <button
                                    type="button"
                                    onClick={exportPDF}
                                    disabled={filteredTransactions.length === 0}
                                    className="w-full flex items-center justify-center gap-2 h-10 px-4 rounded-md bg-rose-600 hover:bg-rose-700 text-white font-medium text-sm transition-colors shadow-[0_0_15px_rgba(225,29,72,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Download className="h-4 w-4" />
                                    Exportar PDF
                                </button>
                                <button
                                    type="button"
                                    onClick={exportExcel}
                                    disabled={filteredTransactions.length === 0}
                                    className="w-full flex items-center justify-center gap-2 h-10 px-4 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm transition-colors shadow-[0_0_15px_rgba(5,150,105,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Download className="h-4 w-4" />
                                    Exportar Excel
                                </button>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Data View Right */}
                <div className="lg:col-span-3 space-y-6">

                    {/* Dashboard KPIs Mini */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="glass-panel p-5 rounded-xl border border-blue-500/20 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4 opacity-10"><DollarSign className="w-16 h-16 text-blue-500" /></div>
                            <p className="text-sm font-medium text-blue-300 mb-1 relative z-10">Faturamento Realizado</p>
                            <p className="text-3xl font-bold text-white relative z-10">{formatCurrency(kpis.totalRevenue)}</p>
                        </motion.div>
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }} className="glass-panel p-5 rounded-xl border border-emerald-500/20 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4 opacity-10"><Users className="w-16 h-16 text-emerald-500" /></div>
                            <p className="text-sm font-medium text-emerald-300 mb-1 relative z-10">Comissões (Filtro)</p>
                            <p className="text-3xl font-bold text-white relative z-10">{formatCurrency(kpis.totalCommission)}</p>
                        </motion.div>
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="glass-panel p-5 rounded-xl border border-purple-500/20 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4 opacity-10"><Target className="w-16 h-16 text-purple-500" /></div>
                            <p className="text-sm font-medium text-purple-300 mb-1 relative z-10">Serviços Executados</p>
                            <p className="text-3xl font-bold text-white relative z-10">{kpis.totalServicesCount}</p>
                        </motion.div>
                    </div>

                    <Card className="glass-panel">
                        <CardHeader className="border-b border-white/5 pb-4">
                            <CardTitle className="text-slate-200">Resultados da Busca</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-white/5 bg-white/5 text-slate-300 text-left">
                                            <th className="px-6 py-4 font-semibold whitespace-nowrap">Data</th>
                                            <th className="px-6 py-4 font-semibold">Cliente / Veículo</th>
                                            <th className="px-6 py-4 font-semibold">Serviço</th>
                                            <th className="px-6 py-4 font-semibold text-right">Faturamento</th>
                                            <th className="px-6 py-4 font-semibold text-right">Comissão (Filtro)</th>
                                            <th className="px-6 py-4 font-semibold text-right">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredTransactions.map((t) => {
                                            let commissionValue = t.total_commission_value;
                                            if (selectedCollaborator !== 'all') {
                                                const collabCommissions = t.transaction_collaborators?.filter(
                                                    tc => tc.collaborator_id === selectedCollaborator
                                                );
                                                commissionValue = collabCommissions?.reduce((acc, curr) => acc + curr.commission_value, 0) || 0;
                                            }

                                            return (
                                                <tr key={t.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                                                    <td className="px-6 py-4 text-slate-400 whitespace-nowrap">
                                                        {format(parseISO(t.date), "dd/MM/yyyy HH:mm")}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        {t.customer_name && <div className="font-semibold text-white mb-0.5">{t.customer_name}</div>}
                                                        <div className="font-medium text-slate-200">{t.vehicle_model || '-'}</div>
                                                        <div className="text-xs text-slate-500">{t.vehicle_plate || '-'}</div>
                                                    </td>
                                                    <td className="px-6 py-4 text-slate-300">
                                                        {getServiceName(t.service_id)}
                                                    </td>
                                                    <td className="px-6 py-4 text-right font-medium text-blue-400">
                                                        {formatCurrency(t.final_price)}
                                                    </td>
                                                    <td className="px-6 py-4 text-right font-medium text-emerald-400">
                                                        {formatCurrency(commissionValue)}
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        <div className="flex items-center justify-end gap-2">
                                                            <button
                                                                onClick={() => navigate(`/edit-sale/${t.id}`)}
                                                                className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-lg transition-colors border border-blue-500/20 hover:border-blue-500"
                                                                title="Editar Venda"
                                                            >
                                                                <Edit2 className="w-4 h-4" />
                                                            </button>
                                                            <button
                                                                onClick={() => handleDelete(t.id)}
                                                                className="p-2 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white rounded-lg transition-colors border border-rose-500/20 hover:border-rose-500"
                                                                title="Excluir Venda"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {filteredTransactions.length === 0 && (
                                            <tr>
                                                <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                                                    Nenhum serviço encontrado com os filtros atuais.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
