export interface ServiceCommission {
  id: string;
  name: string;
  commission_percent: number;
}

export interface Service {
  id: string;
  name: string;
  category: string;
  default_price: number;
  active: boolean;
  commissions: ServiceCommission[];
}

export interface Collaborator {
  id: string;
  name: string;
  active: boolean;
  commission_type?: 'stage' | 'per_vehicle' | 'gross_revenue';
  commission_value?: number;
}

export interface TransactionCollaborator {
  id?: string;
  collaborator_id: string;
  stage_name: string;
  commission_value: number;
}

export interface Transaction {
  id: string;
  date: string; // ISO string
  customer_name?: string;
  vehicle_plate?: string;
  vehicle_model?: string;
  service_id: string;
  applied_price: number;
  discount_value: number;
  final_price: number;
  total_commission_value: number;
  transaction_collaborators: TransactionCollaborator[];
  notes?: string;
}

export interface DashboardStats {
  grossRevenue: number;
  totalCommission: number;
  netRevenue: number;
  transactionsCount: number;
}
