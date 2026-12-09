import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Stage, Layer, Rect, Text, Image as KonvaImage, Transformer } from 'react-konva';
import {
  Type, Upload, FileSpreadsheet, Save, CreditCard, FileText,
  Trash2, RotateCw, Lock, CheckCircle, AlertCircle, Sparkles
} from 'lucide-react';
import { apiRequest, calculateClientQuote } from '../lib/api';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

const SAMPLE_CSV = `bib_number,participant_name,category
101,Elena Rostova,Elite Women
102,Marcus Vance,Enduro Pro
103,Liam O'Connor,Masters 40+
104,Sora Takahashi,Junior U21`;

function CanvasLogoNode({ shapeProps, isSelected, onSelect, onChange, bounds }) {
  const shapeRef = useRef();
  const trRef = useRef();
  const [img, setImg] = useState(null);

  useEffect(() => {
    const image = new window.Image();
    image.crossOrigin = 'anonymous';
    image.src = shapeProps.src;
    image.onload = () => setImg(image);
  }, [shapeProps.src]);

  useEffect(() => {
    if (isSelected && trRef.current && shapeRef.current) {
      trRef.current.nodes([shapeRef.current]);
      trRef.current.getLayer().batchDraw();
    }
  }, [isSelected]);

  if (!img) return null;

  return (
    <>
      <KonvaImage
        ref={shapeRef}
        image={img}
        x={shapeProps.x}
        y={shapeProps.y}
        width={shapeProps.width}
        height={shapeProps.height}
        rotation={shapeProps.rotation || 0}
        draggable
        dragBoundFunc={(pos) => ({
          x: Math.max(bounds.x, Math.min(pos.x, bounds.x + bounds.width - shapeProps.width)),
          y: Math.max(bounds.y, Math.min(pos.y, bounds.y + bounds.height - shapeProps.height))
        })}
        onClick={onSelect}
        onTap={onSelect}
        onDragEnd={(e) => onChange({ ...shapeProps, x: e.target.x(), y: e.target.y() })}
        onTransformEnd={() => {
          const node = shapeRef.current;
          const scaleX = node.scaleX();
          const scaleY = node.scaleY();
          node.scaleX(1);
          node.scaleY(1);
          const nextW = Math.min(bounds.width, Math.max(24, node.width() * scaleX));
          const nextH = Math.min(bounds.height, Math.max(24, node.height() * scaleY));
          onChange({
            ...shapeProps,
            x: Math.max(bounds.x, Math.min(node.x(), bounds.x + bounds.width - nextW)),
            y: Math.max(bounds.y, Math.min(node.y(), bounds.y + bounds.height - nextH)),
            width: nextW,
            height: nextH,
            rotation: node.rotation()
          });
        }}
      />
      {isSelected && <Transformer ref={trRef} rotateEnabled enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']} />}
    </>
  );
}

function CanvasTextNode({ shapeProps, isSelected, onSelect, onChange, bounds }) {
  const shapeRef = useRef();
  const trRef = useRef();

  useEffect(() => {
    if (isSelected && trRef.current && shapeRef.current) {
      trRef.current.nodes([shapeRef.current]);
      trRef.current.getLayer().batchDraw();
    }
  }, [isSelected]);

  const maxAllowedWidth = bounds.width - 16;
  const approxCharWidth = shapeProps.fontSize * 0.56;
  const rawWidth = Math.max(40, (shapeProps.text?.length || 1) * approxCharWidth);
  const effectiveFontSize =
    rawWidth > maxAllowedWidth
      ? Math.max(8, Math.floor(maxAllowedWidth / Math.max(1, (shapeProps.text?.length || 1) * 0.56)))
      : shapeProps.fontSize;

  return (
    <>
      <Text
        ref={shapeRef}
        text={shapeProps.text}
        x={shapeProps.x}
        y={shapeProps.y}
        fontSize={effectiveFontSize}
        fontFamily={shapeProps.fontFamily || 'Space Grotesk'}
        fontStyle="bold"
        fill={shapeProps.fill || '#0B0F19'}
        rotation={shapeProps.rotation || 0}
        width={Math.min(maxAllowedWidth, rawWidth + 20)}
        draggable
        dragBoundFunc={(pos) => {
          const w = shapeRef.current ? shapeRef.current.width() : 80;
          const h = shapeRef.current ? shapeRef.current.height() : 30;
          return {
            x: Math.max(bounds.x, Math.min(pos.x, bounds.x + bounds.width - w)),
            y: Math.max(bounds.y, Math.min(pos.y, bounds.y + bounds.height - h))
          };
        }}
        onClick={onSelect}
        onTap={onSelect}
        onDragEnd={(e) => onChange({ ...shapeProps, x: e.target.x(), y: e.target.y() })}
        onTransformEnd={() => {
          const node = shapeRef.current;
          const scale = node.scaleX();
          node.scaleX(1);
          node.scaleY(1);
          onChange({
            ...shapeProps,
            x: Math.max(bounds.x, Math.min(node.x(), bounds.x + bounds.width - 40)),
            y: Math.max(bounds.y, Math.min(node.y(), bounds.y + bounds.height - 20)),
            fontSize: Math.min(96, Math.max(8, Math.round(shapeProps.fontSize * scale))),
            rotation: node.rotation()
          });
        }}
      />
      {isSelected && <Transformer ref={trRef} enabledAnchors={['middle-left', 'middle-right']} />}
    </>
  );
}

export default function ProductStudioPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const stageRef = useRef();

  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState(searchParams.get('productId') || '');
  const [widthMm, setWidthMm] = useState(Number(searchParams.get('w')) || 200);
  const [heightMm, setHeightMm] = useState(Number(searchParams.get('h')) || 150);
  const [materialId, setMaterialId] = useState(searchParams.get('mat') || '');
  const [orientation, setOrientation] = useState('landscape');
  const [quantity, setQuantity] = useState(Number(searchParams.get('qty')) || 100);

  const [activeTab, setActiveTab] = useState('designer');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [elements, setElements] = useState([
    { id: 'txt-1', type: 'text', text: 'APEX ENDURO SERIES', x: 55, y: 55, fontSize: 26, fontFamily: 'Space Grotesk', fill: '#0B0F19', rotation: 0 },
    { id: 'txt-2', type: 'text', text: '#408 // PRO CLASS', x: 55, y: 105, fontSize: 38, fontFamily: 'Space Grotesk', fill: '#2563EB', rotation: 0 }
  ]);
  const [selectedId, setSelectedId] = useState('txt-1');

  const [uploadedArtwork, setUploadedArtwork] = useState(null);
  const [csvText, setCsvText] = useState('');
  const [designTitle, setDesignTitle] = useState('Custom Production Job');
  const [notes, setNotes] = useState('');
  const [statusMsg, setStatusMsg] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadProducts() {
      let prods = [];
      try {
        prods = await apiRequest('/products');
      } catch (err) {
        const { data } = await supabase.from('products').select('*').eq('active', true).order('created_at', { ascending: true });
        prods = data || [];
      }
      setProducts(prods);
      const initial = prods.find((p) => p.id === searchParams.get('productId')) || prods[0];
      if (initial) {
        setProductId(initial.id);
        if (!searchParams.get('w')) setWidthMm(initial.default_width_mm);
        if (!searchParams.get('h')) setHeightMm(initial.default_height_mm);
        if (!searchParams.get('mat')) setMaterialId(initial.materials?.[0]?.id || '');
      }
    }
    loadProducts();
  }, []);

  const product = products.find((p) => p.id === productId) || products[0];
  const quote = calculateClientQuote(product, { widthMm, heightMm, materialId, orientation, quantity });

  function handleProductChange(nextId) {
    setProductId(nextId);
    const p = products.find((item) => item.id === nextId);
    if (p) {
      setWidthMm(p.default_width_mm);
      setHeightMm(p.default_height_mm);
      setMaterialId(p.materials?.[0]?.id || '');
      if (!p.supports_csv && activeTab === 'csv') setActiveTab('designer');
    }
  }

  const stageW = 540;
  const stageH = 360;
  const bleedPad = 24;
  const safePad = 42;
  const safeBounds = {
    x: safePad,
    y: safePad,
    width: stageW - safePad * 2,
    height: stageH - safePad * 2
  };

  const selectedEl = elements.find((el) => el.id === selectedId);

  function addTextLayer() {
    const id = `txt-${Date.now()}`;
    setElements([
      ...elements,
      { id, type: 'text', text: 'NEW PRINT LAYER', x: safeBounds.x + 12, y: safeBounds.y + 80, fontSize: 22, fontFamily: 'Space Grotesk', fill: '#0B0F19', rotation: 0 }
    ]);
    setSelectedId(id);
  }

  function updateElement(updated) {
    setElements(elements.map((el) => (el.id === updated.id ? updated : el)));
  }

  function deleteSelected() {
    if (!selectedId) return;
    setElements(elements.filter((el) => el.id !== selectedId));
    setSelectedId(null);
  }

  async function handleLogoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const id = `img-${Date.now()}`;
      setElements([
        ...elements,
        { id, type: 'image', src: reader.result, x: safeBounds.x + 20, y: safeBounds.y + 20, width: 90, height: 90, rotation: 0 }
      ]);
      setSelectedId(id);
    };
    reader.readAsDataURL(file);
  }

  async function handleFinishedFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const path = `uploads/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const { error } = await supabase.storage.from('artworks').upload(path, file, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from('artworks').getPublicUrl(path);
      setUploadedArtwork({ name: file.name, url: data.publicUrl, sizeKb: Math.round(file.size / 1024) });
      setStatusMsg({ type: 'success', text: `Uploaded print-ready file: ${file.name}` });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  }

  function handleCsvFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      setCsvText(text);
      const rows = text.trim().split('\n').length - 1;
      if (rows > 0) setQuantity(rows);
    };
    reader.readAsText(file);
  }

  function captureProofSnapshot() {
    if (!stageRef.current) return null;
    setSelectedId(null);
    try {
      return stageRef.current.toDataURL({ pixelRatio: 1.5 });
    } catch {
      return null;
    }
  }

  async function handleSaveDesign() {
    if (!user) return navigate('/auth');
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const previewUrl = captureProofSnapshot();
      await apiRequest('/designs', {
        method: 'POST',
        body: JSON.stringify({
          productId: product.id,
          title: designTitle,
          configJson: quote,
          canvasJson: { bgColor, elements },
          previewUrl,
          uploadedFileUrl: uploadedArtwork?.url || null,
          uploadedFileName: uploadedArtwork?.name || null
        })
      });
      setStatusMsg({ type: 'success', text: 'Design & configuration saved to your Customer Portal for one-click reorder!' });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePlaceOrder(isQuoteOnly = false) {
    if (!user) return navigate('/auth');
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const previewUrl = captureProofSnapshot();
      const saved = await apiRequest('/designs', {
        method: 'POST',
        body: JSON.stringify({
          productId: product.id,
          title: designTitle,
          configJson: quote,
          canvasJson: { bgColor, elements },
          previewUrl,
          uploadedFileUrl: uploadedArtwork?.url || null,
          uploadedFileName: uploadedArtwork?.name || null
        })
      });

      const res = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({
          productId: product.id,
          savedDesignId: saved.id,
          config: { widthMm, heightMm, materialId, orientation, quantity },
          canvasJson: { bgColor, elements },
          previewUrl,
          csvText: product.supports_csv ? csvText : null,
          isQuoteOnly,
          notes
        })
      });

      navigate(`/dashboard?newOrder=${res.order.order_number}`);
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  if (!product) {
    return <div className="p-12 text-center text-sm text-[#64748B]">Loading Web-to-Print Studio...</div>;
  }

  const parsedCsvLines = csvText.trim() ? csvText.trim().split('\n') : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#0B0F19]">
        <div>
          <div className="text-xs font-mono uppercase text-[#2563EB] font-semibold">
            {product.division_label} // Constrained Web-to-Print Studio
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold mt-0.5">{product.name}</h1>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono bg-white px-3 py-2 rounded-md border border-[#0B0F19]">
          <Lock className="w-3.5 h-3.5 text-[#2563EB]" />
          Bleed: +{product.bleed_mm}mm | Safe Margin: {product.safe_margin_mm}mm | Auto Shrink-to-Fit Active
        </div>
      </div>

      {statusMsg && (
        <div className={`mt-4 p-3.5 rounded-md border text-xs font-medium flex items-center gap-2 ${
          statusMsg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {statusMsg.text}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-8 mt-6">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-md border border-[#0B0F19]">
            <button
              onClick={() => setActiveTab('designer')}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                activeTab === 'designer' ? 'bg-[#0B0F19] text-white' : 'text-[#64748B]'
              }`}
            >
              <Type className="w-3.5 h-3.5" /> In-Browser Designer
            </button>
            <button
              onClick={() => setActiveTab('upload')}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                activeTab === 'upload' ? 'bg-[#0B0F19] text-white' : 'text-[#64748B]'
              }`}
            >
              <Upload className="w-3.5 h-3.5" /> Upload Artwork (PDF/SVG/AI/PNG)
            </button>
            {product.supports_csv && (
              <button
                onClick={() => setActiveTab('csv')}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 ${
                  activeTab === 'csv' ? 'bg-[#2563EB] text-white' : 'text-[#2563EB] bg-[#2563EB]/10'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> CSV Variable Data
              </button>
            )}
          </div>

          {activeTab === 'designer' && (
            <div className="bg-white border border-[#0B0F19] rounded-lg p-4 space-y-4">
              <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-[#0B0F19]">
                <button
                  type="button"
                  onClick={addTextLayer}
                  className="px-3 py-1.5 rounded-lg bg-[#0B0F19] text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Type className="w-3.5 h-3.5" /> Add Text
                </button>
                <label className="px-3 py-1.5 rounded-lg bg-[#F8F9FB] border border-[#0B0F19] text-xs font-semibold cursor-pointer flex items-center gap-1.5 hover:bg-black/5">
                  <Upload className="w-3.5 h-3.5" /> Add Logo
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
                <div className="flex items-center gap-1.5 ml-auto">
                  <span className="text-[11px] font-mono text-[#64748B]">Stock Base:</span>
                  {['#FFFFFF', '#0B0F19', '#FACC15', '#2563EB', '#E5E7EB'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setBgColor(c)}
                      className={`w-6 h-6 rounded-md border ${bgColor === c ? 'ring-2 ring-[#2563EB]' : 'border-gray-300'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              {selectedEl && selectedEl.type === 'text' && (
                <div className="grid sm:grid-cols-12 gap-2 bg-[#F8F9FB] p-3 rounded-md border border-[#0B0F19] items-center">
                  <input
                    type="text"
                    value={selectedEl.text}
                    onChange={(e) => updateElement({ ...selectedEl, text: e.target.value })}
                    className="sm:col-span-5 px-2.5 py-1.5 rounded-lg bg-white border border-[#0B0F19] text-xs font-semibold"
                  />
                  <select
                    value={selectedEl.fontFamily}
                    onChange={(e) => updateElement({ ...selectedEl, fontFamily: e.target.value })}
                    className="sm:col-span-3 px-2 py-1.5 rounded-lg bg-white border border-[#0B0F19] text-xs"
                  >
                    <option value="Space Grotesk">Space Grotesk</option>
                    <option value="Inter">Inter Sans</option>
                    <option value="JetBrains Mono">JetBrains Mono</option>
                  </select>
                  <input
                    type="number"
                    min={8}
                    max={96}
                    value={selectedEl.fontSize}
                    onChange={(e) => updateElement({ ...selectedEl, fontSize: Number(e.target.value) })}
                    className="sm:col-span-2 px-2 py-1.5 rounded-lg bg-white border border-[#0B0F19] text-xs font-mono"
                  />
                  <div className="sm:col-span-2 flex items-center justify-end gap-1">
                    <input
                      type="color"
                      value={selectedEl.fill}
                      onChange={(e) => updateElement({ ...selectedEl, fill: e.target.value })}
                      className="w-7 h-7 rounded cursor-pointer"
                    />
                    <button onClick={deleteSelected} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg" title="Delete layer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {selectedEl && selectedEl.type === 'image' && (
                <div className="flex items-center justify-between bg-[#F8F9FB] p-2.5 rounded-md border border-[#0B0F19]">
                  <span className="text-xs font-medium">Logo Layer Selected (drag corners to resize within safe zone)</span>
                  <button onClick={deleteSelected} className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-xs font-semibold flex items-center gap-1">
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              )}

              <div className="overflow-x-auto flex justify-center bg-[#262B31] rounded-md p-4">
                <Stage
                  ref={stageRef}
                  width={stageW}
                  height={stageH}
                  onMouseDown={(e) => {
                    if (e.target === e.target.getStage()) setSelectedId(null);
                  }}
                >
                  <Layer>
                    <Rect x={0} y={0} width={stageW} height={stageH} fill={bgColor} />
                    <Rect
                      x={bleedPad}
                      y={bleedPad}
                      width={stageW - bleedPad * 2}
                      height={stageH - bleedPad * 2}
                      stroke="#EF4444"
                      strokeWidth={1.5}
                      dash={[6, 4]}
                      listening={false}
                    />
                    <Rect
                      x={safeBounds.x}
                      y={safeBounds.y}
                      width={safeBounds.width}
                      height={safeBounds.height}
                      stroke="#D97706"
                      strokeWidth={1.5}
                      dash={[4, 4]}
                      listening={false}
                    />
                    <Text
                      x={safeBounds.x + 6}
                      y={safeBounds.y + 6}
                      text={`SAFE PRINT ZONE (${widthMm} × ${heightMm} mm)`}
                      fontSize={10}
                      fontFamily="JetBrains Mono"
                      fill="#9CA3AF"
                      listening={false}
                    />

                    {elements.map((el) =>
                      el.type === 'text' ? (
                        <CanvasTextNode
                          key={el.id}
                          shapeProps={el}
                          isSelected={el.id === selectedId}
                          onSelect={() => setSelectedId(el.id)}
                          onChange={updateElement}
                          bounds={safeBounds}
                        />
                      ) : (
                        <CanvasLogoNode
                          key={el.id}
                          shapeProps={el}
                          isSelected={el.id === selectedId}
                          onSelect={() => setSelectedId(el.id)}
                          onChange={updateElement}
                          bounds={safeBounds}
                        />
                      )
                    )}
                  </Layer>
                </Stage>
              </div>

              <div className="flex flex-wrap justify-between gap-2 text-[11px] font-mono text-[#64748B]">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-0.5 bg-red-500 inline-block" /> Red Dashed: Trim Edge (+{product.bleed_mm}mm Bleed)</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-0.5 bg-amber-600 inline-block" /> Amber Dashed: Hard Safe-Area Lock</span>
              </div>
            </div>
          )}

          {activeTab === 'upload' && (
            <div className="bg-white border border-[#0B0F19] rounded-lg p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-lg bg-[#F8F9FB] mx-auto flex items-center justify-center text-[#2563EB]">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Upload Print-Ready Artwork</h3>
                <p className="text-sm text-[#64748B] mt-1">Accepted production formats: PDF, SVG, AI, or 300-DPI PNG.</p>
              </div>
              <label className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-[#0B0F19] text-white text-xs font-semibold cursor-pointer hover:bg-[#2563EB] transition-colors">
                Select Artwork File
                <input type="file" accept=".pdf,.svg,.ai,.png,.jpg,.jpeg" onChange={handleFinishedFileUpload} className="hidden" />
              </label>
              {uploadedArtwork && (
                <div className="max-w-md mx-auto p-3.5 rounded-md bg-emerald-50 border border-emerald-200 text-left flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-emerald-900">{uploadedArtwork.name}</div>
                    <div className="text-[11px] font-mono text-emerald-700">{uploadedArtwork.sizeKb} KB • Verified in Cloud Storage</div>
                  </div>
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                </div>
              )}
            </div>
          )}

          {activeTab === 'csv' && product.supports_csv && (
            <div className="bg-white border border-[#0B0F19] rounded-lg p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-base">Server-Side CSV Variable-Data Merge</h3>
                  <p className="text-xs text-[#64748B]">Generates one individual print-ready PDF per CSV row with shrink-to-fit rules.</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCsvText(SAMPLE_CSV);
                      setQuantity(4);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#F8F9FB] border border-[#0B0F19] text-xs font-semibold flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" /> Load Sample Roster
                  </button>
                  <label className="px-3 py-1.5 rounded-lg bg-[#0B0F19] text-white text-xs font-semibold cursor-pointer">
                    Upload .CSV
                    <input type="file" accept=".csv" onChange={handleCsvFileUpload} className="hidden" />
                  </label>
                </div>
              </div>

              <textarea
                rows={5}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="bib_number,participant_name,category&#10;101,Alex Mercer,Elite Men"
                className="w-full p-3 rounded-md border border-[#0B0F19] font-mono text-xs bg-[#F8F9FB]"
              />

              {parsedCsvLines.length > 1 && (
                <div className="p-3 rounded-md bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center justify-between">
                  <span>
                    <strong>{parsedCsvLines.length - 1} variable records</strong> detected. Server will output {parsedCsvLines.length - 1} individual print PDFs inside <code className="font-mono">OrderID_{product.division}_Date_Output.zip</code>.
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(parsedCsvLines.length - 1)}
                    className="px-2.5 py-1 rounded bg-amber-900 text-white text-[11px] font-semibold"
                  >
                    Sync Qty ({parsedCsvLines.length - 1})
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#0B0F19] rounded-lg p-6 space-y-4">
            <h2 className="font-bold text-lg border-b border-[#0B0F19] pb-3">1. Product Parameters</h2>

            <div>
              <label className="block text-xs font-semibold uppercase text-[#64748B] mb-1">Switch Print Division</label>
              <select
                value={productId}
                onChange={(e) => handleProductChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-md border border-[#0B0F19] text-sm font-medium bg-[#F8F9FB]"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.division_label} — {p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-[#64748B] mb-1">Job / Design Reference Title</label>
              <input
                type="text"
                value={designTitle}
                onChange={(e) => setDesignTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-md border border-[#0B0F19] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-[#64748B] mb-1">
                  Width ({product.min_width_mm}–{product.max_width_mm}mm)
                </label>
                <input
                  type="number"
                  min={product.min_width_mm}
                  max={product.max_width_mm}
                  value={widthMm}
                  onChange={(e) => setWidthMm(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-md border border-[#0B0F19] text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[#64748B] mb-1">
                  Height ({product.min_height_mm}–{product.max_height_mm}mm)
                </label>
                <input
                  type="number"
                  min={product.min_height_mm}
                  max={product.max_height_mm}
                  value={heightMm}
                  onChange={(e) => setHeightMm(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-md border border-[#0B0F19] text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-[#64748B] mb-1">Substrate / Material</label>
                <select
                  value={materialId}
                  onChange={(e) => setMaterialId(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[#0B0F19] text-sm"
                >
                  {(product.materials || []).map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[#64748B] mb-1">Orientation</label>
                <button
                  type="button"
                  onClick={() => {
                    setOrientation(orientation === 'landscape' ? 'portrait' : 'landscape');
                    const tmp = widthMm;
                    setWidthMm(heightMm);
                    setHeightMm(tmp);
                  }}
                  className="w-full px-3 py-2 rounded-md border border-[#0B0F19] text-sm font-medium flex items-center justify-center gap-1.5 hover:bg-[#F8F9FB]"
                >
                  <RotateCw className="w-3.5 h-3.5" /> {orientation === 'landscape' ? 'Landscape' : 'Portrait'}
                </button>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-semibold uppercase text-[#64748B]">Run Quantity</label>
                <span className="text-[11px] font-mono text-[#2563EB]">
                  Tiers: {(product.discount_tiers || []).filter((t) => t.discount > 0).map((t) => `${t.minQty}+ (-${Math.round(t.discount * 100)}%)`).join(' | ')}
                </span>
              </div>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2.5 rounded-md border border-[#0B0F19] text-base font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-[#64748B] mb-1">Production Notes (Optional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Drill 4mm corner holes for zip ties"
                className="w-full px-3 py-2 rounded-md border border-[#0B0F19] text-xs"
              />
            </div>

            {quote && (
              <div className="bg-[#0B0F19] text-white rounded-md p-4 space-y-2">
                <div className="flex justify-between text-xs text-gray-300">
                  <span>Per-Unit Rate</span>
                  <span className="font-mono text-white">£{quote.unitPrice.toFixed(2)}</span>
                </div>
                {quote.discountPercent > 0 && (
                  <div className="flex justify-between text-xs text-emerald-400">
                    <span>Volume Tier Savings ({quote.discountPercent}%)</span>
                    <span className="font-mono">-£{quote.discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs text-gray-300">
                  <span>Subtotal Ex. VAT</span>
                  <span className="font-mono">£{quote.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs text-gray-300">
                  <span>UK VAT (20%)</span>
                  <span className="font-mono">£{quote.vatAmount.toFixed(2)}</span>
                </div>
                <div className="pt-2 border-t border-white/15 flex items-baseline justify-between">
                  <span className="text-xs font-semibold uppercase">Checkout Total</span>
                  <span className="text-2xl font-bold font-display text-[#2563EB]">£{quote.totalAmount.toFixed(2)}</span>
                </div>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handlePlaceOrder(false)}
                className="w-full py-3.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <CreditCard className="w-4 h-4" />
                {submitting ? 'Generating Proof v1 & Capturing Order...' : 'Pay & Generate Proof v1'}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSaveDesign}
                  className="py-2.5 rounded-md bg-[#F8F9FB] hover:bg-[#0B0F19]/70 border border-[#0B0F19] text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" /> Save Design
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handlePlaceOrder(true)}
                  className="py-2.5 rounded-md bg-[#F8F9FB] hover:bg-[#0B0F19]/70 border border-[#0B0F19] text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" /> Save as Quote
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
