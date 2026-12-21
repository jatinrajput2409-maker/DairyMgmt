import React, { useMemo, useState } from 'react';
import { useDairy } from '../../context/DairyContext';
import { CompanyForm, type CompanyFormState } from '../../components/admin/CompanyForm';
import { CompanyListTable } from '../../components/admin/CompanyListTable';
import { PlanSettingsSection } from '../../components/admin/PlanSettingsSection';
import { PlanFormModal, type PlanDraft } from '../../components/admin/PlanFormModal';
import type { BusinessProfile, Company, SubscriptionPlanConfig } from '../../types/erp';

const createEmptyPlanDraft = (): PlanDraft => ({
  name: '',
  monthlyPrice: '1499',
  yearlyPrice: '14990',
  maxBranches: '3',
  maxUsers: '10',
  maxFarmers: '500',
  features: ['Milk Collection Desk', 'POS Thermal Billing'],
});

export const CompanyOnboardPage: React.FC<{ activeTab?: 'companies' | 'settings' }> = ({
  activeTab = 'companies',
}) => {
  const {
    companies,
    allBranches,
    allManagers,
    plans,
    addCompany,
    updateCompany,
    toggleCompanyActiveStatus,
    setActiveCompany,
    updatePlanConfig,
    addPlanConfig,
    deletePlanConfig,
    resetPlansToDefault,
    openModule,
  } = useDairy();

  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [planDraft, setPlanDraft] = useState<PlanDraft>(createEmptyPlanDraft);
  const [newFeatureText, setNewFeatureText] = useState('');
  const [planFormError, setPlanFormError] = useState('');

  const defaultPlanName = plans[2]?.name || plans[0]?.name || 'Professional';

  const [form, setForm] = useState<CompanyFormState>({
    name: '',
    ownerName: '',
    phone: '',
    email: '',
    city: '',
    address: '',
    gstNumber: '',
    businessType: 'Multi-Branch Dairy',
    plan: defaultPlanName as BusinessProfile['plan'],
    logoText: '',
    active: true,
    setAsActiveNow: false,
  });

  const nextCode = `CMP-${101 + companies.length}`;

  const openEditPlanModal = (plan: SubscriptionPlanConfig) => {
    setPlanFormError('');
    setNewFeatureText('');
    setPlanDraft({
      id: plan.id,
      name: plan.name,
      monthlyPrice: String(plan.monthlyPrice),
      yearlyPrice: String(plan.yearlyPrice),
      maxBranches: String(plan.maxBranches),
      maxUsers: String(plan.maxUsers),
      maxFarmers: String(plan.maxFarmers),
      features: plan.features.length > 0 ? [...plan.features] : [''],
    });
    setPlanModalOpen(true);
  };

  const openNewPlanModal = () => {
    setPlanFormError('');
    setNewFeatureText('');
    setPlanDraft(createEmptyPlanDraft());
    setPlanModalOpen(true);
  };

  const handleAddFeatureToDraft = () => {
    const trimmed = newFeatureText.trim();
    if (!trimmed) return;
    setPlanDraft((prev) => ({
      ...prev,
      features: [...prev.features.filter((f) => f.trim().length > 0), trimmed],
    }));
    setNewFeatureText('');
  };

  const handleSavePlanModal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = planDraft.name.trim();
    if (!trimmedName) {
      setPlanFormError('Plan name is required.');
      return;
    }
    const duplicateName = plans.some(
      (p) => p.name.trim().toLowerCase() === trimmedName.toLowerCase() && p.id !== planDraft.id
    );
    if (duplicateName) {
      setPlanFormError(`A plan named "${trimmedName}" already exists.`);
      return;
    }

    const monthlyPrice = Number(planDraft.monthlyPrice);
    const yearlyPrice = Number(planDraft.yearlyPrice);
    const maxBranches = Number(planDraft.maxBranches);
    const maxUsers = Number(planDraft.maxUsers);
    const maxFarmers = Number(planDraft.maxFarmers);

    if (
      Number.isNaN(monthlyPrice) ||
      monthlyPrice < 0 ||
      Number.isNaN(yearlyPrice) ||
      yearlyPrice < 0
    ) {
      setPlanFormError('Monthly and Yearly prices cannot be negative.');
      return;
    }
    if (maxBranches < 1 || maxUsers < 1 || maxFarmers < 1) {
      setPlanFormError('Branch, User, and Farmer limits must be at least 1.');
      return;
    }

    const pendingFeature = newFeatureText.trim();
    const cleanedFeatures = [
      ...planDraft.features.map((f) => f.trim()).filter(Boolean),
      ...(pendingFeature ? [pendingFeature] : []),
    ];

    const payload = {
      name: trimmedName,
      monthlyPrice,
      yearlyPrice,
      maxBranches: Math.round(maxBranches),
      maxUsers: Math.round(maxUsers),
      maxFarmers: Math.round(maxFarmers),
      features: cleanedFeatures,
    };

    if (planDraft.id) {
      updatePlanConfig({ id: planDraft.id, ...payload });
    } else {
      addPlanConfig(payload);
    }

    setPlanModalOpen(false);
    setNewFeatureText('');
    setPlanFormError('');
  };

  const filteredCompanies = useMemo(() => {
    return companies.filter((c) => {
      if (statusFilter === 'ACTIVE' && !c.active) return false;
      if (statusFilter === 'INACTIVE' && c.active) return false;
      return true;
    });
  }, [companies, statusFilter]);

  const activeCount = useMemo(() => companies.filter((c) => c.active).length, [companies]);
  const inactiveCount = useMemo(() => companies.filter((c) => !c.active).length, [companies]);

  const getCompanyBranchCount = (companyId: string) =>
    allBranches.filter((b) => (b.companyId || 'comp-1') === companyId).length;

  const getCompanyManagerCount = (companyId: string) =>
    allManagers.filter((m) => m.companyId === companyId).length;

  const resetForm = () => {
    setForm({
      name: '',
      ownerName: '',
      phone: '',
      email: '',
      city: '',
      address: '',
      gstNumber: '',
      businessType: 'Multi-Branch Dairy',
      plan: defaultPlanName,
      logoText: '',
      active: true,
      setAsActiveNow: false,
    });
  };

  const openAddForm = () => {
    setEditingCompany(null);
    resetForm();
    setViewMode('form');
  };

  const openEditForm = (c: Company) => {
    setEditingCompany(c);
    setForm({
      name: c.name,
      ownerName: c.ownerName,
      phone: c.phone,
      email: c.email,
      city: c.city,
      address: c.address,
      gstNumber: c.gstNumber,
      businessType: c.businessType,
      plan: c.plan,
      logoText: c.logoText,
      active: c.active,
      setAsActiveNow: c.setActive,
    });
    setViewMode('form');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    const monogram =
      form.logoText.trim().toUpperCase() ||
      trimmedName
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0] || '')
        .join('')
        .toUpperCase() ||
      'CO';

    const payload = {
      name: trimmedName,
      ownerName: form.ownerName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      city: form.city.trim(),
      address: form.address.trim() || form.city.trim(),
      gstNumber: form.gstNumber.trim().toUpperCase(),
      businessType: form.businessType,
      plan: form.plan,
      logoText: monogram.slice(0, 3),
      active: form.active,
    };

    if (editingCompany) {
      updateCompany(editingCompany.id, payload);
      if (form.setAsActiveNow && payload.active && !editingCompany.setActive) {
        setActiveCompany(editingCompany.id);
      }
    } else {
      addCompany(payload, form.setAsActiveNow && payload.active);
    }

    setEditingCompany(null);
    resetForm();
    setViewMode('list');
  };

  if (activeTab === 'settings') {
    return (
      <div className="space-y-5">
        <PlanSettingsSection
          plans={plans}
          companies={companies}
          billingCycle={billingCycle}
          onBillingCycleChange={setBillingCycle}
          onResetDefaults={resetPlansToDefault}
          onNewPlan={openNewPlanModal}
          onEditPlan={openEditPlanModal}
          onDeletePlan={deletePlanConfig}
        />
        <PlanFormModal
          open={planModalOpen}
          planDraft={planDraft}
          setPlanDraft={setPlanDraft}
          newFeatureText={newFeatureText}
          setNewFeatureText={setNewFeatureText}
          planFormError={planFormError}
          onAddFeature={handleAddFeatureToDraft}
          onSubmit={handleSavePlanModal}
          onClose={() => setPlanModalOpen(false)}
        />
      </div>
    );
  }

  if (viewMode === 'form') {
    return (
      <CompanyForm
        form={form}
        setForm={setForm}
        editingCompany={editingCompany}
        nextCode={nextCode}
        plans={plans}
        onSubmit={handleSubmit}
        onReset={resetForm}
        onBack={() => {
          setViewMode('list');
          setEditingCompany(null);
        }}
        onOpenPlanSettings={() => openModule('company_onboard', 'settings')}
      />
    );
  }

  return (
    <CompanyListTable
      companies={filteredCompanies}
      totalCount={companies.length}
      activeCount={activeCount}
      inactiveCount={inactiveCount}
      statusFilter={statusFilter}
      onStatusFilterChange={setStatusFilter}
      getCompanyBranchCount={getCompanyBranchCount}
      getCompanyManagerCount={getCompanyManagerCount}
      onAddCompany={openAddForm}
      onEditCompany={openEditForm}
      onToggleCompanyStatus={toggleCompanyActiveStatus}
      onSetActiveCompany={setActiveCompany}
    />
  );
};
