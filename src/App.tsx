import React, { useEffect } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { useStore } from '@/store/useStore';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import NewSale from '@/pages/NewSale';
import EditSale from '@/pages/EditSale';
import Reports from '@/pages/Reports';
import Settings from '@/pages/Settings';
import { motion, AnimatePresence } from 'framer-motion'; // Corrected import path for framer-motion

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      {/* @ts-expect-error framer-motion requires key on Routes for route transitions */}
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Layout />}>
          <Route index element={
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              <Dashboard />
            </motion.div>
          } />
          <Route path="new-sale" element={
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              <NewSale />
            </motion.div>
          } />
          <Route path="edit-sale/:id" element={
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              <EditSale />
            </motion.div>
          } />
          <Route path="reports" element={
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              <Reports />
            </motion.div>
          } />
          <Route path="settings" element={
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              <Settings />
            </motion.div>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  const { fetchData, isLoading } = useStore(); // Kept original variable names

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b0f19]"> {/* Updated background color */}
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div> {/* Updated spinner size and color */}
      </div>
    );
  }

  return <AnimatedRoutes />;
}
