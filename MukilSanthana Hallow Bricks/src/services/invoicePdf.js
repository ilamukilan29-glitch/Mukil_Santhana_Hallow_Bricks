import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export async function downloadInvoiceTemplate(element, invoiceId) {
    if (!element) {
        throw new Error('Invoice template is not available.');
    }

    const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#fdfbf5',
        logging: false
    });
    const imageData = canvas.toDataURL('image/png');
    const pdfWidth = 210;
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    const document = new jsPDF({ unit: 'mm', format: [pdfWidth, pdfHeight] });

    document.addImage(imageData, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
    document.save(`Invoice-${invoiceId}.pdf`);
}
