import { format, parseISO, isValid } from 'date-fns'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

// ── Date helpers ──────────────────────────────────────────────────────────────

/**
 * Format an ISO date string or Date object as "DD MMM YYYY"
 * e.g. "15 Jun 2024"
 */
export function formatDate(value) {
  if (!value) return '—'
  try {
    const d = typeof value === 'string' ? parseISO(value) : value
    return isValid(d) ? format(d, 'd MMM yyyy') : '—'
  } catch {
    return '—'
  }
}

/**
 * Format an ISO datetime string as "DD MMM YYYY, HH:mm"
 * e.g. "15 Jun 2024, 14:30"
 */
export function formatDateTime(value) {
  if (!value) return '—'
  try {
    const d = typeof value === 'string' ? parseISO(value) : value
    return isValid(d) ? format(d, 'd MMM yyyy, HH:mm') : '—'
  } catch {
    return '—'
  }
}

// ── PDF Report ────────────────────────────────────────────────────────────────

/**
 * Generate and download a PDF health report.
 *
 * @param {Object} report
 * @param {string} report.app_ref
 * @param {string} report.full_name
 * @param {string} report.date_of_birth
 * @param {string} report.email
 * @param {string} report.user_display_id
 * @param {number} report.glucose
 * @param {number} report.haemoglobin
 * @param {number} report.cholesterol
 * @param {number} report.age_at_submission
 * @param {string} report.gender_at_submission
 * @param {string} report.sent_at
 * @param {string} report.completed_at
 * @param {string} report.remarks
 * @param {boolean} report.remarks_by_staff
 */

/**
 * Strips common markdown syntax from AI-generated text.
 */
export function stripMarkdown(text) {
  if (!text) return ''
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/_(.*?)_/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^[-*_]{3,}\s*$/gm, '')
    .trim()
}

/**
 * Decodes HTML entities that may appear in AI-generated text.
 */
function decodeHtmlEntities(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
}

/**
 * Replaces Unicode characters that break jsPDF's default font encoding
 * with safe ASCII equivalents. jsPDF uses Helvetica (WinAnsi/Latin-1) by
 * default — any character outside that range causes the (cid:0) bug where
 * every glyph gets a null byte injected, making text appear as
 * "F & I & N & D & I & N & G & S" in the rendered PDF.
 */
function toJsPdfSafeString(text) {
  if (!text) return ''
  return text
    // Smart / curly quotes → straight
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    // Dashes
    .replace(/\u2013/g, '-')   // en dash
    .replace(/\u2014/g, '--')  // em dash
    // Bullets and arrows
    .replace(/\u2022/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2713/g, 'v')   // checkmark
    .replace(/\u00B7/g, '.')   // middle dot
    // Ellipsis
    .replace(/\u2026/g, '...')
    // Non-breaking space → regular space
    .replace(/\u00A0/g, ' ')
    // Fractions
    .replace(/\u00BD/g, '1/2')
    .replace(/\u00BC/g, '1/4')
    .replace(/\u00BE/g, '3/4')
    // Degree / plus-minus
    .replace(/\u00B0/g, ' deg')
    .replace(/\u00B1/g, '+/-')
    // Strip any remaining non-Latin-1 characters (safety net)
    // Latin-1 supplement is U+0000–U+00FF, which Helvetica supports
    // eslint-disable-next-line no-control-regex
    .replace(/[^\x00-\xFF]/g, '')
}

/**
 * Cleans AI-generated remarks: strips markdown, decodes HTML entities,
 * discards chain-of-thought preamble, and sanitises to jsPDF-safe ASCII.
 */
export function cleanRemarks(text) {
  if (!text) return ''
  const structuredMatch = text.match(/(FINDINGS[\s\S]*)/i)
  const cleaned = structuredMatch ? structuredMatch[1] : text
  return toJsPdfSafeString(decodeHtmlEntities(stripMarkdown(cleaned))).trim()
}

export function downloadReport(report) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const PAGE_W = 210
  const MARGIN = 18
  const CONTENT_W = PAGE_W - MARGIN * 2

  // ── Header band ──────────────────────────────────────────────────────────
  doc.setFillColor(30, 90, 58)          // deep green
  doc.rect(0, 0, PAGE_W, 38, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.text('HealthPredict', MARGIN, 16)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text('Health Assessment Report', MARGIN, 24)
  doc.text(`Generated: ${formatDateTime(new Date().toISOString())}`, MARGIN, 30)

  // Ref number top-right
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.text(report.app_ref, PAGE_W - MARGIN, 16, { align: 'right' })

  // ── Patient section ──────────────────────────────────────────────────────
  let y = 50

  doc.setTextColor(30, 90, 58)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('Patient Information', MARGIN, y)
  y += 2

  doc.setDrawColor(30, 90, 58)
  doc.setLineWidth(0.4)
  doc.line(MARGIN, y, MARGIN + CONTENT_W, y)
  y += 6

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN },
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: 2.5, textColor: [30, 30, 30] },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 55, textColor: [80, 80, 80] },
    },
    body: [
      ...( report.full_name    ? [['Full Name',     report.full_name]] : [] ),
      ['User ID',      report.user_display_id  || '—'],
      ...( report.date_of_birth ? [['Date of Birth', formatDate(report.date_of_birth)]] : [] ),
      ...( report.email         ? [['Email',         report.email]] : [] ),
      ['Age at Test',  `${report.age_at_submission} years`],
      ['Gender',       report.gender_at_submission
                         ? report.gender_at_submission.charAt(0).toUpperCase() +
                           report.gender_at_submission.slice(1)
                         : '—'],
    ],
  })

  y = doc.lastAutoTable.finalY + 10

  // ── Blood Test Results ───────────────────────────────────────────────────
  doc.setTextColor(30, 90, 58)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('Blood Test Results', MARGIN, y)
  y += 2

  doc.line(MARGIN, y, MARGIN + CONTENT_W, y)
  y += 6

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN },
    theme: 'striped',
    headStyles: { fillColor: [30, 90, 58], textColor: 255, fontStyle: 'bold', fontSize: 10 },
    styles: { fontSize: 10, cellPadding: 3 },
    head: [['Marker', 'Value', 'Unit', 'Normal Range']],
    body: [
      ['Glucose',     report.glucose,     'mg/dL', '70 – 99 (fasting)'],
      ['Haemoglobin', report.haemoglobin, 'g/dL',  'M: 13.5–17.5  /  F: 12–15.5'],
      ['Cholesterol', report.cholesterol, 'mg/dL', '< 200 (desirable)'],
    ],
  })

  y = doc.lastAutoTable.finalY + 10

  // ── Remarks ──────────────────────────────────────────────────────────────
  doc.setTextColor(30, 90, 58)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('Health Assessment Remarks', MARGIN, y)

  // "Reviewed by" tag
  const tag = report.remarks_by_staff ? 'Reviewed & written by clinical staff' : 'AI-generated, reviewed by clinical staff'
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(8.5)
  doc.setTextColor(100, 100, 100)
  doc.text(tag, PAGE_W - MARGIN, y, { align: 'right' })

  y += 2
  doc.setDrawColor(30, 90, 58)
  doc.line(MARGIN, y, MARGIN + CONTENT_W, y)
  y += 6

  doc.setTextColor(30, 30, 30)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)

  const remarksText = cleanRemarks(report.remarks) || 'No remarks available.'
  const lines = doc.splitTextToSize(remarksText, CONTENT_W)
  const lineHeight = 5.8
  lines.forEach(line => {
    if (y > 272) {
      doc.addPage()
      y = 20
    }
    doc.text(line, MARGIN, y)
    y += lineHeight
  })
  y += 8

  // ── Timeline ─────────────────────────────────────────────────────────────
  if (y > 240) {
    doc.addPage()
    y = 20
  }

  doc.setTextColor(30, 90, 58)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('Application Timeline', MARGIN, y)
  y += 2
  doc.line(MARGIN, y, MARGIN + CONTENT_W, y)
  y += 6

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN },
    theme: 'plain',
    styles: { fontSize: 9.5, cellPadding: 2.5, textColor: [30, 30, 30] },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 55, textColor: [80, 80, 80] },
    },
    body: [
      ['Application Sent',    formatDateTime(report.sent_at)],
      ['Viewed by Staff',     formatDateTime(report.viewed_at)],
      ['Report Completed',    formatDateTime(report.completed_at)],
    ],
  })

  // ── Footer ────────────────────────────────────────────────────────────────
  const totalPages = doc.internal.getNumberOfPages()
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(160, 160, 160)
    doc.text(
      'Informational report only; not medical advice. Consult qualified healthcare professionals.',
      PAGE_W / 2,
      290,
      { align: 'center', maxWidth: CONTENT_W }
    )
    doc.text(`Page ${i} of ${totalPages}`, PAGE_W - MARGIN, 290, { align: 'right' })
  }

  doc.save(`HealthPredict_Report_${report.app_ref}.pdf`)
}