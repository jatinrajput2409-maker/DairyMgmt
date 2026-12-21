import React, { useState } from 'react';
import { Building2, Calculator, CheckCircle2, KeyRound, Lock, Mail, Plus, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { Badge, Card } from '../../components/ui/Common';
import { ModuleTabsShell } from '../../components/ui/ModuleTabsShell';
import { RateEnginePage } from '../procurement/RateEnginePage';
import type { BusinessProfile } from '../../types/erp';

export const AuthAndSetupPage: React.FC = () => {
  const {
    isAuthenticated,
    loginUser,
    business,
    updateBusiness,
    branches,
    addBranch,
    activeSubTab,
    openModule,
    notify,
  } = useDairy();

  const [authTab, setAuthTab] = useState<'login' | 'register' | 'forgot'>('login');
  const [loginEmail, setLoginEmail] = useState(business.email);
  const [loginPass, setLoginPass] = useState('dairy@2026');
  const [forgotSent, setForgotSent] = useState(false);

  const [bizFormState, setBizFormState] = useState<{ companyId: string; data: BusinessProfile }>({
    companyId: business.id,
    data: business,
  });
  const bizForm = bizFormState.companyId === business.id ? bizFormState.data : business;
  const setBizForm = (data: BusinessProfile) => setBizFormState({ companyId: business.id, data });
  const [newBranch, setNewBranch] = useState({ name: '', code: '', city: '', manager: '', phone: '' });

  const handleSaveBusiness = (e: React.FormEvent) => {
    e.preventDefault();
    updateBusiness(bizForm);
  };

  const handleAddBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranch.name || !newBranch.code) return;
    addBranch({
      ...newBranch,
      rawCowMilkL: 0,
      rawBuffaloMilkL: 0,
      processedMilkL: 0,
      active: true,
    });
    setNewBranch({ name: '', code: '', city: '', manager: '', phone: '' });
  };

  if (!isAuthenticated) {
    return (
      <div className="relative min-h-screen w-full overflow-hidden bg-emerald-950">
        {/* Full-screen Dairy Farm Background Image */}
        <img
          src="https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1600&q=80"
          alt="Gokul Fresh Dairy Farm"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-75"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-950/75 via-emerald-900/35 to-white/95" />
        <div className="pointer-events-none absolute -top-20 -left-20 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute -bottom-24 right-10 h-80 w-80 rounded-full bg-white/20 blur-3xl animate-pulse [animation-delay:1.5s]" />

        <div className="relative z-10 grid min-h-screen w-full md:grid-cols-2">
          {/* Left Side: Gokul Fresh Dairy Branding */}
          <div className="flex flex-col justify-between p-8 sm:p-12 text-white">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-emerald-200" />
                Smart Dairy ERP
              </div>
              <h1 className="mt-6 text-3xl font-extrabold tracking-tight leading-tight">
                Gokul Fresh Dairy
              </h1>
              <p className="mt-2 text-sm font-medium text-emerald-100/90">
                Freshness, Quality &amp; Trust
              </p>
            </div>

            {/* Animated Cow Illustration in Left Empty Space */}
            <div className="my-6 flex items-center justify-center md:justify-start">
              <div className="relative flex items-center justify-center rounded-3xl border border-white/20 bg-white/10 p-5 shadow-lg backdrop-blur-md animate-[bounce_3.5s_ease-in-out_infinite]">
                <svg
                  viewBox="0 0 120 110"
                  className="h-32 w-32 drop-shadow-md"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-label="Animated Dairy Cow"
                >
                  {/* Horns */}
                  <path d="M32 24 C26 14, 34 10, 40 20" fill="#FDE68A" />
                  <path d="M88 24 C94 14, 86 10, 80 20" fill="#FDE68A" />
                  {/* Ears */}
                  <ellipse cx="24" cy="36" rx="11" ry="6" transform="rotate(-20 24 36)" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
                  <ellipse cx="96" cy="36" rx="11" ry="6" transform="rotate(20 96 36)" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
                  {/* Head */}
                  <rect x="28" y="20" width="64" height="58" rx="26" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
                  {/* Cow Spots */}
                  <path d="M34 32 C44 26, 50 38, 42 46 C36 50, 30 42, 34 32 Z" fill="#1E293B" />
                  <circle cx="76" cy="34" r="7" fill="#1E293B" />
                  {/* Eyes */}
                  <circle cx="46" cy="48" r="4" fill="#0F172A" />
                  <circle cx="74" cy="48" r="4" fill="#0F172A" />
                  <circle cx="47.5" cy="46.5" r="1.3" fill="#FFFFFF" />
                  <circle cx="75.5" cy="46.5" r="1.3" fill="#FFFFFF" />
                  {/* Snout */}
                  <rect x="34" y="58" width="52" height="28" rx="14" fill="#FBCFE8" stroke="#1E293B" strokeWidth="2.5" />
                  <circle cx="48" cy="70" r="3" fill="#9D174D" />
                  <circle cx="72" cy="70" r="3" fill="#9D174D" />
                  <path d="M52 78 Q60 84 68 78" stroke="#9D174D" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                  {/* Bell */}
                  <circle cx="60" cy="94" r="7" fill="#FBBF24" stroke="#B45309" strokeWidth="2" />
                </svg>
              </div>
            </div>

            <div className="space-y-2.5 text-xs text-emerald-50">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                Multi-Tenant Isolation
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                Role-Based Access
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                English &amp; हिंदी Support
              </div>
            </div>
          </div>

          {/* Right Side: Glass-Effect Login Card */}
          <div className="flex items-center justify-center p-6 sm:p-10 md:justify-end md:pr-[80px]">
            <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xl transition-all sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-6 flex gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              {(['login', 'register', 'forgot'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => {
                    setAuthTab(tab);
                    setForgotSent(false);
                  }}
                  className={`flex-1 rounded-lg py-2 text-xs font-semibold capitalize transition-all ${
                    authTab === tab
                      ? 'bg-white text-green-800 shadow-xs dark:bg-slate-900 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {tab === 'forgot' ? 'Reset' : tab}
                </button>
              ))}
            </div>

            {authTab === 'login' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  loginUser(loginEmail);
                }}
                className="space-y-4"
              >
                <h2 className="text-lg font-bold">Sign In</h2>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Work Email</label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Password</label>
                  <div className="relative mt-1">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      required
                      value={loginPass}
                      onChange={(e) => setLoginPass(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-slate-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      defaultChecked
                      className="h-3.5 w-3.5 rounded border-slate-300 text-green-700 focus:ring-green-600"
                    />
                    Remember Me
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('forgot');
                      setForgotSent(false);
                    }}
                    className="font-semibold text-green-700 hover:underline dark:text-emerald-400"
                  >
                    Forgot Password?
                  </button>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-green-700 to-emerald-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-green-700/25 transition-all hover:from-green-800 hover:to-emerald-700"
                >
                  Sign In
                </button>
              </form>
            )}

            {authTab === 'register' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateBusiness(bizForm);
                  loginUser(bizForm.email);
                }}
                className="space-y-3"
              >
                <h2 className="text-lg font-bold">Register Dairy Business</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Business Name"
                    value={bizForm.name}
                    onChange={(e) => setBizForm({ ...bizForm, name: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    required
                    placeholder="Owner Name"
                    value={bizForm.ownerName}
                    onChange={(e) => setBizForm({ ...bizForm, ownerName: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email"
                    value={bizForm.email}
                    onChange={(e) => setBizForm({ ...bizForm, email: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <select
                    value={bizForm.businessType}
                    onChange={(e) => setBizForm({ ...bizForm, businessType: e.target.value as BusinessProfile['businessType'] })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option>Dairy Shop</option>
                    <option>Collection Center</option>
                    <option>Dairy Farm</option>
                    <option>Milk Processing</option>
                    <option>Multi-Branch Dairy</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-700 py-2.5 text-sm font-semibold text-white hover:bg-green-800"
                >
                  <UserPlus className="h-4 w-4" />
                  Start Free Trial
                </button>
              </form>
            )}

            {authTab === 'forgot' && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold">Reset Password</h2>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  onClick={() => {
                    setForgotSent(true);
                    notify('Reset Link Sent (Demo)', `Prepared for ${loginEmail}`, 'info');
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-700 py-2.5 text-sm font-semibold text-white hover:bg-green-800"
                >
                  <KeyRound className="h-4 w-4" />
                  Send Reset Link
                </button>
                {forgotSent && (
                  <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    Demo: Reset link prepared for {loginEmail}.
                  </p>
                )}
              </div>
            )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'profile', label: 'Shop Details', icon: <Building2 className="h-3.5 w-3.5" /> },
    { id: 'branches', label: 'Branches', icon: <Plus className="h-3.5 w-3.5" /> },
    { id: 'rates', label: 'Milk Rate Settings', icon: <Calculator className="h-3.5 w-3.5" /> },
    { id: 'roles', label: 'User Roles', icon: <ShieldCheck className="h-3.5 w-3.5" /> },
  ];
  const currentTab = tabs.some((t) => t.id === activeSubTab) ? activeSubTab : 'profile';

  return (
    <ModuleTabsShell
      title="Shop Setup"
      tabs={tabs}
      activeTab={currentTab}
      onTabChange={(id) => openModule('setup', id)}
    >
      {currentTab === 'profile' && (
        <Card title="Dairy Business Profile & GST">
          <form onSubmit={handleSaveBusiness} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-500">Business Name</label>
              <input
                value={bizForm.name}
                onChange={(e) => setBizForm({ ...bizForm, name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Owner Name</label>
              <input
                value={bizForm.ownerName}
                onChange={(e) => setBizForm({ ...bizForm, ownerName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Phone</label>
              <input
                value={bizForm.phone}
                onChange={(e) => setBizForm({ ...bizForm, phone: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">GSTIN</label>
              <input
                value={bizForm.gstNumber}
                onChange={(e) => setBizForm({ ...bizForm, gstNumber: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Business Type</label>
              <select
                value={bizForm.businessType}
                onChange={(e) =>
                  setBizForm({ ...bizForm, businessType: e.target.value as BusinessProfile['businessType'] })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option>Dairy Shop</option>
                <option>Collection Center</option>
                <option>Dairy Farm</option>
                <option>Milk Processing</option>
                <option>Multi-Branch Dairy</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">Logo Monogram</label>
              <input
                maxLength={3}
                value={bizForm.logoText}
                onChange={(e) => setBizForm({ ...bizForm, logoText: e.target.value.toUpperCase() })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-slate-500">Address</label>
              <input
                value={bizForm.address}
                onChange={(e) => setBizForm({ ...bizForm, address: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                className="rounded-xl bg-green-700 px-5 py-2 text-sm font-semibold text-white hover:bg-green-800"
              >
                Save Profile
              </button>
            </div>
          </form>
        </Card>
      )}

      {currentTab === 'branches' && (
        <Card title="Branches">
          <div className="grid gap-4 md:grid-cols-3 mb-5">
            {branches.map((b) => (
              <div key={b.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-green-700 dark:text-emerald-400">
                    <Building2 className="h-4 w-4" />
                    {b.code}
                  </span>
                  <Badge variant="green">Active</Badge>
                </div>
                <p className="mt-2 font-semibold">{b.name}</p>
                <p className="text-xs text-slate-500">
                  {b.city} • {b.manager}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2 text-center text-[11px] dark:bg-slate-800">
                  <div>
                    <p className="text-slate-400">Cow</p>
                    <p className="font-bold">{b.rawCowMilkL}L</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Buf</p>
                    <p className="font-bold">{b.rawBuffaloMilkL}L</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Proc</p>
                    <p className="font-bold">{b.processedMilkL}L</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddBranch} className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-6 dark:bg-slate-800/60">
            <input
              required
              placeholder="Branch Name"
              value={newBranch.name}
              onChange={(e) => setNewBranch({ ...newBranch, name: e.target.value })}
              className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              required
              placeholder="Code"
              value={newBranch.code}
              onChange={(e) => setNewBranch({ ...newBranch, code: e.target.value.toUpperCase() })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              placeholder="City"
              value={newBranch.city}
              onChange={(e) => setNewBranch({ ...newBranch, city: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              placeholder="Manager"
              value={newBranch.manager}
              onChange={(e) => setNewBranch({ ...newBranch, manager: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-green-700 px-3 py-2 text-xs font-semibold text-white hover:bg-green-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Branch
            </button>
          </form>
        </Card>
      )}

      {currentTab === 'rates' && <RateEnginePage />}

      {currentTab === 'roles' && (
        <Card title="Role-Based Access Matrix">
          <div className="grid gap-3 md:grid-cols-2">
            {[
              { role: 'Super Admin', scope: 'SaaS Tenants, Plans, Audit Logs, Backups', badge: 'Platform' as const },
              { role: 'Dairy Admin', scope: 'All Branches, Rates, Finance, Setup', badge: 'Full' as const },
              { role: 'Branch Manager', scope: 'Assigned Branch Ops, Staff, Reports', badge: 'Branch' as const },
              { role: 'Operator / Staff', scope: 'Collection Desk, POS Billing, Delivery', badge: 'Desk' as const },
            ].map((r) => (
              <div
                key={r.role}
                className="flex items-start justify-between rounded-xl border border-slate-100 p-3.5 text-xs dark:border-slate-800"
              >
                <div>
                  <p className="font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-green-600" />
                    {r.role}
                  </p>
                  <p className="mt-1 text-slate-500">{r.scope}</p>
                </div>
                <Badge variant="green">{r.badge}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </ModuleTabsShell>
  );
};
