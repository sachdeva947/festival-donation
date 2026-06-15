import jsPDF from 'jspdf'

export function generateReceiptPDF(donation, festival, volunteerName) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' })
  const W = 148, pad = 14

  // Background
  doc.setFillColor(255, 248, 235)
  doc.rect(0, 0, W, 210, 'F')

  // Header bar
  doc.setFillColor(139, 0, 0) // deep crimson
  doc.rect(0, 0, W, 28, 'F')

  // Club name
  doc.setTextColor(255, 223, 100)
  doc.setFontSize(13)
  doc.setFont('helvetica', 'bold')
  doc.text('THE DELHI RAMLILA CLUB', W / 2, 10, { align: 'center' })

  doc.setTextColor(255, 255, 255)
  doc.setFontSize(8)
  doc.setFont('helvetica', 'normal')
  doc.text('Festival Donation Receipt', W / 2, 17, { align: 'center' })

  // Festival name
  doc.setFontSize(7)
  doc.text(festival?.name || '', W / 2, 23, { align: 'center' })

  // Receipt badge
  doc.setFillColor(255, 223, 100)
  doc.roundedRect(pad, 33, W - pad * 2, 10, 2, 2, 'F')
  doc.setTextColor(139, 0, 0)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'bold')
  doc.text(`Receipt No: ${donation.receipt_no}`, W / 2, 39.5, { align: 'center' })

  // Date
  const dateStr = new Date(donation.donated_at || donation.created_at).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'long', year: 'numeric'
  })
  doc.setTextColor(80, 40, 0)
  doc.setFontSize(7.5)
  doc.setFont('helvetica', 'normal')
  doc.text(`Date: ${dateStr}`, W - pad, 47, { align: 'right' })

  // Divider
  doc.setDrawColor(139, 0, 0)
  doc.setLineWidth(0.4)
  doc.line(pad, 50, W - pad, 50)

  // Donation details
  const fields = [
    ['Donor Name', donation.donor_name],
    ['Phone', donation.donor_phone || '-'],
    ['Address', donation.donor_address || '-'],
    ['Amount', `Rs. ${Number(donation.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`],
    ['Payment Mode', donation.payment_mode],
    ...(donation.cheque_no ? [['Cheque No', donation.cheque_no]] : []),
    ...(donation.upi_ref ? [['UPI Ref', donation.upi_ref]] : []),
    ['Collected By', volunteerName || '-'],
  ]

  let y = 58
  fields.forEach(([label, value]) => {
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(100, 40, 0)
    doc.setFontSize(7.5)
    doc.text(label + ':', pad, y)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(30, 30, 30)
    // Wrap long text
    const lines = doc.splitTextToSize(String(value), W - pad - 55)
    doc.text(lines, pad + 38, y)
    y += lines.length > 1 ? lines.length * 5 + 2 : 8
  })

  // Amount in words box
  y += 2
  doc.setFillColor(255, 235, 180)
  doc.roundedRect(pad, y, W - pad * 2, 12, 2, 2, 'F')
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(7)
  doc.setTextColor(80, 40, 0)
  const amtWords = numberToWords(Math.floor(donation.amount))
  doc.text(`Amount in words: ${amtWords} Rupees Only`, W / 2, y + 5, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.text('(Subject to realisation in case of cheque)', W / 2, y + 9.5, { align: 'center' })

  // Footer
  y += 20
  doc.setDrawColor(139, 0, 0)
  doc.line(pad, y, W - pad, y)
  y += 5
  doc.setFontSize(7)
  doc.setTextColor(120, 60, 0)
  doc.setFont('helvetica', 'italic')
  doc.text('This is a computer-generated receipt.', W / 2, y, { align: 'center' })
  doc.text('Thank you for your generous contribution! 🙏', W / 2, y + 5, { align: 'center' })

  // Signature line
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(60, 60, 60)
  doc.line(W - 55, y + 15, W - pad, y + 15)
  doc.setFontSize(6.5)
  doc.text('Authorised Signatory', W - 34, y + 19, { align: 'center' })

  return doc
}

// Simple number to words (up to crores)
function numberToWords(num) {
  if (num === 0) return 'Zero'
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

  function convert(n) {
    if (n < 20) return ones[n]
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '')
    if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + convert(n % 100) : '')
    if (n < 100000) return convert(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + convert(n % 1000) : '')
    if (n < 10000000) return convert(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + convert(n % 100000) : '')
    return convert(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + convert(n % 10000000) : '')
  }
  return convert(num)
}
