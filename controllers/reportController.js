const Complaint = require('../models/Complaint');
const User = require('../models/User');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');

// @desc    Export complaints report as PDF
// @route   GET /api/admin/reports/pdf
// @access  Private (Admin)
const exportPDF = async (req, res) => {
  try {
    const { status, startDate, endDate } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) { const end = new Date(endDate); end.setHours(23,59,59,999); query.createdAt.$lte = end; }
    }

    const complaints = await Complaint.find(query).sort({ createdAt: -1 }).populate('user', 'name email phone ward area');

    // Stats
    const total = complaints.length;
    const pending = complaints.filter(c => c.status === 'Pending').length;
    const inProgress = complaints.filter(c => c.status === 'In Progress').length;
    const resolved = complaints.filter(c => c.status === 'Resolved').length;
    const rejected = complaints.filter(c => c.status === 'Rejected').length;
    const totalUsers = await User.countDocuments({ role: 'user' });

    // Category breakdown
    const categoryMap = {};
    complaints.forEach(c => { categoryMap[c.category] = (categoryMap[c.category] || 0) + 1; });

    // Create PDF
    const doc = new PDFDocument({ margin: 40, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=SwachhSeva_Report_${new Date().toISOString().slice(0,10)}.pdf`);
    doc.pipe(res);

    // ── Header ──
    doc.rect(0, 0, doc.page.width, 100).fill('#064e3b');
    doc.fontSize(26).font('Helvetica-Bold').fillColor('#ffffff').text('SwachhSeva', 40, 25);
    doc.fontSize(10).font('Helvetica').fillColor('rgba(255,255,255,0.8)').text('Municipal Garbage Complaint Management System', 40, 55);
    doc.fontSize(9).fillColor('rgba(255,255,255,0.6)').text(`Report Generated: ${new Date().toLocaleString('en-IN')}`, 40, 72);

    doc.moveDown(3);
    doc.fillColor('#1f2937');

    // ── Summary Stats ──
    doc.fontSize(16).font('Helvetica-Bold').fillColor('#064e3b').text('📊 Summary Statistics', 40);
    doc.moveDown(0.5);

    const statsY = doc.y;
    const colW = 85;
    const statsData = [
      { label: 'Total', value: total, color: '#16a34a' },
      { label: 'Pending', value: pending, color: '#f59e0b' },
      { label: 'In Progress', value: inProgress, color: '#3b82f6' },
      { label: 'Resolved', value: resolved, color: '#22c55e' },
      { label: 'Rejected', value: rejected, color: '#ef4444' },
      { label: 'Citizens', value: totalUsers, color: '#6366f1' }
    ];

    statsData.forEach((s, i) => {
      const x = 40 + (i * colW);
      doc.roundedRect(x, statsY, colW - 8, 50, 6).fillAndStroke('#f9fafb', '#e5e7eb');
      doc.fontSize(18).font('Helvetica-Bold').fillColor(s.color).text(String(s.value), x + 4, statsY + 8, { width: colW - 16, align: 'center' });
      doc.fontSize(7).font('Helvetica').fillColor('#6b7280').text(s.label, x + 4, statsY + 32, { width: colW - 16, align: 'center' });
    });

    doc.y = statsY + 65;

    // ── Category Breakdown ──
    if (Object.keys(categoryMap).length > 0) {
      doc.fontSize(14).font('Helvetica-Bold').fillColor('#064e3b').text('🗂️ Complaints by Category', 40);
      doc.moveDown(0.3);
      Object.entries(categoryMap).forEach(([cat, count]) => {
        const pct = total ? Math.round((count / total) * 100) : 0;
        doc.fontSize(9).font('Helvetica').fillColor('#374151').text(`${cat}: ${count} (${pct}%)`, 50);
      });
      doc.moveDown(1);
    }

    // ── Complaints Table ──
    doc.fontSize(14).font('Helvetica-Bold').fillColor('#064e3b').text('📋 Complaint Details', 40);
    doc.moveDown(0.5);

    // Table header
    const tableTop = doc.y;
    const headers = ['ID', 'Citizen', 'Category', 'Location', 'Status', 'Priority', 'Date'];
    const colWidths = [75, 80, 80, 100, 60, 50, 70];
    let xPos = 40;

    doc.rect(40, tableTop, 515, 18).fill('#064e3b');
    headers.forEach((h, i) => {
      doc.fontSize(7).font('Helvetica-Bold').fillColor('#ffffff').text(h, xPos + 3, tableTop + 5, { width: colWidths[i] - 6 });
      xPos += colWidths[i];
    });

    let rowY = tableTop + 20;
    const statusColors = { 'Pending': '#f59e0b', 'In Progress': '#3b82f6', 'Resolved': '#22c55e', 'Rejected': '#ef4444' };

    complaints.forEach((c, idx) => {
      // Check page overflow
      if (rowY > doc.page.height - 60) {
        doc.addPage();
        rowY = 40;
        // Repeat header
        doc.rect(40, rowY, 515, 18).fill('#064e3b');
        xPos = 40;
        headers.forEach((h, i) => {
          doc.fontSize(7).font('Helvetica-Bold').fillColor('#ffffff').text(h, xPos + 3, rowY + 5, { width: colWidths[i] - 6 });
          xPos += colWidths[i];
        });
        rowY += 20;
      }

      const bgColor = idx % 2 === 0 ? '#ffffff' : '#f9fafb';
      doc.rect(40, rowY, 515, 16).fill(bgColor);

      xPos = 40;
      const rowData = [
        c.complaintId,
        c.user?.name || 'N/A',
        c.category,
        c.location?.substring(0, 20) || '',
        c.status,
        c.priority,
        new Date(c.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })
      ];

      rowData.forEach((val, i) => {
        const color = i === 4 ? (statusColors[val] || '#374151') : '#374151';
        doc.fontSize(7).font(i === 4 ? 'Helvetica-Bold' : 'Helvetica').fillColor(color)
           .text(val, xPos + 3, rowY + 4, { width: colWidths[i] - 6, lineBreak: false });
        xPos += colWidths[i];
      });

      rowY += 16;
    });

    // ── Footer ──
    doc.moveDown(2);
    doc.fontSize(8).font('Helvetica').fillColor('#9ca3af')
       .text(`SwachhSeva © ${new Date().getFullYear()} | Total Records: ${total} | Generated on ${new Date().toLocaleString('en-IN')}`, 40, doc.y, { align: 'center', width: 515 });

    doc.end();
  } catch (error) {
    console.error('PDF Export Error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate PDF report.' });
  }
};

// @desc    Export complaints data as Excel
// @route   GET /api/admin/reports/excel
// @access  Private (Admin)
const exportExcel = async (req, res) => {
  try {
    const { status, startDate, endDate } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) { const end = new Date(endDate); end.setHours(23,59,59,999); query.createdAt.$lte = end; }
    }

    const complaints = await Complaint.find(query).sort({ createdAt: -1 }).populate('user', 'name email phone ward area');
    const totalUsers = await User.countDocuments({ role: 'user' });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'SwachhSeva';
    workbook.created = new Date();

    // ── Summary Sheet ──
    const summary = workbook.addWorksheet('Summary', {
      properties: { tabColor: { argb: '16a34a' } }
    });

    summary.columns = [
      { header: 'Metric', key: 'metric', width: 25 },
      { header: 'Value', key: 'value', width: 15 }
    ];

    // Style header
    summary.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 12 };
    summary.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF064e3b' } };

    const total = complaints.length;
    summary.addRow({ metric: 'Total Complaints', value: total });
    summary.addRow({ metric: 'Pending', value: complaints.filter(c => c.status === 'Pending').length });
    summary.addRow({ metric: 'In Progress', value: complaints.filter(c => c.status === 'In Progress').length });
    summary.addRow({ metric: 'Resolved', value: complaints.filter(c => c.status === 'Resolved').length });
    summary.addRow({ metric: 'Rejected', value: complaints.filter(c => c.status === 'Rejected').length });
    summary.addRow({ metric: 'Total Registered Citizens', value: totalUsers });
    summary.addRow({ metric: 'Report Generated', value: new Date().toLocaleString('en-IN') });

    // Category breakdown
    summary.addRow({});
    summary.addRow({ metric: 'Category Breakdown', value: '' });
    const categoryMap = {};
    complaints.forEach(c => { categoryMap[c.category] = (categoryMap[c.category] || 0) + 1; });
    Object.entries(categoryMap).forEach(([cat, count]) => {
      summary.addRow({ metric: `  ${cat}`, value: count });
    });

    // ── Complaints Sheet ──
    const sheet = workbook.addWorksheet('Complaints', {
      properties: { tabColor: { argb: '3b82f6' } }
    });

    sheet.columns = [
      { header: 'Complaint ID', key: 'complaintId', width: 18 },
      { header: 'Citizen Name', key: 'name', width: 20 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Phone', key: 'phone', width: 14 },
      { header: 'Category', key: 'category', width: 22 },
      { header: 'Description', key: 'description', width: 40 },
      { header: 'Location', key: 'location', width: 25 },
      { header: 'Area', key: 'area', width: 18 },
      { header: 'Ward', key: 'ward', width: 12 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Priority', key: 'priority', width: 10 },
      { header: 'Filed Date', key: 'createdAt', width: 18 },
      { header: 'Resolved Date', key: 'resolvedAt', width: 18 },
      { header: 'Admin Remarks', key: 'adminRemarks', width: 30 }
    ];

    // Style header row
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF064e3b' } };
    sheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

    // Add data rows
    const statusFills = {
      'Pending':     { argb: 'FFFEF9C3' },
      'In Progress': { argb: 'FFDBEAFE' },
      'Resolved':    { argb: 'FFDCFCE7' },
      'Rejected':    { argb: 'FFFEE2E2' }
    };

    complaints.forEach(c => {
      const row = sheet.addRow({
        complaintId: c.complaintId,
        name: c.user?.name || 'N/A',
        email: c.user?.email || 'N/A',
        phone: c.user?.phone || 'N/A',
        category: c.category,
        description: c.description,
        location: c.location,
        area: c.area || '',
        ward: c.ward || '',
        status: c.status,
        priority: c.priority,
        createdAt: new Date(c.createdAt).toLocaleDateString('en-IN'),
        resolvedAt: c.resolvedAt ? new Date(c.resolvedAt).toLocaleDateString('en-IN') : '—',
        adminRemarks: c.adminRemarks || ''
      });

      // Color status cell
      const statusCell = row.getCell('status');
      if (statusFills[c.status]) {
        statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: statusFills[c.status] };
      }
      statusCell.font = { bold: true };
    });

    // Auto-filter
    sheet.autoFilter = { from: 'A1', to: `N${complaints.length + 1}` };

    // Freeze header row
    sheet.views = [{ state: 'frozen', ySplit: 1 }];

    // Send response
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=SwachhSeva_Complaints_${new Date().toISOString().slice(0,10)}.xlsx`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('Excel Export Error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate Excel report.' });
  }
};

module.exports = { exportPDF, exportExcel };
