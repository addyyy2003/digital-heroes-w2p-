import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download, Lock, Unlock, Search, BarChart3, Users,
  Sliders, ArrowRight, FileCode2, RefreshCw
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const PIPELINE_STAGES = ['QUOTE', 'ORDER', 'ARTWORK', 'PROOF', 'PRODUCTION', 'COMPLETED'];

export default function AdminDashboardPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('pipeline');
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [divisionFilter, setDivisionFilter] = useState('ALL');
  const [busyId, setBusyId] = useState(null);

  async function loadAll() {
    try {
      const [ordData, prodData, usrData] = await Promise.all([
        apiRequest('/admin/orders'),
        apiRequest('/products'),
        apiRequest('/admin/users')
      ]);
      setOrders(ordData);
      setProducts(prodData);
      setUsersList(usrData);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (profile && profile.role !== 'admin') {
      navigate('/dashboard');
      return;
    }
    loadAll();
  }, [user, profile]);

  async function handleAdvanceStage(orderId, nextStage) {
    setBusyId(orderId);
    try {
      await apiRequest(`/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStage })
      });
      await loadAll();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRegeneratePrint(orderId) {
    setBusyId(orderId);
    try {
      const res = await apiRequest(`/admin/orders/${orderId}/generate-print`, { method: 'POST' });
      alert(`Generated production bundle: ${res.folderName}.zip`);
      await loadAll();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRoleToggle(targetUser) {
    const nextRole = targetUser.role === 'admin' ? 'customer' : 'admin';
    await apiRequest(`/admin/users/${targetUser.id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role: nextRole })
    });
    await loadAll();
  }

  const filteredOrders = orders.filter((o) => {
    const matchesStatus = statusFilter === 'ALL' || o.status === statusFilter;
    const matchesDiv = divisionFilter === 'ALL' || o.products?.division === divisionFilter;
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      o.order_number.toLowerCase().includes(q) ||
      (o.profiles?.full_name || '').toLowerCase().includes(q) ||
      (o.profiles?.email || '').toLowerCase().includes(q) ||
      (o.products?.name || '').toLowerCase().includes(q);
    return matchesStatus && matchesDiv && matchesSearch;
  });

  const totalRevenue = orders
    .filter((o) => o.payment_status === 'paid')
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-[#0B0F19] text-white rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase text-[#2563EB]">Internal Production Console // Single Source of Truth</span>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1">Staff Production Floor</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'pipeline', label: 'Job Pipeline', icon: Sliders },
            { id: 'analytics', label: 'Reports & Xero', icon: BarChart3 },
            { id: 'products', label: 'Division Params', icon: FileCode2 },
            { id: 'users', label: 'User Roles', icon: Users }
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  tab === t.id ? 'bg-[#2563EB] text-white' : 'bg-white/10 text-gray-200 hover:bg-white/20'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {PIPELINE_STAGES.map((stage) => {
          const count = orders.filter((o) => o.status === stage).length;
          return (
            <button
              key={stage}
              onClick={() => setStatusFilter(statusFilter === stage ? 'ALL' : stage)}
              className={`p-3.5 rounded-md border text-left transition-all ${
                statusFilter === stage ? 'bg-[#0B0F19] text-white border-[#0B0F19]' : 'bg-white border-[#0B0F19]'
              }`}
            >
              <div className="text-[11px] font-mono opacity-75">{stage}</div>
              <div className="text-2xl font-bold font-display mt-1">{count}</div>
            </button>
          );
        })}
      </div>

      {tab === 'pipeline' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#0B0F19] rounded-lg p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by Order ID, customer name, email, or product..."
                className="w-full pl-10 pr-3 py-2 rounded-md border border-[#0B0F19] text-xs"
              />
            </div>
            <select
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value)}
              className="px-3 py-2 rounded-md border border-[#0B0F19] text-xs font-medium"
            >
              <option value="ALL">All 6 Divisions</option>
              {products.map((p) => (
                <option key={p.id} value={p.division}>{p.division_label}</option>
              ))}
            </select>
          </div>

          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const isApproved = (order.proof_versions || []).some((p) => p.status === 'approved');
              const currentIdx = PIPELINE_STAGES.indexOf(order.status);
              const nextStage = PIPELINE_STAGES[currentIdx + 1];

              return (
                <div key={order.id} className="bg-white border border-[#0B0F19] rounded-lg p-5 space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-sm">{order.order_number}</span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#0B0F19] text-white">
                          {order.status}
                        </span>
                        {isApproved ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-100 text-emerald-800">
                            <Unlock className="w-3 h-3" /> READY FOR PRODUCTION
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-amber-100 text-amber-900">
                            <Lock className="w-3 h-3" /> APPROVAL GATE LOCKED
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-base mt-1">
                        {order.products?.division_label}: {order.products?.name} ({order.quantity} units)
                      </h3>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        Customer: <strong>{order.profiles?.full_name}</strong> ({order.profiles?.email}) • {order.config_json?.widthMm}×{order.config_json?.heightMm}mm • {order.config_json?.materialName}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isApproved && order.production_zip_url ? (
                        <a
                          href={order.production_zip_url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3.5 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" /> Download {order.production_folder_name}.zip
                        </a>
                      ) : isApproved ? (
                        <button
                          disabled={busyId === order.id}
                          onClick={() => handleRegeneratePrint(order.id)}
                          className="px-3.5 py-2 rounded-md bg-[#0B0F19] text-white text-xs font-semibold flex items-center gap-1.5"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Build Production ZIP
                        </button>
                      ) : null}

                      {nextStage && (
                        <button
                          disabled={busyId === order.id}
                          onClick={() => handleAdvanceStage(order.id, nextStage)}
                          className="px-3.5 py-2 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold flex items-center gap-1.5"
                        >
                          Advance to {nextStage} <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'analytics' && (
        <div className="bg-white border border-[#0B0F19] rounded-lg p-6 space-y-6">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-md bg-[#F8F9FB] border border-[#0B0F19]">
              <div className="text-xs font-mono text-[#64748B]">GROSS PAID REVENUE (INC. VAT)</div>
              <div className="text-3xl font-bold font-display mt-1 text-[#2563EB]">£{totalRevenue.toFixed(2)}</div>
            </div>
            <div className="p-4 rounded-md bg-[#F8F9FB] border border-[#0B0F19]">
              <div className="text-xs font-mono text-[#64748B]">TOTAL JOBS CAPTURED</div>
              <div className="text-3xl font-bold font-display mt-1">{orders.length}</div>
            </div>
            <div className="p-4 rounded-md bg-[#F8F9FB] border border-[#0B0F19]">
              <div className="text-xs font-mono text-[#64748B]">APPROVED FOR PRESS</div>
              <div className="text-3xl font-bold font-display mt-1 text-emerald-700">
                {orders.filter((o) => (o.proof_versions || []).some((p) => p.status === 'approved')).length}
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-bold text-sm mb-2">Xero-Ready Accounting Feed (Latest Order JSON Shape)</h3>
            <pre className="p-4 rounded-md bg-[#0B0F19] text-emerald-400 font-mono text-xs overflow-x-auto">
              {JSON.stringify(orders[0]?.xero_payload || { message: 'Place an order to inspect live Xero accounting structure' }, null, 2)}
            </pre>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="bg-white border border-[#0B0F19] rounded-lg p-6 space-y-4">
          <h3 className="font-bold text-base">Parameter-Driven Product Configuration (6 Divisions)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#0B0F19] font-mono text-[#64748B]">
                  <th className="py-2">Division</th>
                  <th className="py-2">Product</th>
                  <th className="py-2">Dimensions (mm)</th>
                  <th className="py-2">Setup Fee</th>
                  <th className="py-2">Rate / cm²</th>
                  <th className="py-2">Bleed</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-[#0B0F19]">
                    <td className="py-3 font-mono text-[#2563EB]">{p.division_label}</td>
                    <td className="py-3 font-bold">{p.name}</td>
                    <td className="py-3 font-mono">{p.min_width_mm}–{p.max_width_mm} × {p.min_height_mm}–{p.max_height_mm}</td>
                    <td className="py-3 font-mono">£{Number(p.base_setup_fee).toFixed(2)}</td>
                    <td className="py-3 font-mono">£{Number(p.rate_per_sq_cm).toFixed(4)}</td>
                    <td className="py-3 font-mono">{p.bleed_mm}mm</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white border border-[#0B0F19] rounded-lg p-6 space-y-4">
          <h3 className="font-bold text-base">Platform Users & Role-Based Permissions</h3>
          <div className="space-y-2">
            {usersList.map((u) => (
              <div key={u.id} className="p-3.5 rounded-md bg-[#F8F9FB] border border-[#0B0F19] flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold">{u.full_name} <span className="font-mono text-xs text-[#2563EB]">({u.role})</span></div>
                  <div className="text-xs text-[#64748B]">{u.email}</div>
                </div>
                <button
                  onClick={() => handleRoleToggle(u)}
                  className="px-3 py-1.5 rounded-lg bg-[#0B0F19] text-white text-xs font-semibold"
                >
                  Switch to {u.role === 'admin' ? 'Customer' : 'Admin'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
