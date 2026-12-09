import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2, RefreshCw, Package, Layers, MessageSquare, ShieldAlert, Receipt
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function CustomerDashboardPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [designs, setDesigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedbackMap, setFeedbackMap] = useState({});
  const [busyProofId, setBusyProofId] = useState(null);
  const [banner, setBanner] = useState(
    searchParams.get('newOrder')
      ? `Order ${searchParams.get('newOrder')} captured! Review and approve Proof v1 below to unlock production.`
      : ''
  );

  async function fetchData() {
    try {
      const [ordData, desData] = await Promise.all([apiRequest('/orders'), apiRequest('/designs')]);
      setOrders(ordData);
      setDesigns(desData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchData();
  }, [user]);

  async function handleProofResponse(proofId, action) {
    setBusyProofId(proofId);
    try {
      const comment = feedbackMap[proofId] || '';
      const res = await apiRequest(`/proofs/${proofId}/respond`, {
        method: 'POST',
        body: JSON.stringify({ action, comment })
      });
      if (res.productionUnlocked) {
        setBanner(`Proof approved! Server print-file engine generated production bundle: ${res.productionFolder}.zip`);
      } else {
        setBanner(`Revision requested. Proof v${res.proof.version_number} has been logged for review.`);
      }
      await fetchData();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyProofId(null);
    }
  }

  async function handleOneClickReorder(design) {
    try {
      const cfg = design.config_json || {};
      const res = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({
          productId: design.product_id,
          savedDesignId: design.id,
          config: cfg,
          canvasJson: design.canvas_json,
          previewUrl: design.preview_url,
          notes: `One-click reorder from saved design: ${design.title}`
        })
      });
      setBanner(`One-click reorder placed (${res.order.order_number})! Proof v1 is ready for sign-off.`);
      await fetchData();
    } catch (err) {
      alert(err.message);
    }
  }

  function downloadReceipt(order) {
    const receiptText = [
      'DIGITAL HEROES LTD — TAX INVOICE / RECEIPT',
      '==========================================',
      `Invoice / Order #: ${order.order_number}`,
      `Date: ${new Date(order.created_at).toLocaleDateString()}`,
      `Customer: ${profile?.full_name} (${profile?.email})`,
      `Product: ${order.products?.name} (${order.products?.division_label})`,
      `Specs: ${order.config_json?.widthMm}x${order.config_json?.heightMm}mm | ${order.config_json?.materialName}`,
      `Quantity: ${order.quantity} units @ £${Number(order.unit_price).toFixed(2)}`,
      `Volume Discount: -£${Number(order.discount_amount).toFixed(2)}`,
      `Subtotal (Ex. VAT): £${Number(order.subtotal).toFixed(2)}`,
      `VAT (20%): £${Number(order.vat_amount).toFixed(2)}`,
      `TOTAL PAID: £${Number(order.total_amount).toFixed(2)}`,
      `Payment Status: ${order.payment_status.toUpperCase()}`,
      '',
      'XERO ACCOUNTING PAYLOAD:',
      JSON.stringify(order.xero_payload, null, 2)
    ].join('\n');

    const blob = new Blob([receiptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${order.order_number}_VAT_Receipt.txt`;
    a.click();
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="bg-white border border-[#0B0F19] rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase text-[#2563EB] font-semibold">Customer Portal // Isolated Account</span>
          <h1 className="text-2xl font-bold mt-0.5">{profile?.full_name || user?.email}</h1>
          <p className="text-xs text-[#64748B] mt-1">
            {profile?.email} {profile?.company_name ? `• ${profile.company_name}` : ''} • Role: <strong className="uppercase">{profile?.role}</strong>
          </p>
        </div>
        <div className="flex gap-4 text-center">
          <div className="px-4 py-2 rounded-md bg-[#F8F9FB] border border-[#0B0F19]">
            <div className="text-xl font-bold font-display">{orders.length}</div>
            <div className="text-[11px] text-[#64748B]">Total Orders</div>
          </div>
          <div className="px-4 py-2 rounded-md bg-[#F8F9FB] border border-[#0B0F19]">
            <div className="text-xl font-bold font-display">{designs.length}</div>
            <div className="text-[11px] text-[#64748B]">Saved Designs</div>
          </div>
        </div>
      </div>

      {banner && (
        <div className="p-4 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
          <span>{banner}</span>
          <button onClick={() => setBanner('')} className="underline ml-4">Dismiss</button>
        </div>
      )}

      <section className="space-y-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Package className="w-5 h-5 text-[#2563EB]" /> Active Orders & Versioned Proof Sign-Off
        </h2>

        {loading ? (
          <div className="p-8 bg-white rounded-lg border border-[#0B0F19] text-sm text-[#64748B]">Loading order history...</div>
        ) : orders.length === 0 ? (
          <div className="p-8 bg-white rounded-lg border border-[#0B0F19] text-center space-y-3">
            <p className="text-sm text-[#64748B]">No print orders yet. Configure your first job in the Web-to-Print Studio.</p>
            <button onClick={() => navigate('/studio')} className="px-4 py-2 rounded-md bg-[#2563EB] text-white text-xs font-semibold">
              Open Print Studio
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const sortedProofs = [...(order.proof_versions || [])].sort((a, b) => b.version_number - a.version_number);
              const latestProof = sortedProofs[0];
              const isApproved = sortedProofs.some((p) => p.status === 'approved');

              return (
                <div key={order.id} className="bg-white border border-[#0B0F19] rounded-lg p-6 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#0B0F19]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-[#0B0F19]">{order.order_number}</span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#0B0F19] text-white">
                          STAGE: {order.status}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                          order.payment_status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {order.payment_status.toUpperCase()}
                        </span>
                      </div>
                      <h3 className="font-bold text-base mt-1">
                        {order.products?.name} — {order.quantity} units ({order.config_json?.widthMm}×{order.config_json?.heightMm}mm, {order.config_json?.materialName})
                      </h3>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-lg font-bold font-display">£{Number(order.total_amount).toFixed(2)}</div>
                        <div className="text-[11px] text-[#64748B]">Inc. £{Number(order.vat_amount).toFixed(2)} VAT</div>
                      </div>
                      <button
                        onClick={() => downloadReceipt(order)}
                        className="px-3 py-2 rounded-md border border-[#0B0F19] hover:bg-[#F8F9FB] text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Receipt className="w-3.5 h-3.5" /> Receipt
                      </button>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-12 gap-6 items-start">
                    <div className="md:col-span-4 bg-[#F8F9FB] rounded-md p-3 border border-[#0B0F19]">
                      {latestProof?.proof_image_url ? (
                        <img src={latestProof.proof_image_url} alt="Proof preview" className="w-full rounded-lg border border-[#0B0F19]" />
                      ) : (
                        <div className="h-36 flex items-center justify-center text-xs font-mono text-[#64748B]">
                          Vector / CSV Production Specification
                        </div>
                      )}
                      <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-[#64748B]">
                        <span>Proof v{latestProof?.version_number || 1}</span>
                        <span>Bleed: +{order.products?.bleed_mm || 3}mm</span>
                      </div>
                    </div>

                    <div className="md:col-span-8 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold">Proof Version Log ({sortedProofs.length} revision{sortedProofs.length > 1 ? 's' : ''})</h4>
                        {isApproved ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Proof Approved — Production Unlocked
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                            <ShieldAlert className="w-3.5 h-3.5" /> Awaiting Customer Approval (Print Locked)
                          </span>
                        )}
                      </div>

                      <div className="space-y-2">
                        {sortedProofs.map((p) => (
                          <div key={p.id} className="p-3 rounded-md bg-[#F8F9FB] border border-[#0B0F19] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <span className="font-mono font-bold mr-2">v{p.version_number}</span>
                              <span className="text-[#64748B]">{p.staff_note}</span>
                              {p.customer_comment && (
                                <p className="text-[#0B0F19] font-medium mt-1">Customer note: "{p.customer_comment}"</p>
                              )}
                            </div>
                            <span className={`font-mono uppercase text-[10px] px-2 py-0.5 rounded font-bold shrink-0 ${
                              p.status === 'approved'
                                ? 'bg-emerald-200 text-emerald-900'
                                : p.status === 'changes_requested'
                                ? 'bg-red-200 text-red-900'
                                : 'bg-amber-200 text-amber-900'
                            }`}>
                              {p.status}
                            </span>
                          </div>
                        ))}
                      </div>

                      {latestProof && latestProof.status === 'pending' && (
                        <div className="pt-2 space-y-2">
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="Optional approval note or requested revision details..."
                              value={feedbackMap[latestProof.id] || ''}
                              onChange={(e) => setFeedbackMap({ ...feedbackMap, [latestProof.id]: e.target.value })}
                              className="flex-1 px-3 py-2 rounded-md border border-[#0B0F19] text-xs"
                            />
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              disabled={busyProofId === latestProof.id}
                              onClick={() => handleProofResponse(latestProof.id, 'approve')}
                              className="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {busyProofId === latestProof.id ? 'Generating Print Files...' : `Approve Proof v${latestProof.version_number} for Print`}
                            </button>
                            <button
                              disabled={busyProofId === latestProof.id}
                              onClick={() => handleProofResponse(latestProof.id, 'request_changes')}
                              className="px-4 py-2 rounded-md bg-white border border-[#0B0F19] hover:bg-red-50 text-red-700 text-xs font-semibold flex items-center gap-1.5"
                            >
                              <MessageSquare className="w-3.5 h-3.5" /> Request Revision (Create v{latestProof.version_number + 1})
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Layers className="w-5 h-5 text-[#2563EB]" /> Saved Designs & One-Click Reorder
        </h2>
        {designs.length === 0 ? (
          <div className="p-6 bg-white rounded-lg border border-[#0B0F19] text-xs text-[#64748B]">
            Saved artwork configurations will appear here for instant repeat ordering.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {designs.map((d) => (
              <div key={d.id} className="bg-white border border-[#0B0F19] rounded-lg p-4 flex flex-col justify-between space-y-4">
                <div>
                  {d.preview_url && (
                    <img src={d.preview_url} alt={d.title} className="w-full h-36 object-cover rounded-md border border-[#0B0F19] mb-3" />
                  )}
                  <div className="text-[11px] font-mono uppercase text-[#2563EB]">{d.products?.division_label}</div>
                  <h3 className="font-bold text-sm">{d.title}</h3>
                  <p className="text-xs font-mono text-[#64748B] mt-1">
                    {d.config_json?.widthMm}×{d.config_json?.heightMm}mm • {d.config_json?.materialName} • {d.config_json?.quantity} units
                  </p>
                </div>
                <button
                  onClick={() => handleOneClickReorder(d)}
                  className="w-full py-2.5 rounded-md bg-[#0B0F19] hover:bg-[#2563EB] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> One-Click Reorder (£{Number(d.config_json?.totalAmount || 0).toFixed(2)})
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
