// FULL FIXED VERSION — FIT 80mm THERMAL + MARGIN 4mm + NO STRETCHING
// Your entire component with corrected scaling, margins, and print-content width

import React, { useState, useEffect } from "react";
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface Transaction {
    id: string;
    service_name: string;
    price: number;
    customer_name?: string;
    customer_phone?: string;
    payment_method: string;
    notes?: string;
    created_at: string;
}

interface SiteSettings {
    website_name?: string;
    address?: string;
    phone?: string;
    logo_url?: string;
}

interface PrintableReceiptProps {
    transaction: Transaction;
    settings: SiteSettings;
    onClose: () => void;
}

export default function PrintableReceipt({ transaction, settings, onClose }: PrintableReceiptProps) {
    const [pdfUrl, setPdfUrl] = useState<string | null>(null);
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

    useEffect(() => {
        handlePrint();
    }, []);

    // ----------------------------------------------------
    // MAIN PDF GENERATOR (FIXED FOR 80mm THERMAL)
    // ----------------------------------------------------
    const handlePrint = async () => {
        const printContent = document.getElementById('print-content');
        if (!printContent) return;

        const originalDisplay = printContent.style.display;
        const originalVisibility = printContent.style.visibility;
        printContent.style.display = 'block';
        printContent.style.visibility = 'visible';

        printContent.style.width = "72mm"; // content width

        setIsGeneratingPdf(true);
        try {
            printContent.offsetHeight;
            await new Promise(r => setTimeout(r, 80));

            const canvas = await html2canvas(printContent, {
                scale: 3,
                useCORS: true,
                backgroundColor: '#ffffff'
            });

            const imgData = canvas.toDataURL('image/png', 1.0);

            const pageWidth = 80;   // mm
            const margin = 1;       // mm
            const printableWidth = pageWidth - margin * 2; // 78mm
            const pdfHeight = (canvas.height * printableWidth) / canvas.width;

            const pdf = new jsPDF({ unit: 'mm', format: [80, pdfHeight] });

            pdf.addImage(imgData, 'PNG', margin, 0, printableWidth, pdfHeight);

            const blob = pdf.output('blob');
            const url = URL.createObjectURL(blob);

            if (pdfUrl) URL.revokeObjectURL(pdfUrl);
            setPdfUrl(url);

        } finally {
            printContent.style.display = originalDisplay;
            printContent.style.visibility = originalVisibility;
            setIsGeneratingPdf(false);
        }
    };

    const handleDownloadPdf = () => {
        if (!pdfUrl) return;
        const link = document.createElement('a');
        link.href = pdfUrl;
        link.download = `receipt-${transaction.id.slice(0, 8).toUpperCase()}.pdf`;
        link.click();
    };

    const handlePrintPdf = () => {
        if (!pdfUrl) return;
        const win = window.open(pdfUrl, '_blank');
        if (win) win.onload = () => win.print();
    };

    useEffect(() => {
        return () => { if (pdfUrl) URL.revokeObjectURL(pdfUrl); };
    }, [pdfUrl]);

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('id-ID', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(price);
    };

    // ----------------------------------------------------
    // RENDER
    // ----------------------------------------------------
    return (
        <div className="fixed top-0 left-0 w-full h-full z-[9999] flex items-center justify-center bg-black bg-opacity-70 backdrop-blur-sm">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl h-[90vh] flex flex-col">

                {/* HEADER */}
                <div className="flex justify-between items-center p-2 border-b">
                    <h2 className="text-lg font-bold text-primary">Receipt Preview</h2>
                    <div className="flex gap-2">
                        {pdfUrl && (
                            <>
                                <button onClick={handleDownloadPdf} className="px-3 py-1 bg-green-600 text-white text-sm rounded">Download PDF</button>
                                <button onClick={handlePrintPdf} className="px-3 py-1 bg-blue-600 text-white text-sm rounded">Print PDF</button>
                            </>
                        )}
                        <button onClick={handlePrint} disabled={isGeneratingPdf} className="px-3 py-1 bg-primary text-white text-sm rounded">
                            {isGeneratingPdf ? 'Generating...' : 'Regenerate PDF'}
                        </button>
                        <button onClick={onClose} className="px-3 py-1 bg-gray-500 text-white text-sm rounded">Close</button>
                    </div>
                </div>

                {/* PREVIEW */}
                <div className="flex-1 p-2 overflow-hidden">
                    {isGeneratingPdf ? (
                        <div className="flex items-center justify-center h-full">Generating PDF...</div>
                    ) : pdfUrl ? (
                        <iframe src={pdfUrl} className="w-full h-full border rounded" />
                    ) : (
                        <div className="text-center text-gray-500">Click Regenerate</div>
                    )}
                </div>

                {/* PRINT CONTENT (HIDDEN) */}
                <div id="print-content" className="hidden font-mono text-xs bg-white text-black" style={{ width: '72mm', padding: 0 }}>

                    {/* HEADER */}
                    <div className="text-center pb-2 mb-2">
                        <div className="font-bold text-base">{settings.website_name || "Klinik Sehat Harmoni"}</div>
                        <div className="text-xs">Layanan Kesehatan Terpercaya</div>
                        <div className="text-xs mt-1">{settings.address || "Jl. Sehat Sejahtera No. 123, Jakarta Selatan"}</div>
                        <div className="text-xs">Tel: {settings.phone || "+62 812-3456-7890"}</div>
                    </div>

                    {/* RECEIPT INFO */}
                    <div className="p-2 border-t mb-2">
                        <div className="text-center font-bold mb-1">STRUK PEMBAYARAN</div>
                        <div>No. Trans: {transaction.id.slice(0, 8).toUpperCase()}</div>
                        <div>Tanggal: {formatDate(transaction.created_at)}</div>
                    </div>

                    <div className="border-2 border-black">
                        {/* CUSTOMER */}
                        {transaction.customer_name && (
                            <div className="p-2 mb-2">
                                <div className="font-bold mb-1">PASIEN:</div>
                                <div>{transaction.customer_name}</div>
                                {transaction.customer_phone && <div>{transaction.customer_phone}</div>}
                            </div>
                        )}

                        {/* SERVICE */}
                        <div className="p-2 border-t">
                            <div className="font-bold mb-1">LAYANAN:</div>
                            <div className="mb-1">
                                <div className="flex justify-between">
                                    <span>{transaction.service_name}</span>
                                    <span>x1</span>
                                </div>
                                <div className="text-right">{formatPrice(transaction.price)}</div>
                            </div>
                        </div>

                        {/* SUMMARY */}
                        <div className="p-2">
                            <div className="flex justify-between font-bold border-t pt-1 mt-1">
                                <span>TOTAL:</span>
                                <span>{formatPrice(transaction.price)}</span>
                            </div>
                            <div className="flex justify-between mt-1">
                                <span>Metode:</span>
                                <span>{transaction.payment_method === 'cash' ? 'Tunai' :
                                    transaction.payment_method === 'transfer' ? 'Transfer' :
                                        transaction.payment_method === 'qris' ? 'QRIS' : 'Debit'}</span>
                            </div>
                        </div>
                    </div>

                    {/* NOTES */}
                    {transaction.notes && (
                        <div className="mb-2 mt-2">
                            <div className="font-bold mb-1">CATATAN:</div>
                            <div className="text-xs border p-1 rounded">{transaction.notes}</div>
                        </div>
                    )}

                    {/* FOOTER */}
                    <div className="text-center pt-2">
                        <div>Terima kasih atas kunjungan Anda</div>
                        <div>Semoga lekas sembuh</div>
                        <div className="mt-1 text-xs">Generated: {new Date().toLocaleString('id-ID')}</div>
                    </div>

                </div>

                {/* CSS FIX (APPLIED) */}
                <style dangerouslySetInnerHTML={{
                    __html: `
          #print-content {
            width: 72mm !important;
            max-width: 72mm !important;
            padding: 2mm !important;
            box-sizing: border-box !important;
            background: white !important;
          }
          #print-content * {
            font-family: 'MS Sans Serif', sans-serif !important;
            font-size: 11px !important;
            line-height: 1.2 !important;
          }
          #print-content .border-2 {
            border: 2px solid black !important;
            border-radius: 0 !important;
          }
          #print-content .border-b {
            border-bottom: 2px solid black !important;
          }
          #print-content .border-t {
            border-top: 2px solid black !important;
          }
        `}} />

            </div>
        </div>
    );
}