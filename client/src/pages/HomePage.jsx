import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Layers,
  ShieldCheck,
  Sliders,
  Sparkles,
  Database
} from 'lucide-react';

const DIVISIONS = [
  {
    id: 'labels-stickers',
    division: 'Labels & Stickers',
    name: 'Custom Die-Cut Vinyl Labels',
    tag: 'Kiss-cut & Roll',
    minW: 20, maxW: 400, minH: 20, maxH: 400,
    defaultW: 80, defaultH: 50,
    baseRate: 0.012,
    materials: ['Matte White Vinyl', 'Gloss Clear Polypropylene', 'Holographic Chrome', 'Brushed Silver'],
    summary: 'Precision contour-cut vinyl decals with 3mm automated bleed paths and weatherproof UV laminate.',
    previewType: 'sticker'
  },
  {
    id: 'race-numbers',
    division: 'Event & Motorsport',
    name: 'Tyvek Race Bibs & Variable Numbers',
    tag: 'CSV Roster Merge',
    minW: 150, maxW: 300, minH: 120, maxH: 250,
    defaultW: 210, defaultH: 148,
    baseRate: 0.0045,
    materials: ['Tear-Proof DuPont Tyvek', 'Synthetic Waterproof Poly', '350gsm Coated Board'],
    summary: 'Batch-merge competitor names, bib numbers, and barcodes directly from CSV rosters into multi-page PDF sheets.',
    previewType: 'bib'
  },
  {
    id: 'mtb-boards',
    division: 'Cycling & Enduro',
    name: 'MTB Handlebar Number Plates',
    tag: 'High-Impact PVC',
    minW: 160, maxW: 240, minH: 150, maxH: 220,
    defaultW: 195, defaultH: 180,
    baseRate: 0.006,
    materials: ['1.2mm Flexible Polypropylene', 'Matte Anti-Glare PVC', 'Recycled HDPE'],
    summary: 'Pre-punched zip-tie mounts with high-contrast sponsor zones and automated rider number sequencing.',
    previewType: 'mtb'
  },
  {
    id: 'wide-format',
    division: 'Large Format',
    name: 'Architectural Mesh & PVC Banners',
    tag: 'Up to 5000mm',
    minW: 500, maxW: 5000, minH: 300, maxH: 2000,
    defaultW: 2000, defaultH: 800,
    baseRate: 0.00018,
    materials: ['510gsm Frontlit PVC', '370gsm Airflow Mesh', '220gsm Display Polyester'],
    summary: 'Hemmed and eyeleted outdoor hoardings rendered at true 300 DPI scale with crop marks.',
    previewType: 'banner'
  },
  {
    id: 'packaging',
    division: 'Retail Packaging',
    name: 'Custom Product Sleeves & Cartons',
    tag: 'Structural Dieline',
    minW: 80, maxW: 600, minH: 60, maxH: 450,
    defaultW: 180, defaultH: 110,
    baseRate: 0.0085,
    materials: ['350gsm Uncoated Kraft', '400gsm Silk Artboard', 'F-Flute Micro Corrugated'],
    summary: 'Locked crease and trim safe zones so client typography never crosses structural fold lines.',
    previewType: 'packaging'
  },
  {
    id: 'exhibition',
    division: 'Display & POS',
    name: 'Anodized Roller & Rigid Foamex',
    tag: 'Direct-to-Board',
    minW: 400, maxW: 2400, minH: 600, maxH: 2200,
    defaultW: 850, defaultH: 2000,
    baseRate: 0.00024,
    materials: ['5mm Matte Foamex PVC', '3mm Aluminium Dibond', '210mic Greyback Poly'],
    summary: 'Flatbed UV-cured rigid boards and tension displays engineered for rapid exhibition turnaround.',
    previewType: 'display'
  }
];

function DivisionVisual({ type }) {
  if (type === 'bib') {
    return (
      <div className="h-36 rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 flex items-center justify-center relative overflow-hidden">
        <div className="w-44 h-28 bg-white rounded-md shadow-lg p-2.5 flex flex-col justify-between border border-slate-200">
          <div className="flex items-center justify-between border-b border-slate-200 pb-1">
            <span className="text-[9px] font-bold tracking-wider uppercase text-blue-600">ULTRA TRAIL 50K</span>
            <span className="text-[8px] font-mono text-slate-400">WAVE A</span>
          </div>
          <div className="text-center">
            <div className="text-2xl font-extrabold tracking-tight text-slate-900 leading-none font-mono">1042</div>
            <div className="text-[9px] font-semibold uppercase tracking-widest text-slate-500 mt-0.5">A. MERCER • GBR</div>
          </div>
          <div className="flex justify-between items-center pt-1 border-t border-slate-100">
            <div className="h-2 w-16 bg-slate-900/80 rounded-xs" />
            <span className="text-[8px] font-mono text-slate-400">TYVEK®</span>
          </div>
        </div>
      </div>
    );
  }
  if (type === 'mtb') {
    return (
      <div className="h-36 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100/70 p-4 flex items-center justify-center">
        <div className="w-36 h-28 bg-[#0B0F19] text-white rounded-t-2xl rounded-b-3xl shadow-md p-3 flex flex-col justify-between border-2 border-blue-500">
          <div className="flex justify-between text-[8px] font-mono text-blue-400">
            <span>• DH PRO</span>
            <span>ELITE</span>
          </div>
          <div className="text-center text-3xl font-extrabold font-mono tracking-tighter text-white">
            408
          </div>
          <div className="text-center text-[8px] font-mono uppercase tracking-widest text-slate-400">
            ENDURO SERIES
          </div>
        </div>
      </div>
    );
  }
  if (type === 'banner') {
    return (
      <div className="h-36 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200/70 p-4 flex items-center justify-center">
        <div className="w-full h-20 bg-blue-600 rounded-lg shadow-md p-3 flex items-center justify-between text-white relative">
          <div>
            <div className="text-[9px] font-mono uppercase opacity-80">2000 × 800 MM • PVC</div>
            <div className="text-sm font-bold tracking-tight mt-0.5">PADDOCK SECTOR 04</div>
          </div>
          <div className="w-8 h-8 rounded-full border-2 border-white/40 flex items-center justify-center font-mono text-[10px]">
            300
          </div>
        </div>
      </div>
    );
  }
  if (type === 'packaging') {
    return (
      <div className="h-36 rounded-xl bg-gradient-to-br from-amber-50/80 to-stone-100 p-4 flex items-center justify-center">
        <div className="w-40 h-24 bg-[#EADBC8] border border-dashed border-amber-700/40 rounded-md shadow-sm p-3 flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <span className="text-[9px] font-mono text-amber-900/70">BLEED 3MM</span>
            <span className="w-2 h-2 rounded-full bg-amber-800/40" />
          </div>
          <div>
            <div className="text-xs font-bold text-stone-900">ROASTERY RESERVE</div>
            <div className="text-[9px] text-stone-600">350gsm Uncoated Kraft</div>
          </div>
        </div>
      </div>
    );
  }
  if (type === 'display') {
    return (
      <div className="h-36 rounded-xl bg-gradient-to-br from-slate-100 to-blue-50/60 p-4 flex items-center justify-center">
        <div className="w-24 h-28 bg-white border border-slate-200 rounded-md shadow-md p-2.5 flex flex-col justify-between">
          <div className="w-full h-12 rounded bg-gradient-to-tr from-[#0B0F19] to-blue-600 p-1.5 flex items-end">
            <span className="text-[8px] font-mono text-white">850×2000</span>
          </div>
          <div className="space-y-1">
            <div className="h-1.5 w-14 bg-slate-800 rounded" />
            <div className="h-1.5 w-10 bg-slate-300 rounded" />
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="h-36 rounded-xl bg-gradient-to-br from-blue-50/80 via-slate-50 to-indigo-50/70 p-4 flex items-center justify-center">
      <div className="px-5 py-3.5 rounded-2xl bg-white border-2 border-dashed border-blue-500/60 shadow-md text-center relative">
        <span className="absolute -top-2.5 left-3 px-1.5 bg-blue-600 text-white text-[8px] font-mono rounded">
          DIE-CUT CONTOUR
        </span>
        <div className="text-sm font-extrabold tracking-tight text-[#0B0F19]">DIGITAL HEROES</div>
        <div className="text-[10px] font-mono text-slate-500 mt-0.5">80 × 50 mm • Matte Vinyl</div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = DIVISIONS[selectedIdx];

  const [width, setWidth] = useState(current.defaultW);
  const [height, setHeight] = useState(current.defaultH);
  const [material, setMaterial] = useState(current.materials[0]);
  const [quantity, setQuantity] = useState(100);

  const handleDivisionChange = (idx) => {
    const next = DIVISIONS[idx];
    setSelectedIdx(idx);
    setWidth(next.defaultW);
    setHeight(next.defaultH);
    setMaterial(next.materials[0]);
  };

  // Live area + volume tier + 20% VAT pricing
  const areaCm2 = Math.max(1, (Number(width) * Number(height)) / 100);
  const rawUnit = Math.max(0.18, Number((areaCm2 * current.baseRate).toFixed(2)));
  const discountRate = quantity >= 500 ? 0.25 : quantity >= 100 ? 0.15 : quantity >= 50 ? 0.08 : 0;
  const subtotal = rawUnit * quantity;
  const discountAmount = subtotal * discountRate;
  const netTotal = subtotal - discountAmount;
  const vatAmount = netTotal * 0.2;
  const grossTotal = netTotal + vatAmount;

  const launchStudioWithSpecs = () => {
    const params = new URLSearchParams({
      division: current.id,
      width: String(width),
      height: String(height),
      material,
      qty: String(quantity)
    });
    navigate(`/studio?${params.toString()}`);
  };

  // Proportional dieline preview box
  const aspect = Math.min(2.2, Math.max(0.55, Number(width || 80) / Math.max(1, Number(height || 50))));
  const previewW = aspect >= 1 ? 148 : Math.round(92 * aspect);
  const previewH = aspect >= 1 ? Math.round(148 / aspect) : 92;

  return (
    <div className="min-h-screen bg-[#F8F9FB]">
      {/* HERO & LIVE SPEC CONFIGURATOR */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-10 pb-16 lg:pt-14 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 pt-2">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-[#2563EB] uppercase tracking-wider mb-4">
              <span>Commercial Web-to-Print Engine</span>
              <span className="text-slate-300">/</span>
              <span className="text-slate-500">UK Press Dispatch</span>
            </div>

            <h1 className="text-4xl sm:text-[52px] font-extrabold text-[#0B0F19] leading-[1.06] tracking-tight">
              Precision print manufacturing, configured in millimeters.
            </h1>

            <p className="mt-5 text-[16px] sm:text-[17px] text-slate-600 leading-relaxed max-w-xl">
              Calculate instant volume pricing across six specialist print divisions, constrain artwork inside locked bleed boundaries, merge CSV variable rosters, and sign off versioned proofs straight to our press floor.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                onClick={launchStudioWithSpecs}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold shadow-sm transition-all"
              >
                Launch Interactive Print Studio
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#divisions"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-[#0B0F19] border border-slate-200 text-sm font-semibold transition-colors"
              >
                Explore 6 Divisions
              </a>
            </div>

            {/* Clean Architectural Workflow Strip */}
            <div className="mt-12 pt-8 border-t border-slate-200/80 grid grid-cols-3 gap-6">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-[#0B0F19]">
                  <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
                  <span>300 DPI PDF/X</span>
                </div>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  Automated trim marks & 3mm bleed generation
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-[#0B0F19]">
                  <Database className="w-4 h-4 text-[#2563EB]" />
                  <span>CSV Batch Merge</span>
                </div>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  Server-side variable roster pagination
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-[#0B0F19]">
                  <FileCheck2 className="w-4 h-4 text-[#2563EB]" />
                  <span>Proof Lock v1→vN</span>
                </div>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  Hard production gate until client approval
                </p>
              </div>
            </div>
          </div>

          {/* Right Interactive Studio Quote & Live Dieline Card */}
          <div className="lg:col-span-6">
            <div className="studio-card rounded-2xl p-6 sm:p-8">
              <div className="flex items-center justify-between pb-5 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center">
                    <Sliders className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#0B0F19]">Live Spec & Quote Engine</h2>
                    <p className="text-xs text-slate-500">Real-time area calculation & tier pricing</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 font-mono text-[11px] font-semibold">
                  UK VAT 20%
                </span>
              </div>

              {/* Live Visual Dieline Preview Bar */}
              <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200/70 p-4 flex items-center justify-between gap-4">
                <div className="flex-1">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    Active Dieline Spec
                  </span>
                  <div className="text-sm font-bold text-[#0B0F19] mt-0.5">
                    {width}mm × {height}mm ({areaCm2.toFixed(1)} cm²)
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 truncate">{material}</div>
                </div>
                <div className="w-40 h-28 flex items-center justify-center bg-white rounded-lg border border-slate-200/80 p-2 shrink-0">
                  <div
                    style={{ width: `${previewW}px`, height: `${previewH}px` }}
                    className="border-2 border-dashed border-[#2563EB] bg-blue-50/50 rounded flex items-center justify-center transition-all duration-200"
                  >
                    <span className="text-[10px] font-mono font-semibold text-[#2563EB]">
                      {width}×{height}
                    </span>
                  </div>
                </div>
              </div>

              {/* Form Controls */}
              <div className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Print Division & Product
                  </label>
                  <select
                    value={selectedIdx}
                    onChange={(e) => handleDivisionChange(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-[#0B0F19] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                  >
                    {DIVISIONS.map((d, idx) => (
                      <option key={d.id} value={idx}>
                        {d.division} — {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Width ({current.minW}–{current.maxW}mm)
                    </label>
                    <input
                      type="number"
                      min={current.minW}
                      max={current.maxW}
                      value={width}
                      onChange={(e) => setWidth(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-sm text-[#0B0F19] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Height ({current.minH}–{current.maxH}mm)
                    </label>
                    <input
                      type="number"
                      min={current.minH}
                      max={current.maxH}
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-sm text-[#0B0F19] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Substrate / Material
                    </label>
                    <select
                      value={material}
                      onChange={(e) => setMaterial(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-[#0B0F19] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    >
                      {current.materials.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Run Quantity
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50000}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-sm text-[#0B0F19] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
                    />
                  </div>
                </div>
              </div>

              {/* Financial Breakdown */}
              <div className="mt-6 rounded-xl bg-[#0B0F19] text-white p-5 space-y-2.5">
                <div className="flex justify-between text-xs text-slate-400 font-mono">
                  <span>Unit Rate ({areaCm2.toFixed(0)} cm²)</span>
                  <span>£{rawUnit.toFixed(2)} / unit</span>
                </div>
                <div className="flex justify-between text-xs text-emerald-400 font-mono">
                  <span>Volume Tier Discount ({Math.round(discountRate * 100)}% off)</span>
                  <span>-£{discountAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-400 font-mono">
                  <span>UK VAT (20%)</span>
                  <span>£{vatAmount.toFixed(2)}</span>
                </div>
                <div className="pt-3 border-t border-slate-800 flex items-baseline justify-between">
                  <span className="text-xs font-mono uppercase tracking-wider text-slate-300">
                    Total Inc. VAT
                  </span>
                  <span className="text-2xl font-extrabold font-mono text-white">
                    £{grossTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              <button
                onClick={launchStudioWithSpecs}
                className="mt-5 w-full py-3.5 px-5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                Configure Artwork in Studio
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SIX SPECIALIZED PRINT DIVISIONS (VISUAL BENTO GRID) */}
      <section id="divisions" className="bg-white border-t border-slate-200/80 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[#2563EB]">
                Production Catalogue
              </span>
              <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#0B0F19]">
                Six Specialized Print Divisions
              </h2>
            </div>
            <p className="text-sm text-slate-500 max-w-md">
              Every division enforces tailored millimeter bounds, substrate pricing rules, and locked safe-zone templates in the Web-to-Print studio.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {DIVISIONS.map((item, idx) => (
              <div
                key={item.id}
                className="group rounded-2xl border border-slate-200/90 bg-white p-5 hover:border-[#2563EB]/50 hover:shadow-lg transition-all flex flex-col justify-between"
              >
                <div>
                  <DivisionVisual type={item.previewType} />

                  <div className="mt-5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#2563EB]">{item.division}</span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono text-[11px]">
                      {item.tag}
                    </span>
                  </div>

                  <h3 className="mt-2 text-lg font-bold text-[#0B0F19] group-hover:text-[#2563EB] transition-colors">
                    {item.name}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-500">
                    {item.minW}–{item.maxW}mm
                  </span>
                  <button
                    onClick={() => {
                      handleDivisionChange(idx);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B0F19] group-hover:text-[#2563EB]"
                  >
                    Configure Specs
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
