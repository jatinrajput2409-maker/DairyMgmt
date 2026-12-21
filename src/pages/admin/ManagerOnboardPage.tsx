import React, { useMemo, useState } from 'react';
import { useDairy } from '../../context/DairyContext';
import { ManagerForm, type ManagerFormState } from '../../components/admin/ManagerForm';
import { ManagerListTable } from '../../components/admin/ManagerListTable';
import type { Manager } from '../../types/erp';

export const ManagerOnboardPage: React.FC = () => {
  const {
    activeCompany,
    managers,
    branches,
    selectedBranchId,
    addManager,
    updateManager,
    deleteManager,
  } = useDairy();

  const defaultBranchId =
    selectedBranchId !== 'ALL' && branches.some((b) => b.id === selectedBranchId)
      ? selectedBranchId
      : branches[0]?.id || '';

  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [editingManager, setEditingManager] = useState<Manager | null>(null);
  const [branchFilter, setBranchFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const activeBranchFilter = useMemo(
    () => (branchFilter === 'ALL' || branches.some((b) => b.id === branchFilter) ? branchFilter : 'ALL'),
    [branchFilter, branches]
  );

  const [form, setForm] = useState<ManagerFormState>({
    name: '',
    mobile: '',
    email: '',
    branchId: defaultBranchId,
    designation: 'Center Manager',
    shiftAccess: 'Both',
    salaryMonthly: 32000,
    aadharLast4: '',
    username: '',
    password: '',
    active: true,
    permissions: {
      farmerOnboard: true,
      milkCollection: true,
      rateSheet: true,
      farmerHistory: true,
    },
  });

  const nextCode = `MGR-${101 + managers.length}`;

  const branchNameById = useMemo(() => {
    const map: Record<string, string> = {};
    branches.forEach((b) => {
      map[b.id] = b.name;
    });
    return map;
  }, [branches]);

  const filteredManagers = useMemo(() => {
    return managers.filter((m) => {
      if (selectedBranchId !== 'ALL' && m.branchId !== selectedBranchId) return false;
      if (activeBranchFilter !== 'ALL' && m.branchId !== activeBranchFilter) return false;
      if (statusFilter === 'ACTIVE' && !m.active) return false;
      if (statusFilter === 'INACTIVE' && m.active) return false;
      return true;
    });
  }, [managers, selectedBranchId, activeBranchFilter, statusFilter]);

  const resetForm = () => {
    setForm({
      name: '',
      mobile: '',
      email: '',
      branchId: defaultBranchId,
      designation: 'Center Manager',
      shiftAccess: 'Both',
      salaryMonthly: 32000,
      aadharLast4: '',
      username: '',
      password: '',
      active: true,
      permissions: {
        farmerOnboard: true,
        milkCollection: true,
        rateSheet: true,
        farmerHistory: true,
      },
    });
  };

  const openAddForm = () => {
    setEditingManager(null);
    resetForm();
    setViewMode('form');
  };

  const openEditForm = (m: Manager) => {
    setEditingManager(m);
    setForm({
      name: m.name,
      mobile: m.mobile,
      email: m.email,
      branchId: m.branchId || defaultBranchId,
      designation: m.designation,
      shiftAccess: m.shiftAccess,
      salaryMonthly: m.salaryMonthly,
      aadharLast4: m.aadharMasked ? m.aadharMasked.slice(-4) : '',
      username: m.username,
      password: m.password || '',
      active: m.active,
      permissions: { ...m.permissions },
    });
    setViewMode('form');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    const autoUsername =
      form.username.trim() ||
      trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');

    const payload = {
      name: trimmedName,
      mobile: form.mobile.trim(),
      email: form.email.trim(),
      branchId: form.branchId || defaultBranchId,
      designation: form.designation,
      shiftAccess: form.shiftAccess,
      salaryMonthly: Number(form.salaryMonthly) || 0,
      aadharMasked: form.aadharLast4.trim()
        ? `XXXX-XXXX-${form.aadharLast4.trim().slice(-4)}`
        : undefined,
      username: autoUsername,
      password: form.password.trim() || undefined,
      active: form.active,
      permissions: form.permissions,
    };

    if (editingManager) {
      updateManager(editingManager.id, payload);
    } else {
      addManager(payload);
    }

    setEditingManager(null);
    resetForm();
    setViewMode('list');
  };

  if (viewMode === 'form') {
    return (
      <ManagerForm
        form={form}
        setForm={setForm}
        editingManager={editingManager}
        nextCode={nextCode}
        activeCompany={activeCompany}
        branches={branches}
        onSubmit={handleSubmit}
        onReset={resetForm}
        onBack={() => {
          setViewMode('list');
          setEditingManager(null);
        }}
      />
    );
  }

  return (
    <ManagerListTable
      activeCompany={activeCompany}
      managers={filteredManagers}
      branches={branches}
      branchNameById={branchNameById}
      activeBranchFilter={activeBranchFilter}
      onBranchFilterChange={setBranchFilter}
      statusFilter={statusFilter}
      onStatusFilterChange={setStatusFilter}
      onAddManager={openAddForm}
      onEditManager={openEditForm}
      onToggleManagerStatus={(m) => updateManager(m.id, { active: !m.active })}
      onDeleteManager={deleteManager}
    />
  );
};
