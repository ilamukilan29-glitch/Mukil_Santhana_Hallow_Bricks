import React from 'react';

const numberWords = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const tensWords = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function wordsUnderThousand(value) {
    if (value < 20) return numberWords[value];
    if (value < 100) return `${tensWords[Math.floor(value / 10)]}${value % 10 ? ` ${numberWords[value % 10]}` : ''}`;
    return `${numberWords[Math.floor(value / 100)]} Hundred${value % 100 ? ` ${wordsUnderThousand(value % 100)}` : ''}`;
}

function amountInWords(value) {
    const amount = Math.round(Number(value || 0));
    if (amount === 0) return 'Rupees Zero Only';
    let remaining = amount;
    const parts = [];
    if (remaining >= 10000000) {
        parts.push(`${wordsUnderThousand(Math.floor(remaining / 10000000))} Crore`);
        remaining %= 10000000;
    }
    if (remaining >= 100000) {
        parts.push(`${wordsUnderThousand(Math.floor(remaining / 100000))} Lakh`);
        remaining %= 100000;
    }
    if (remaining >= 1000) {
        parts.push(`${wordsUnderThousand(Math.floor(remaining / 1000))} Thousand`);
        remaining %= 1000;
    }
    if (remaining > 0) parts.push(wordsUnderThousand(remaining));
    return `Rupees ${parts.join(' ')} Only`;
}

export default function InvoiceTemplate({ sale, settings, formatVal }) {
    return (
        <div className="template-invoice">
            <div className="template-corner template-corner-tl" />
            <div className="template-corner template-corner-tr" />
            <div className="template-corner template-corner-bl" />
            <div className="template-corner template-corner-br" />
            <div className="template-invoice-inner">
                <div className="template-letterhead">
                    <div className="template-brand-mark !border-0">
                        <img src="/deity-mark.png" alt="Deity mark" />
                    </div>
                    <div className="template-brand-copy">
                        <p className="template-eyebrow">ஸ்ரீ மதுரை சுவாமி துணை</p>
                        <h1>{settings.companyName || 'Mukil Santhana Hallow Brick'}</h1>
                        <p className="template-address">{settings.companyAddress || 'Periyakollapatti Vilakku, Sattur - 626 203'}</p>
                        <p className="template-tagline">Strength you can build on</p>
                    </div>
                    <div className="template-contact"><span>Contact</span>{settings.companyPhone || '97900 70808'}<br />{settings.companyPhoneSecondary || '91595 74124'}</div>
                </div>
                <div className="template-meta-row"><div><span>Bill No.</span><b>{sale.id}</b></div><strong>Bill</strong><div><span>Date</span><b>{sale.date}</b></div></div>
                <div className="template-billto"><div><span>M/s</span><b>{sale.customerName}</b></div><div><span>Address</span><b>{sale.customerAddress || '-'}</b></div>{sale.customerPhone && <div><span>Phone</span><b>{sale.customerPhone}</b></div>}</div>
                <table className="template-items">
                    <thead><tr><th>Particulars</th><th>Rate (Rs.)</th><th>Qty.</th><th>Amount (Rs.)</th></tr></thead>
                    <tbody>
                        {sale.items.map((item, index) => <tr key={`${item.productCode}-${index}`}><td>{item.productName}</td><td className="template-number">{formatVal(item.rate)}</td><td className="template-number">{Number(item.quantity).toLocaleString()}</td><td className="template-number">{formatVal(item.amount)}</td></tr>)}
                        {Array.from({ length: Math.max(0, 5 - sale.items.length) }).map((_, index) => <tr className="template-blank-row" key={`blank-${index}`}><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>)}
                    </tbody>
                    <tfoot><tr><td colSpan="3">Subtotal</td><td className="template-number">{formatVal(sale.subtotal)}</td></tr><tr><td colSpan="3">Transport Charge</td><td className="template-number">{formatVal(sale.transportCharge)}</td></tr><tr className="template-grand-total"><td colSpan="3">Grand Total</td><td className="template-number">{formatVal(sale.grandTotal)}</td></tr></tfoot>
                </table>
                <p className="template-amount-words">Amount in words: <b>{amountInWords(sale.grandTotal)}</b></p>
                <div className="template-footer"><div className="template-terms"><span>Terms</span>Goods once sold will not be taken back or exchanged.<br />Payment due on delivery unless agreed otherwise.</div><div className="template-sign"><span>For {settings.companyName || 'Mukil Santhana Hallow Brick'}</span><strong>S. Muthumari</strong><b>Proprietor</b></div></div>
                <div className="template-strip">{settings.footerMessage || 'Thank you for your business'}</div>
            </div>
        </div>
    );
}
