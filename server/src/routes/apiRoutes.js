import express from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { calculateProductPrice } from '../services/pricingEngine.js';
import { generateProductionPackage } from '../services/printEngine.js';

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'Digital Heroes Web-to-Print Engine', timestamp: new Date().toISOString() });
});

router.get('/products', async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('products')
    .select('*')
    .eq('active', true)
    .order('created_at', { ascending: true });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.get('/gallery', async (req, res) => {
  const { division } = req.query;
  let query = supabaseAdmin.from('gallery_items').select('*').order('created_at', { ascending: false });
  if (division && division !== 'all') query = query.eq('division', division);
  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.post('/pricing/calculate', async (req, res) => {
  try {
    const { productId, config } = req.body;
    const { data: product, error } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('id', productId)
      .single();
    if (error || !product) return res.status(404).json({ error: 'Product not found' });

    const quote = calculateProductPrice(product, config);
    res.json(quote);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json(req.profile);
});

router.post('/designs', requireAuth, async (req, res) => {
  try {
    const { productId, title, configJson, canvasJson, previewUrl, uploadedFileUrl, uploadedFileName } = req.body;
    const { data, error } = await supabaseAdmin
      .from('saved_designs')
      .insert({
        user_id: req.user.id,
        product_id: productId,
        title: title || 'Custom Print Design',
        config_json: configJson,
        canvas_json: canvasJson || null,
        preview_url: previewUrl || null,
        uploaded_file_url: uploadedFileUrl || null,
        uploaded_file_name: uploadedFileName || null
      })
      .select('*, products(name, division, division_label)')
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/designs', requireAuth, async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('saved_designs')
    .select('*, products(*)')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.post('/orders', requireAuth, async (req, res) => {
  try {
    const {
      productId,
      savedDesignId,
      config,
      canvasJson,
      previewUrl,
      csvText,
      isQuoteOnly = false,
      notes = ''
    } = req.body;

    const { data: product, error: prodErr } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('id', productId)
      .single();
    if (prodErr || !product) return res.status(404).json({ error: 'Product not found' });

    const pricing = calculateProductPrice(product, config);
    const orderNumber = `DH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const xeroPayload = {
      Type: 'ACCREC',
      Contact: { Name: req.profile.company_name || req.profile.full_name, EmailAddress: req.profile.email },
      InvoiceNumber: orderNumber,
      Date: new Date().toISOString().slice(0, 10),
      LineItems: [
        {
          Description: `${product.name} (${pricing.widthMm}x${pricing.heightMm}mm,${pricing.materialName})`,
          Quantity: pricing.quantity,
          UnitAmount: pricing.unitPrice,
          AccountCode: '200',
          TaxType: 'OUTPUT2',
          TaxAmount: pricing.vatAmount,
          LineAmount: pricing.subtotal
        }
      ],
      TotalTax: pricing.vatAmount,
      Total: pricing.totalAmount,
      Status: isQuoteOnly ? 'DRAFT' : 'AUTHORISED'
    };

    const { data: order, error: orderErr } = await supabaseAdmin
      .from('orders')
      .insert({
        order_number: orderNumber,
        user_id: req.user.id,
        product_id: product.id,
        saved_design_id: savedDesignId || null,
        status: isQuoteOnly ? 'QUOTE' : 'PROOF',
        config_json: { ...pricing, csvText: csvText || null },
        canvas_json: canvasJson || null,
        quantity: pricing.quantity,
        unit_price: pricing.unitPrice,
        subtotal: pricing.subtotal,
        discount_amount: pricing.discountAmount,
        vat_amount: pricing.vatAmount,
        total_amount: pricing.totalAmount,
        payment_status: isQuoteOnly ? 'unpaid' : 'paid',
        payment_method: isQuoteOnly ? 'quote' : 'stripe_test',
        xero_payload: xeroPayload,
        notes
      })
      .select('*, products(*)')
      .single();

    if (orderErr) return res.status(400).json({ error: orderErr.message });

    const { data: proof } = await supabaseAdmin
      .from('proof_versions')
      .insert({
        order_id: order.id,
        version_number: 1,
        proof_image_url: previewUrl || null,
        status: 'pending',
        staff_note: 'Auto-generated from customer configuration & artwork.'
      })
      .select()
      .single();

    res.status(201).json({ order, proof, emailNotification: `Proof v1 notification queued for ${req.profile.email}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/orders', requireAuth, async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('*, products(name, division, division_label, bleed_mm), proof_versions(*)')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.post('/proofs/:proofId/respond', requireAuth, async (req, res) => {
  try {
    const { proofId } = req.params;
    const { action, comment = '', updatedCanvasJson = null, updatedPreviewUrl = null } = req.body;

    const { data: proof, error: proofErr } = await supabaseAdmin
      .from('proof_versions')
      .select('*, orders(*, products(*))')
      .eq('id', proofId)
      .single();

    if (proofErr || !proof) return res.status(404).json({ error: 'Proof not found' });
    if (proof.orders.user_id !== req.user.id && req.profile.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (action === 'approve') {
      const { data: updatedProof, error: upErr } = await supabaseAdmin
        .from('proof_versions')
        .update({
          status: 'approved',
          customer_comment: comment,
          approved_by: req.user.id,
          approved_at: new Date().toISOString()
        })
        .eq('id', proofId)
        .select()
        .single();

      if (upErr) return res.status(400).json({ error: upErr.message });

      const pkg = await generateProductionPackage(
        proof.orders,
        proof.orders.products,
        proof.orders.config_json?.csvText || null
      );

      await supabaseAdmin
        .from('orders')
        .update({
          status: 'PRODUCTION',
          production_zip_url: pkg.zipUrl,
          production_folder_name: pkg.folderName,
          csv_row_count: pkg.csvRowCount,
          updated_at: new Date().toISOString()
        })
        .eq('id', proof.order_id);

      return res.json({
        proof: updatedProof,
        productionUnlocked: true,
        productionFolder: pkg.folderName
      });
    }

    if (action === 'request_changes') {
      await supabaseAdmin
        .from('proof_versions')
        .update({
          status: 'changes_requested',
          customer_comment: comment
        })
        .eq('id', proofId);

      if (updatedCanvasJson) {
        await supabaseAdmin
          .from('orders')
          .update({ canvas_json: updatedCanvasJson, updated_at: new Date().toISOString() })
          .eq('id', proof.order_id);
      }

      const nextVersion = Number(proof.version_number) + 1;
      const { data: newProof, error: newErr } = await supabaseAdmin
        .from('proof_versions')
        .insert({
          order_id: proof.order_id,
          version_number: nextVersion,
          proof_image_url: updatedPreviewUrl || proof.proof_image_url,
          status: 'pending',
          staff_note: `Revision v${nextVersion} generated after change request: "${comment}"`
        })
        .select()
        .single();

      if (newErr) return res.status(400).json({ error: newErr.message });
      return res.json({ proof: newProof, productionUnlocked: false });
    }

    res.status(400).json({ error: 'Invalid proof action' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/admin/orders', requireAuth, requireAdmin, async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('*, profiles(full_name, email, company_name), products(name, division, division_label), proof_versions(*)')
    .order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.patch('/admin/orders/:orderId/status', requireAuth, requireAdmin, async (req, res) => {
  const { orderId } = req.params;
  const { status } = req.body;
  const validStages = ['QUOTE', 'ORDER', 'ARTWORK', 'PROOF', 'PRODUCTION', 'COMPLETED'];
  if (!validStages.includes(status)) return res.status(400).json({ error: 'Invalid pipeline stage' });

  const { data, error } = await supabaseAdmin
    .from('orders')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', orderId)
    .select()
    .single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

router.post('/admin/orders/:orderId/generate-print', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { orderId } = req.params;
    const { data: order, error } = await supabaseAdmin
      .from('orders')
      .select('*, products(*), proof_versions(*)')
      .eq('id', orderId)
      .single();
    if (error || !order) return res.status(404).json({ error: 'Order not found' });

    const hasApprovedProof = (order.proof_versions || []).some((p) => p.status === 'approved');
    if (!hasApprovedProof) {
      return res.status(403).json({ error: 'Approval Gate Locked: Customer must approve a proof version first.' });
    }

    const pkg = await generateProductionPackage(order, order.products, order.config_json?.csvText || null);
    await supabaseAdmin
      .from('orders')
      .update({
        production_zip_url: pkg.zipUrl,
        production_folder_name: pkg.folderName,
        csv_row_count: pkg.csvRowCount
      })
      .eq('id', orderId);

    res.json(pkg);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/admin/users', requireAuth, requireAdmin, async (req, res) => {
  const { data, error } = await supabaseAdmin.from('profiles').select('*').order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.patch('/admin/users/:userId/role', requireAuth, requireAdmin, async (req, res) => {
  const { userId } = req.params;
  const { role } = req.body;
  if (!['customer', 'admin'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
  const { data, error } = await supabaseAdmin.from('profiles').update({ role }).eq('id', userId).select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

router.patch('/admin/products/:productId', requireAuth, requireAdmin, async (req, res) => {
  const { productId } = req.params;
  const { base_setup_fee, rate_per_sq_cm, bleed_mm, active } = req.body;
  const { data, error } = await supabaseAdmin
    .from('products')
    .update({ base_setup_fee, rate_per_sq_cm, bleed_mm, active })
    .eq('id', productId)
    .select()
    .single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

export default router;
