const PDFDocument = require('pdfkit');

function buildAuditReportPayload(audit) {
  return {
    applicationName: 'OpsReady — Engineering Service Readiness & Reliability Auditor',
    organizationName: audit.organization?.name || 'Organization Workspace',
    auditId: String(audit._id),
    auditDate: audit.createdAt,
    service: {
      id: audit.service?._id ? String(audit.service._id) : null,
      name: audit.service?.name || 'Unknown Service',
      environment: audit.service?.environment || 'unknown',
      owner: audit.service?.owner || audit.service?.ownerTeam || 'Unassigned',
      technology: audit.service?.technology || 'Not specified',
    },
    score: audit.score,
    classification: audit.classification,
    passedChecks: audit.passedChecks,
    totalChecks: audit.totalChecks,
    checkResults: audit.checkResults || [],
    findings: (audit.findings || []).map((f) => ({
      id: String(f._id),
      title: f.title,
      severity: f.severity,
      status: f.status,
      category: f.category,
      description: f.description,
      recommendedAction: f.recommendedAction,
    })),
    triggeredBy: audit.triggeredBy?.name || 'System',
  };
}

function generateAuditReportPdfBuffer(audit) {
  const report = buildAuditReportPayload(audit);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc
      .fontSize(10)
      .fillColor('#4F46E5')
      .text('OPSREADY — SERVICE READINESS REPORT', { align: 'left' });
    doc.moveDown(0.3);
    doc
      .fontSize(20)
      .fillColor('#0F172A')
      .text(report.service.name);
    doc
      .fontSize(10)
      .fillColor('#475569')
      .text(
        `Organization: ${report.organizationName}   |   Environment: ${report.service.environment.toUpperCase()}   |   Owner: ${report.service.owner}`
      );
    doc.text(
      `Audit Date: ${new Date(report.auditDate).toUTCString()}   |   Triggered By: ${report.triggeredBy}`
    );

    doc.moveDown(1);

    // Score banner
    doc
      .roundedRect(48, doc.y, 499, 54, 6)
      .fillAndStroke('#F8FAFC', '#CBD5E1');
    const boxTop = doc.y + 12;
    doc
      .fontSize(11)
      .fillColor('#475569')
      .text('READINESS SCORE', 64, boxTop);
    doc
      .fontSize(18)
      .fillColor('#0F172A')
      .text(`${report.score} / 100 (${report.classification})`, 64, boxTop + 14);
    doc
      .fontSize(11)
      .fillColor('#334155')
      .text(
        `Passed Checks: ${report.passedChecks} of ${report.totalChecks}`,
        360,
        boxTop + 10
      );

    doc.y = boxTop + 56;
    doc.moveDown(0.8);

    // Check Results
    doc
      .fontSize(13)
      .fillColor('#0F172A')
      .text('Individual Readiness Checks');
    doc.moveDown(0.4);

    for (const check of report.checkResults) {
      const statusLabel = check.passed ? 'PASS' : 'FAIL';
      const statusColor = check.passed ? '#059669' : '#DC2626';

      doc
        .fontSize(10)
        .fillColor(statusColor)
        .text(`[${statusLabel}] `, { continued: true })
        .fillColor('#0F172A')
        .text(`${check.label} (${check.pointsEarned}/${check.maxPoints} pts)`);
      if (check.reason) {
        doc
          .fontSize(9)
          .fillColor('#475569')
          .text(`    ${check.reason}`);
      }
      doc.moveDown(0.25);
    }

    doc.moveDown(0.8);

    // Identified Findings & Recommended Actions
    doc
      .fontSize(13)
      .fillColor('#0F172A')
      .text(`Identified Findings (${report.findings.length})`);
    doc.moveDown(0.4);

    if (report.findings.length === 0) {
      doc
        .fontSize(10)
        .fillColor('#059669')
        .text('No open operational findings were recorded during this audit.');
    } else {
      for (const finding of report.findings) {
        doc
          .fontSize(10)
          .fillColor('#DC2626')
          .text(`[${finding.severity.toUpperCase()}] `, { continued: true })
          .fillColor('#0F172A')
          .text(`${finding.title} (${finding.status.replace('_', ' ')})`);
        doc
          .fontSize(9)
          .fillColor('#475569')
          .text(`    Issue: ${finding.description}`);
        doc
          .fontSize(9)
          .fillColor('#1E293B')
          .text(`    Recommended Action: ${finding.recommendedAction}`);
        doc.moveDown(0.4);
      }
    }

    doc.end();
  });
}

module.exports = {
  buildAuditReportPayload,
  generateAuditReportPdfBuffer,
};
