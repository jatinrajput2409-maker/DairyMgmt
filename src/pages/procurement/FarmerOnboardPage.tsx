import React, { useMemo, useState } from 'react';
import { useDairy } from '../../context/DairyContext';
import { FarmerOnboardForm, type FarmerFormState } from '../../components/procurement/FarmerOnboardForm';
import { FarmerOnboardTable } from '../../components/procurement/FarmerOnboardTable';
import type { Farmer, MilkType, Shift } from '../../types/erp';

export const FarmerOnboardPage: React.FC = () => {
  const {
    farmers,
    branches,
    selectedBranchId,
    addFarmer,
    updateFarmer,
    deleteFarmer,
  } = useDairy();

  const defaultBranchId =
    selectedBranchId !== 'ALL' ? selectedBranchId : branches[0]?.id || 'br-1';

  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [editingFarmer, setEditingFarmer] = useState<Farmer | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const [form, setForm] = useState<FarmerFormState>({
    name: '',
    mobile: '',
    village: '',
    category: 'Medium',
    milkTypes: ['Cow'],
    shifts: ['Morning', 'Evening'],
    bankAccount: '',
    ifsc: '',
    aadharLast4: '',
    customRatePerLitre: '',
    branchId: defaultBranchId,
    active: true,
  });

  const nextCode = `FRM-${101 + farmers.length}`;

  const filteredFarmers = useMemo(() => {
    return farmers.filter((f) => {
      if (selectedBranchId !== 'ALL' && f.branchId !== selectedBranchId) return false;
      if (categoryFilter !== 'ALL' && f.category !== categoryFilter) return false;
      if (statusFilter === 'ACTIVE' && !f.active) return false;
      if (statusFilter === 'INACTIVE' && f.active) return false;
      return true;
    });
  }, [farmers, selectedBranchId, categoryFilter, statusFilter]);

  const toggleMilkType = (mt: MilkType) => {
    setForm((prev) => {
      const exists = prev.milkTypes.includes(mt);
      if (exists && prev.milkTypes.length === 1) return prev;
      return {
        ...prev,
        milkTypes: exists
          ? prev.milkTypes.filter((x) => x !== mt)
          : [...prev.milkTypes, mt],
      };
    });
  };

  const toggleShift = (sh: Shift) => {
    setForm((prev) => {
      const exists = prev.shifts.includes(sh);
      if (exists && prev.shifts.length === 1) return prev;
      return {
        ...prev,
        shifts: exists
          ? prev.shifts.filter((x) => x !== sh)
          : [...prev.shifts, sh],
      };
    });
  };

  const resetForm = () => {
    setForm({
      name: '',
      mobile: '',
      village: '',
      category: 'Medium',
      milkTypes: ['Cow'],
      shifts: ['Morning', 'Evening'],
      bankAccount: '',
      ifsc: '',
      aadharLast4: '',
      customRatePerLitre: '',
      branchId: defaultBranchId,
      active: true,
    });
  };

  const openAddPage = () => {
    setEditingFarmer(null);
    resetForm();
    setViewMode('form');
  };

  const openEditPage = (f: Farmer) => {
    setEditingFarmer(f);
    setForm({
      name: f.name,
      mobile: f.mobile,
      village: f.village,
      category: f.category,
      milkTypes: f.milkTypes,
      shifts: f.shifts || ['Morning', 'Evening'],
      bankAccount: f.bankAccount,
      ifsc: f.ifsc,
      aadharLast4: f.aadharMasked ? f.aadharMasked.slice(-4) : '',
      customRatePerLitre: f.customRatePerLitre ? String(f.customRatePerLitre) : '',
      branchId: f.branchId,
      active: f.active,
    });
    setViewMode('form');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      mobile: form.mobile.trim(),
      village: form.village.trim(),
      category: form.category,
      milkTypes: form.milkTypes,
      shifts: form.shifts,
      bankAccount: form.bankAccount.trim() || 'XXXX-XXXX-0000',
      ifsc: form.ifsc.trim().toUpperCase() || 'SBIN0001001',
      aadharMasked: form.aadharLast4.trim()
        ? `XXXX-XXXX-${form.aadharLast4.trim().slice(-4)}`
        : undefined,
      customRatePerLitre: form.customRatePerLitre
        ? Number(form.customRatePerLitre)
        : undefined,
      active: form.active,
      branchId: form.branchId,
    };

    if (editingFarmer) {
      updateFarmer(editingFarmer.id, payload);
    } else {
      addFarmer(payload);
    }
    setEditingFarmer(null);
    resetForm();
    setViewMode('list');
  };

  if (viewMode === 'form') {
    return (
      <FarmerOnboardForm
        form={form}
        setForm={setForm}
        editingFarmer={editingFarmer}
        nextCode={nextCode}
        onToggleMilkType={toggleMilkType}
        onToggleShift={toggleShift}
        onSubmit={handleSubmit}
        onReset={resetForm}
        onBack={() => {
          setViewMode('list');
          setEditingFarmer(null);
        }}
      />
    );
  }

  return (
    <FarmerOnboardTable
      farmers={filteredFarmers}
      categoryFilter={categoryFilter}
      onCategoryFilterChange={setCategoryFilter}
      statusFilter={statusFilter}
      onStatusFilterChange={setStatusFilter}
      onAddFarmer={openAddPage}
      onEditFarmer={openEditPage}
      onToggleFarmerStatus={(f) => updateFarmer(f.id, { active: !f.active })}
      onDeleteFarmer={deleteFarmer}
    />
  );
};
