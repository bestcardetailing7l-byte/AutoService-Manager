import { create } from 'zustand';
import { Service, Collaborator, Transaction } from '@/types';

interface AppState {
  services: Service[];
  collaborators: Collaborator[];
  transactions: Transaction[];
  isLoading: boolean;

  // Actions
  fetchData: () => Promise<void>;
  addService: (service: Omit<Service, 'id' | 'active'>) => Promise<void>;
  updateService: (id: string, updates: Partial<Service>) => Promise<void>;
  toggleService: (id: string, currentActive: boolean) => Promise<void>;
  deleteService: (id: string) => Promise<void>;

  addCollaborator: (collaborator: Omit<Collaborator, 'id' | 'active'>) => Promise<void>;
  updateCollaborator: (id: string, updates: Partial<Collaborator>) => Promise<void>;
  toggleCollaborator: (id: string, currentActive: boolean) => Promise<void>;
  deleteCollaborator: (id: string) => Promise<void>;

  addTransaction: (transaction: Omit<Transaction, 'id' | 'date'>) => Promise<void>;
  updateTransaction: (id: string, transaction: Omit<Transaction, 'id' | 'date'>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
}

export const useStore = create<AppState>((set, get) => ({
  services: [],
  collaborators: [],
  transactions: [],
  isLoading: true,

  fetchData: async () => {
    set({ isLoading: true });
    try {
      const [servicesRes, collaboratorsRes, transactionsRes] = await Promise.all([
        fetch('/api/services'),
        fetch('/api/collaborators'),
        fetch('/api/transactions')
      ]);

      const services = await servicesRes.json();
      const collaborators = await collaboratorsRes.json();
      const transactions = await transactionsRes.json();

      set({ services, collaborators, transactions, isLoading: false });
    } catch (error) {
      console.error("Failed to fetch data", error);
      set({ isLoading: false });
    }
  },

  addService: async (service) => {
    const res = await fetch('/api/services', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(service)
    });
    const newService = await res.json();
    set((state) => ({ services: [...state.services, newService] }));
  },

  updateService: async (id, updates) => {
    await fetch(`/api/services/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    set((state) => ({
      services: state.services.map((s) => (s.id === id ? { ...s, ...updates } : s))
    }));
  },

  toggleService: async (id, currentActive) => {
    await fetch(`/api/services/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !currentActive })
    });
    set((state) => ({
      services: state.services.map((s) => (s.id === id ? { ...s, active: !currentActive } : s))
    }));
  },

  deleteService: async (id) => {
    await fetch(`/api/services/${id}`, { method: 'DELETE' });
    set((state) => ({ services: state.services.filter((s) => s.id !== id) }));
  },

  addCollaborator: async (collaborator) => {
    const res = await fetch('/api/collaborators', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(collaborator)
    });
    const newCollab = await res.json();
    set((state) => ({ collaborators: [...state.collaborators, newCollab] }));
  },

  updateCollaborator: async (id, updates) => {
    await fetch(`/api/collaborators/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    set((state) => ({
      collaborators: state.collaborators.map((c) => (c.id === id ? { ...c, ...updates } : c))
    }));
  },

  toggleCollaborator: async (id, currentActive) => {
    await fetch(`/api/collaborators/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !currentActive })
    });
    set((state) => ({
      collaborators: state.collaborators.map((c) => (c.id === id ? { ...c, active: !currentActive } : c))
    }));
  },

  deleteCollaborator: async (id) => {
    await fetch(`/api/collaborators/${id}`, { method: 'DELETE' });
    set((state) => ({ collaborators: state.collaborators.filter((c) => c.id !== id) }));
  },

  addTransaction: async (transaction) => {
    const res = await fetch('/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(transaction)
    });
    const newTx = await res.json();
    set((state) => ({ transactions: [...state.transactions, newTx] }));
  },

  updateTransaction: async (id, transaction) => {
    const res = await fetch(`/api/transactions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(transaction)
    });
    const updatedTx = await res.json();
    set((state) => ({
      transactions: state.transactions.map((t) => (t.id === id ? updatedTx : t))
    }));
  },

  deleteTransaction: async (id) => {
    await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
    set((state) => ({ transactions: state.transactions.filter((t) => t.id !== id) }));
  }
}));
