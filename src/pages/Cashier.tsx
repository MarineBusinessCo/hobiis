import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Loader2, DollarSign, Calendar, Printer, Clock, CheckCircle2, Edit, FileDown, Smartphone, Monitor, FileSpreadsheet } from "lucide-react";
import * as XLSX from "xlsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { useSettings } from "@/hooks/useSettings";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import jsPDF from "jspdf";

const Cashier = () => {
  const [user, setUser] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { settings } = useSettings();
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [exportLoading, setExportLoading] = useState(false);

  const [formData, setFormData] = useState({
    service_id: "",
    customer_name: "",
    customer_phone: "",
    payment_method: "cash",
    notes: "",
  });

  const [editFormData, setEditFormData] = useState({
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    service_id: "",
    booking_date: "",
    booking_time: "",
    notes: "",
    status: "",
  });

  const [paymentFormData, setPaymentFormData] = useState({
    payment_method: "cash",
    additional_services: [] as string[],
    notes: "",
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      fetchServices();
      fetchTransactions();
      fetchBookings();
    }
  }, [user]);

  const fetchServices = async () => {
    const { data, error } = await supabase
      .from("services")
      .select("*")
      .eq("is_active", true)
      .order("name");

    if (!error && data) {
      setServices(data);
    }
  };

  const fetchTransactions = async () => {
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(10);

    if (!error && data) {
      setTransactions(data);
    }
  };

  const fetchBookings = async () => {
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);

    if (!error && data) {
      setBookings(data);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast({
        title: "Error",
        description: "Anda harus login terlebih dahulu",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    const selectedService = services.find((s) => s.id === formData.service_id);
    if (!selectedService) {
      toast({
        title: "Error",
        description: "Pilih layanan terlebih dahulu",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    const { error } = await supabase.from("transactions").insert({
      service_id: formData.service_id,
      service_name: selectedService.name,
      price: selectedService.price,
      payment_method: formData.payment_method,
      customer_name: formData.customer_name || null,
      customer_phone: formData.customer_phone || null,
      notes: formData.notes || null,
      created_by: user.id,
    });

    setLoading(false);

    if (error) {
      let errorMessage = "Terjadi kesalahan saat menyimpan transaksi";

      if (error.message.includes("violates row-level security policy")) {
        errorMessage = "Anda tidak memiliki izin untuk membuat transaksi. Silakan hubungi administrator.";
      } else if (error.message.includes("permission denied")) {
        errorMessage = "Akses ditolak. Pastikan Anda sudah login dengan akun yang benar.";
      } else {
        errorMessage = error.message;
      }

      toast({
        title: "Transaksi gagal",
        description: errorMessage,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Transaksi berhasil",
        description: "Transaksi telah disimpan",
      });
      setFormData({
        service_id: "",
        customer_name: "",
        customer_phone: "",
        payment_method: "cash",
        notes: "",
      });
      fetchTransactions();
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(price);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatBookingDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const handleEditBooking = (booking: any) => {
    setSelectedBooking(booking);
    setEditFormData({
      customer_name: booking.customer_name,
      customer_phone: booking.customer_phone,
      customer_email: booking.customer_email,
      service_id: booking.service_id,
      booking_date: booking.booking_date,
      booking_time: booking.booking_time,
      notes: booking.notes || "",
      status: booking.status,
    });
    setEditDialogOpen(true);
  };

  const handleUpdateBooking = async () => {
    if (!selectedBooking) return;

    setLoading(true);
    const { error } = await supabase
      .from("bookings")
      .update({
        customer_name: editFormData.customer_name,
        customer_phone: editFormData.customer_phone,
        customer_email: editFormData.customer_email,
        service_id: editFormData.service_id,
        service_name: services.find(s => s.id === editFormData.service_id)?.name,
        booking_date: editFormData.booking_date,
        booking_time: editFormData.booking_time,
        notes: editFormData.notes,
        status: editFormData.status,
      })
      .eq("id", selectedBooking.id);

    setLoading(false);

    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Berhasil",
        description: "Data booking telah diupdate",
      });
      setEditDialogOpen(false);
      fetchBookings();
    }
  };

  const handleProcessPayment = (booking: any) => {
    setSelectedBooking(booking);
    setPaymentFormData({
      payment_method: "cash",
      additional_services: [],
      notes: "",
    });
    setPaymentDialogOpen(true);
  };

  const handleCompletePayment = async () => {
    if (!selectedBooking) return;

    setLoading(true);

    try {
      // Get main service details
      const mainService = services.find(s => s.id === selectedBooking.service_id);
      if (!mainService) throw new Error("Layanan tidak ditemukan");

      let totalPrice = parseFloat(mainService.price);
      let serviceNames = [mainService.name];

      // Add additional services
      for (const serviceId of paymentFormData.additional_services) {
        const additionalService = services.find(s => s.id === serviceId);
        if (additionalService) {
          totalPrice += parseFloat(additionalService.price);
          serviceNames.push(additionalService.name);
        }
      }

      // Create transaction
      const { error: transactionError } = await supabase.from("transactions").insert({
        service_id: selectedBooking.service_id,
        service_name: serviceNames.join(", "),
        price: totalPrice,
        payment_method: paymentFormData.payment_method,
        customer_name: selectedBooking.customer_name,
        customer_phone: selectedBooking.customer_phone,
        notes: paymentFormData.notes || selectedBooking.notes,
        created_by: user.id,
      });

      if (transactionError) throw transactionError;

      // Update booking status
      const { error: bookingError } = await supabase
        .from("bookings")
        .update({ status: "completed" })
        .eq("id", selectedBooking.id);

      if (bookingError) throw bookingError;

      toast({
        title: "Pembayaran Berhasil",
        description: "Transaksi telah disimpan dan booking diselesaikan",
      });

      setPaymentDialogOpen(false);
      fetchTransactions();
      fetchBookings();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Pending</Badge>;
      case "confirmed":
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Confirmed</Badge>;
      case "completed":
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Completed</Badge>;
      case "cancelled":
        return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Print Thermal 80mm (untuk RawBT app)
  const handlePrintThermal = (transaction: any) => {
    const printWindow = window.open('', '', 'width=302,height=600');
    if (!printWindow) return;

    const clinicName = settings?.website_name || "Klinik Sehat Harmoni";
    const clinicAddress = settings?.address || "Jl. Sehat Sejahtera No. 123";
    const clinicPhone = settings?.phone || "+62 812-3456-7890";

    const printContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Struk</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    @page { 
      size: 80mm auto; 
      margin: 0; 
    }
    @media print {
      html, body { 
        width: 80mm; 
        margin: 0; 
        padding: 0;
      }
    }
    body {
      font-family: monospace, 'Courier New', Courier;
      font-size: 12px;
      line-height: 1.2;
      width: 78mm; /* Sedikit kurang dari 80mm untuk margin aman */
      max-width: 78mm;
      margin: 0 auto;
      padding: 0;
      background: white;
      color: #000;
    }
    .receipt { 
      width: 100%; 
      padding: 2mm;
    }
    .center { text-align: center; }
    .bold { font-weight: bold; }
    .large { font-size: 14px; }
    .small { font-size: 10px; }
    .line { border-top: 1px dashed #000; margin: 3px 0; }
    .double-line { border-top: 2px solid #000; margin: 3px 0; }
    .row { display: flex; justify-content: space-between; margin: 2px 0; }
    .mb-1 { margin-bottom: 3px; }
    .mb-2 { margin-bottom: 6px; }
    .mt-1 { margin-top: 3px; }
    .mt-2 { margin-top: 6px; }
    .address {
      display: block;
      width: 100%;
      word-wrap: break-word;
      overflow-wrap: break-word;
      white-space: normal;
    }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="center bold large mb-1">${clinicName}</div>
    <div class="center small mb-1 address">${clinicAddress}</div>
    <div class="center small mb-2">Telp: ${clinicPhone}</div>
    
    <div class="double-line"></div>
    
    <div class="row">
      <span>Tanggal</span>
      <span>${formatDate(transaction.created_at)}</span>
    </div>
    <div class="row">
      <span>No.Trans</span>
      <span>${transaction.id.slice(0, 8).toUpperCase()}</span>
    </div>
    ${transaction.customer_name ? `
    <div class="row">
      <span>Pasien</span>
      <span>${transaction.customer_name}</span>
    </div>
    ` : ''}
    ${transaction.customer_phone ? `
    <div class="row">
      <span>Telepon</span>
      <span>${transaction.customer_phone}</span>
    </div>
    ` : ''}
    
    <div class="line"></div>
    
    <div class="bold mb-1">LAYANAN:</div>
    <div class="row">
      <span>${transaction.service_name}</span>
      <span>${formatPrice(transaction.price)}</span>
    </div>
    
    <div class="double-line"></div>
    
    <div class="row bold large">
      <span>TOTAL</span>
      <span>${formatPrice(transaction.price)}</span>
    </div>
    <div class="row">
      <span>Bayar</span>
      <span>${transaction.payment_method === 'cash' ? 'Tunai' :
        transaction.payment_method === 'transfer' ? 'Transfer' :
          transaction.payment_method === 'qris' ? 'QRIS' : 'Debit'}</span>
    </div>
    
    ${transaction.notes ? `
    <div class="line"></div>
    <div class="small">
      <div class="bold">Catatan:</div>
      <div>${transaction.notes}</div>
    </div>
    ` : ''}
    
    <div class="double-line"></div>
    
    <div class="center small mt-1">Terima kasih</div>
    <div class="center small">atas kunjungan Anda</div>
    <div class="center small mt-1">--------------------------------</div>
    <div class="center small bold">STRUK INI BUKTI PEMBAYARAN SAH</div>
    <div class="center small mt-2">.</div>
  </div>
</body>
</html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.print();
        printWindow.onafterprint = () => printWindow.close();
      }, 250);
    };
  };

  // Print Desktop A4
  const handlePrintDesktop = (transaction: any) => {
    const printWindow = window.open('', '', 'width=800,height=600');

    const clinicName = settings?.website_name || "Klinik Sehat Harmoni";
    const clinicAddress = settings?.address || "Jl. Sehat Sejahtera No. 123";
    const clinicPhone = settings?.phone || "+62 812-3456-7890";
    const clinicEmail = settings?.email || "";
    const logoUrl = settings?.logo_url || "";

    const printContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Invoice - ${transaction.id.slice(0, 8).toUpperCase()}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    @page { 
      size: A4; 
      margin: 15mm; 
    }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      font-size: 14px;
      line-height: 1.6;
      color: #333;
      background: white;
      padding: 20px;
    }
    .invoice {
      max-width: 800px;
      margin: 0 auto;
      background: white;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 3px solid #4a7c59;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    .logo-section {
      display: flex;
      align-items: center;
      gap: 15px;
    }
    .logo {
      max-height: 60px;
      max-width: 60px;
      object-fit: contain;
    }
    .clinic-info h1 {
      font-size: 24px;
      color: #4a7c59;
      margin-bottom: 5px;
    }
    .clinic-info p {
      font-size: 12px;
      color: #666;
    }
    .invoice-title {
      text-align: right;
    }
    .invoice-title h2 {
      font-size: 28px;
      color: #4a7c59;
      text-transform: uppercase;
      letter-spacing: 2px;
    }
    .invoice-title p {
      color: #666;
      font-size: 12px;
    }
    .info-section {
      display: flex;
      justify-content: space-between;
      margin-bottom: 30px;
    }
    .info-box {
      background: #f8f9fa;
      padding: 15px 20px;
      border-radius: 8px;
      min-width: 200px;
    }
    .info-box h3 {
      font-size: 12px;
      text-transform: uppercase;
      color: #888;
      margin-bottom: 8px;
      letter-spacing: 1px;
    }
    .info-box p {
      font-size: 14px;
      color: #333;
      margin: 3px 0;
    }
    .info-box .highlight {
      font-weight: 600;
      color: #4a7c59;
    }
    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 30px;
    }
    .items-table th {
      background: #4a7c59;
      color: white;
      padding: 12px 15px;
      text-align: left;
      font-weight: 600;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .items-table th:last-child {
      text-align: right;
    }
    .items-table td {
      padding: 15px;
      border-bottom: 1px solid #eee;
    }
    .items-table td:last-child {
      text-align: right;
      font-weight: 500;
    }
    .totals {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 30px;
    }
    .totals-box {
      width: 300px;
    }
    .totals-row {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      border-bottom: 1px solid #eee;
    }
    .totals-row.total {
      border-bottom: none;
      border-top: 2px solid #4a7c59;
      padding-top: 12px;
      margin-top: 5px;
      font-size: 18px;
      font-weight: 700;
      color: #4a7c59;
    }
    .notes {
      background: #f8f9fa;
      padding: 15px 20px;
      border-radius: 8px;
      margin-bottom: 30px;
    }
    .notes h3 {
      font-size: 12px;
      text-transform: uppercase;
      color: #888;
      margin-bottom: 8px;
      letter-spacing: 1px;
    }
    .footer {
      text-align: center;
      padding-top: 20px;
      border-top: 1px solid #eee;
      color: #888;
      font-size: 12px;
    }
    .footer p {
      margin: 5px 0;
    }
    .payment-badge {
      display: inline-block;
      background: #e8f5e9;
      color: #2e7d32;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
    }
    @media print {
      body { padding: 0; }
      .invoice { max-width: none; }
    }
  </style>
</head>
<body>
  <div class="invoice">
    <div class="header">
      <div class="logo-section">
        ${logoUrl ? `<img src="${logoUrl}" alt="Logo" class="logo" />` : ''}
        <div class="clinic-info">
          <h1>${clinicName}</h1>
          <p>${clinicAddress}</p>
          <p>Telp: ${clinicPhone}${clinicEmail ? ` | Email: ${clinicEmail}` : ''}</p>
        </div>
      </div>
      <div class="invoice-title">
        <h2>Invoice</h2>
        <p>No: ${transaction.id.slice(0, 8).toUpperCase()}</p>
      </div>
    </div>

    <div class="info-section">
      <div class="info-box">
        <h3>Informasi Pelanggan</h3>
        <p class="highlight">${transaction.customer_name || 'Pelanggan Umum'}</p>
        ${transaction.customer_phone ? `<p>Telp: ${transaction.customer_phone}</p>` : ''}
      </div>
      <div class="info-box">
        <h3>Detail Transaksi</h3>
        <p><strong>Tanggal:</strong> ${formatDate(transaction.created_at)}</p>
        <p><strong>Metode:</strong> <span class="payment-badge">${transaction.payment_method === 'cash' ? 'Tunai' :
        transaction.payment_method === 'transfer' ? 'Transfer' :
          transaction.payment_method === 'qris' ? 'QRIS' : 'Debit'
      }</span></p>
      </div>
    </div>

    <table class="items-table">
      <thead>
        <tr>
          <th>Layanan</th>
          <th>Harga</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${transaction.service_name}</td>
          <td>${formatPrice(transaction.price)}</td>
        </tr>
      </tbody>
    </table>

    <div class="totals">
      <div class="totals-box">
        <div class="totals-row">
          <span>Subtotal</span>
          <span>${formatPrice(transaction.price)}</span>
        </div>
        <div class="totals-row total">
          <span>Total</span>
          <span>${formatPrice(transaction.price)}</span>
        </div>
      </div>
    </div>

    ${transaction.notes ? `
    <div class="notes">
      <h3>Catatan</h3>
      <p>${transaction.notes}</p>
    </div>
    ` : ''}

    <div class="footer">
      <p><strong>Terima kasih atas kunjungan Anda!</strong></p>
      <p>Invoice ini merupakan bukti pembayaran yang sah</p>
      <p>${clinicName} - ${clinicPhone}</p>
    </div>
  </div>
</body>
</html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.print();
        printWindow.onafterprint = () => printWindow.close();
      }, 250);
    };
  };

  const handleExportPDF = (transaction: any) => {
    const doc = new jsPDF();

    const clinicName = settings?.website_name || "Klinik Sehat Harmoni";
    const clinicAddress = settings?.address || "Jl. Sehat Sejahtera No. 123";
    const clinicPhone = settings?.phone || "+62 812-3456-7890";
    const clinicEmail = settings?.email || "";

    const primaryColor: [number, number, number] = [74, 124, 89];
    const grayColor: [number, number, number] = [102, 102, 102];
    const darkColor: [number, number, number] = [51, 51, 51];

    // Header
    doc.setFontSize(20);
    doc.setTextColor(...primaryColor);
    doc.text(clinicName, 20, 25);

    doc.setFontSize(10);
    doc.setTextColor(...grayColor);
    doc.text(clinicAddress, 20, 33);
    doc.text(`Telp: ${clinicPhone}${clinicEmail ? ` | Email: ${clinicEmail}` : ''}`, 20, 39);

    // Invoice title
    doc.setFontSize(24);
    doc.setTextColor(...primaryColor);
    doc.text("INVOICE", 150, 25);

    doc.setFontSize(10);
    doc.setTextColor(...grayColor);
    doc.text(`No: ${transaction.id.slice(0, 8).toUpperCase()}`, 150, 33);

    // Line separator
    doc.setDrawColor(...primaryColor);
    doc.setLineWidth(0.5);
    doc.line(20, 45, 190, 45);

    // Customer info box
    doc.setFillColor(248, 249, 250);
    doc.roundedRect(20, 52, 80, 35, 3, 3, 'F');

    doc.setFontSize(9);
    doc.setTextColor(...grayColor);
    doc.text("INFORMASI PELANGGAN", 25, 60);

    doc.setFontSize(12);
    doc.setTextColor(...darkColor);
    doc.text(transaction.customer_name || 'Pelanggan Umum', 25, 70);

    if (transaction.customer_phone) {
      doc.setFontSize(10);
      doc.text(`Telp: ${transaction.customer_phone}`, 25, 78);
    }

    // Transaction info box
    doc.setFillColor(248, 249, 250);
    doc.roundedRect(110, 52, 80, 35, 3, 3, 'F');

    doc.setFontSize(9);
    doc.setTextColor(...grayColor);
    doc.text("DETAIL TRANSAKSI", 115, 60);

    doc.setFontSize(10);
    doc.setTextColor(...darkColor);
    doc.text(`Tanggal: ${formatDate(transaction.created_at)}`, 115, 70);

    const paymentMethodText = transaction.payment_method === 'cash' ? 'Tunai' :
      transaction.payment_method === 'transfer' ? 'Transfer' :
        transaction.payment_method === 'qris' ? 'QRIS' : 'Debit';
    doc.text(`Metode: ${paymentMethodText}`, 115, 78);

    // Table header
    doc.setFillColor(...primaryColor);
    doc.rect(20, 95, 170, 10, 'F');

    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text("LAYANAN", 25, 102);
    doc.text("HARGA", 165, 102);

    // Table content
    doc.setTextColor(...darkColor);
    doc.setFontSize(11);
    doc.text(transaction.service_name, 25, 115);
    doc.text(formatPrice(transaction.price), 165, 115);

    // Line under table
    doc.setDrawColor(238, 238, 238);
    doc.line(20, 120, 190, 120);

    // Total section
    doc.setFontSize(10);
    doc.setTextColor(...grayColor);
    doc.text("Subtotal", 130, 135);
    doc.setTextColor(...darkColor);
    doc.text(formatPrice(transaction.price), 165, 135);

    doc.setDrawColor(...primaryColor);
    doc.setLineWidth(0.5);
    doc.line(130, 140, 190, 140);

    doc.setFontSize(14);
    doc.setTextColor(...primaryColor);
    doc.text("TOTAL", 130, 150);
    doc.text(formatPrice(transaction.price), 165, 150);

    // Notes if exists
    let footerY = 170;
    if (transaction.notes) {
      doc.setFillColor(248, 249, 250);
      doc.roundedRect(20, 165, 170, 25, 3, 3, 'F');

      doc.setFontSize(9);
      doc.setTextColor(...grayColor);
      doc.text("CATATAN", 25, 173);

      doc.setFontSize(10);
      doc.setTextColor(...darkColor);
      doc.text(transaction.notes, 25, 182);

      footerY = 200;
    }

    // Footer
    doc.setDrawColor(238, 238, 238);
    doc.line(20, footerY, 190, footerY);

    doc.setFontSize(10);
    doc.setTextColor(...grayColor);
    doc.text("Terima kasih atas kunjungan Anda!", 105, footerY + 10, { align: 'center' });
    doc.text("Invoice ini merupakan bukti pembayaran yang sah", 105, footerY + 17, { align: 'center' });
    doc.text(`${clinicName} - ${clinicPhone}`, 105, footerY + 24, { align: 'center' });

    // Save the PDF
    doc.save(`Invoice-${transaction.id.slice(0, 8).toUpperCase()}.pdf`);

    toast({
      title: "PDF Berhasil Diexport",
      description: `Invoice telah disimpan sebagai PDF`,
    });
  };

  // Export PDF versi Thermal 80mm
  const handleExportPDFThermal = (transaction: any) => {
    // Create PDF with 80mm width (approximately 226 points)
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [80, 150] // 80mm width, auto height
    });

    const clinicName = settings?.website_name || "Klinik Sehat Harmoni";
    const clinicAddress = settings?.address || "Jl. Sehat Sejahtera No. 123";
    const clinicPhone = settings?.phone || "+62 812-3456-7890";

    const pageWidth = 80;
    const centerX = pageWidth / 2;
    let y = 8;

    // Header - Clinic name
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(clinicName, centerX, y, { align: 'center' });
    y += 5;

    // Address
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    const addressLines = doc.splitTextToSize(clinicAddress, 70); // Max width 70mm
    doc.text(addressLines, centerX, y, { align: 'center' });
    y += (addressLines.length * 3.5); // Adjust spacing based on lines

    // Phone
    doc.text(`Telp: ${clinicPhone}`, centerX, y, { align: 'center' });
    y += 6;

    // Double line
    doc.setLineWidth(0.5);
    doc.line(5, y, 75, y);
    y += 5;

    // Transaction info
    doc.setFontSize(8);
    doc.text('Tanggal', 5, y);
    doc.text(formatDate(transaction.created_at), 75, y, { align: 'right' });
    y += 4;

    doc.text('No.Trans', 5, y);
    doc.text(transaction.id.slice(0, 8).toUpperCase(), 75, y, { align: 'right' });
    y += 4;

    if (transaction.customer_name) {
      doc.text('Pasien', 5, y);
      doc.text(transaction.customer_name, 75, y, { align: 'right' });
      y += 4;
    }

    if (transaction.customer_phone) {
      doc.text('Telepon', 5, y);
      doc.text(transaction.customer_phone, 75, y, { align: 'right' });
      y += 4;
    }

    // Dashed line
    y += 2;
    doc.setLineDashPattern([1, 1], 0);
    doc.line(5, y, 75, y);
    doc.setLineDashPattern([], 0);
    y += 5;

    // Service
    doc.setFont('helvetica', 'bold');
    doc.text('LAYANAN:', 5, y);
    y += 4;

    doc.setFont('helvetica', 'normal');
    doc.text(transaction.service_name, 5, y);
    doc.text(formatPrice(transaction.price), 75, y, { align: 'right' });
    y += 6;

    // Double line
    doc.setLineWidth(0.5);
    doc.line(5, y, 75, y);
    y += 5;

    // Total
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL', 5, y);
    doc.text(formatPrice(transaction.price), 75, y, { align: 'right' });
    y += 4;

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    const paymentMethodText = transaction.payment_method === 'cash' ? 'Tunai' :
      transaction.payment_method === 'transfer' ? 'Transfer' :
        transaction.payment_method === 'qris' ? 'QRIS' : 'Debit';
    doc.text('Bayar', 5, y);
    doc.text(paymentMethodText, 75, y, { align: 'right' });
    y += 4;

    // Notes if exists
    if (transaction.notes) {
      y += 2;
      doc.setLineDashPattern([1, 1], 0);
      doc.line(5, y, 75, y);
      doc.setLineDashPattern([], 0);
      y += 4;

      doc.setFont('helvetica', 'bold');
      doc.text('Catatan:', 5, y);
      y += 4;
      doc.setFont('helvetica', 'normal');
      doc.text(transaction.notes, 5, y);
      y += 4;
    }

    // Footer
    y += 3;
    doc.setLineWidth(0.5);
    doc.line(5, y, 75, y);
    y += 5;

    doc.setFontSize(8);
    doc.text('Terima kasih', centerX, y, { align: 'center' });
    y += 4;
    doc.text('atas kunjungan Anda', centerX, y, { align: 'center' });
    y += 5;

    doc.text('--------------------------------', centerX, y, { align: 'center' });
    y += 4;

    doc.setFont('helvetica', 'bold');
    doc.text('STRUK INI BUKTI PEMBAYARAN SAH', centerX, y, { align: 'center' });

    // Save the PDF
    doc.save(`Struk-${transaction.id.slice(0, 8).toUpperCase()}.pdf`);

    toast({
      title: "PDF Struk Berhasil Diexport",
      description: `Struk 80mm telah disimpan sebagai PDF`,
    });
  };

  // Export Transaction History to Excel
  const handleExportExcel = async () => {
    setExportLoading(true);
    try {
      let query = supabase
        .from("transactions")
        .select("*")
        .order("created_at", { ascending: false });

      // Apply date filters
      if (dateFrom) {
        query = query.gte("created_at", `${dateFrom}T00:00:00`);
      }
      if (dateTo) {
        query = query.lte("created_at", `${dateTo}T23:59:59`);
      }

      const { data, error } = await query;

      if (error) throw error;

      if (!data || data.length === 0) {
        toast({
          title: "Data Kosong",
          description: "Tidak ada transaksi pada rentang tanggal yang dipilih",
          variant: "destructive",
        });
        return;
      }

      // Prepare data for Excel
      const excelData = data.map((t: any) => ({
        "Tanggal": new Date(t.created_at).toLocaleString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        "Layanan": t.service_name,
        "Pelanggan": t.customer_name || "-",
        "No. Telepon": t.customer_phone || "-",
        "Harga": t.price,
        "Metode Pembayaran": t.payment_method === "cash" ? "Tunai" :
          t.payment_method === "transfer" ? "Transfer" :
            t.payment_method === "qris" ? "QRIS" : "Debit",
        "Catatan": t.notes || "-",
      }));

      // Create workbook and worksheet
      const ws = XLSX.utils.json_to_sheet(excelData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Transaksi");

      // Auto-size columns
      const colWidths = [
        { wch: 20 }, // Tanggal
        { wch: 30 }, // Layanan
        { wch: 20 }, // Pelanggan
        { wch: 15 }, // No. Telepon
        { wch: 15 }, // Harga
        { wch: 18 }, // Metode Pembayaran
        { wch: 30 }, // Catatan
      ];
      ws["!cols"] = colWidths;

      // Generate filename with date range
      const fileName = dateFrom && dateTo
        ? `Transaksi_${dateFrom}_to_${dateTo}.xlsx`
        : dateFrom
          ? `Transaksi_from_${dateFrom}.xlsx`
          : dateTo
            ? `Transaksi_until_${dateTo}.xlsx`
            : `Transaksi_All.xlsx`;

      // Download file
      XLSX.writeFile(wb, fileName);

      toast({
        title: "Export Berhasil",
        description: `${data.length} transaksi telah diexport ke Excel`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setExportLoading(false);
    }
  };

  const totalToday = transactions
    .filter((t) => {
      const today = new Date().toDateString();
      const transDate = new Date(t.created_at).toDateString();
      return today === transDate;
    })
    .reduce((sum, t) => sum + parseFloat(t.price), 0);

  const selectedService = services.find((s) => s.id === formData.service_id);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={user} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container mx-auto px-4">
          <div className="mb-8">
            <h1 className="font-heading font-bold text-4xl mb-2">Sistem Kasir</h1>
            <p className="text-muted-foreground">Kelola transaksi layanan klinik</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pendapatan Hari Ini</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatPrice(totalToday)}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Transaksi Hari Ini</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {transactions.filter((t) => {
                    const today = new Date().toDateString();
                    const transDate = new Date(t.created_at).toDateString();
                    return today === transDate;
                  }).length}
                </div>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="bookings" className="space-y-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="bookings">Data Booking</TabsTrigger>
              <TabsTrigger value="transaction">Transaksi Baru</TabsTrigger>
            </TabsList>

            <TabsContent value="bookings" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Data Booking</CardTitle>
                  <CardDescription>Kelola booking dari customer</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Tanggal</TableHead>
                          <TableHead>Customer</TableHead>
                          <TableHead>Layanan</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-center">Aksi</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {bookings.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center text-muted-foreground">
                              Belum ada data booking
                            </TableCell>
                          </TableRow>
                        ) : (
                          bookings.map((booking) => (
                            <TableRow key={booking.id}>
                              <TableCell>
                                <div className="text-sm">
                                  <p className="font-medium">{formatBookingDate(booking.booking_date)}</p>
                                  <p className="text-muted-foreground">{booking.booking_time}</p>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  <p className="font-medium">{booking.customer_name}</p>
                                  <p className="text-xs text-muted-foreground">{booking.customer_phone}</p>
                                </div>
                              </TableCell>
                              <TableCell className="text-sm">{booking.service_name}</TableCell>
                              <TableCell>{getStatusBadge(booking.status)}</TableCell>
                              <TableCell>
                                <div className="flex gap-2 justify-center">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleEditBooking(booking)}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  {booking.status === "pending" || booking.status === "confirmed" ? (
                                    <Button
                                      size="sm"
                                      onClick={() => handleProcessPayment(booking)}
                                      className="bg-gradient-primary"
                                    >
                                      <CheckCircle2 className="h-4 w-4 mr-1" />
                                      Bayar
                                    </Button>
                                  ) : null}
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="transaction">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Transaksi Baru</CardTitle>
                    <CardDescription>Input transaksi layanan</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="service">Layanan *</Label>
                        <Select
                          value={formData.service_id}
                          onValueChange={(value) => setFormData({ ...formData, service_id: value })}
                          required
                        >
                          <SelectTrigger id="service">
                            <SelectValue placeholder="Pilih layanan" />
                          </SelectTrigger>
                          <SelectContent>
                            {services.map((service) => (
                              <SelectItem key={service.id} value={service.id}>
                                {service.name} - {formatPrice(service.price)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {selectedService && (
                        <div className="p-3 bg-muted rounded-lg">
                          <p className="text-sm font-semibold">Harga: {formatPrice(selectedService.price)}</p>
                          <p className="text-sm text-muted-foreground">Durasi: {selectedService.duration_minutes} menit</p>
                        </div>
                      )}

                      <div className="space-y-2">
                        <Label htmlFor="customer_name">Nama Pasien (opsional)</Label>
                        <Input
                          id="customer_name"
                          type="text"
                          value={formData.customer_name}
                          onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                          placeholder="Nama pasien"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="customer_phone">Nomor Telepon (opsional)</Label>
                        <Input
                          id="customer_phone"
                          type="tel"
                          value={formData.customer_phone}
                          onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                          placeholder="08xx-xxxx-xxxx"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="payment_method">Metode Pembayaran *</Label>
                        <Select
                          value={formData.payment_method}
                          onValueChange={(value) => setFormData({ ...formData, payment_method: value })}
                          required
                        >
                          <SelectTrigger id="payment_method">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="cash">Tunai</SelectItem>
                            <SelectItem value="transfer">Transfer Bank</SelectItem>
                            <SelectItem value="qris">QRIS</SelectItem>
                            <SelectItem value="debit">Kartu Debit</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="notes">Catatan (opsional)</Label>
                        <Textarea
                          id="notes"
                          value={formData.notes}
                          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                          placeholder="Catatan tambahan"
                          rows={3}
                        />
                      </div>

                      <Button type="submit" className="w-full bg-gradient-primary" disabled={loading}>
                        {loading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Memproses...
                          </>
                        ) : (
                          "Simpan Transaksi"
                        )}
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-4">
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle>Riwayat Transaksi</CardTitle>
                          <CardDescription>10 transaksi terakhir</CardDescription>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 pt-2 border-t">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground">Filter:</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            id="dateFrom"
                            type="date"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                            className="w-[140px] h-8 text-sm"
                            placeholder="Dari"
                          />
                          <span className="text-muted-foreground">—</span>
                          <Input
                            id="dateTo"
                            type="date"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                            className="w-[140px] h-8 text-sm"
                            placeholder="Sampai"
                          />
                        </div>
                        <Button
                          onClick={handleExportExcel}
                          disabled={exportLoading}
                          size="sm"
                          className="h-8"
                        >
                          {exportLoading ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          ) : (
                            <FileSpreadsheet className="mr-2 h-4 w-4" />
                          )}
                          Download Excel
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-auto max-h-[600px]">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Tanggal</TableHead>
                            <TableHead>Layanan</TableHead>
                            <TableHead className="text-right">Harga</TableHead>
                            <TableHead className="text-center">Aksi</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {transactions.map((transaction) => (
                            <TableRow key={transaction.id}>
                              <TableCell className="text-sm">
                                {formatDate(transaction.created_at)}
                              </TableCell>
                              <TableCell>
                                <div>
                                  <p className="font-medium text-sm">{transaction.service_name}</p>
                                  {transaction.customer_name && (
                                    <p className="text-xs text-muted-foreground">
                                      {transaction.customer_name}
                                    </p>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="text-right font-semibold text-sm">
                                {formatPrice(transaction.price)}
                              </TableCell>
                              <TableCell className="text-center">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button size="sm" variant="outline">
                                      <Printer className="h-4 w-4 mr-1" />
                                      <span className="sr-only sm:not-sr-only sm:inline">Cetak</span>
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => handlePrintThermal(transaction)}>
                                      <Smartphone className="h-4 w-4 mr-2" />
                                      Print Thermal 80mm
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handlePrintDesktop(transaction)}>
                                      <Monitor className="h-4 w-4 mr-2" />
                                      Print A4 Desktop
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => handleExportPDFThermal(transaction)}>
                                      <FileDown className="h-4 w-4 mr-2" />
                                      Export PDF 80mm
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleExportPDF(transaction)}>
                                      <FileDown className="h-4 w-4 mr-2" />
                                      Export PDF A4
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Booking</DialogTitle>
            <DialogDescription>Ubah detail booking customer</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nama Customer</Label>
              <Input
                value={editFormData.customer_name}
                onChange={(e) => setEditFormData({ ...editFormData, customer_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={editFormData.customer_email}
                onChange={(e) => setEditFormData({ ...editFormData, customer_email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>No. Telepon</Label>
              <Input
                value={editFormData.customer_phone}
                onChange={(e) => setEditFormData({ ...editFormData, customer_phone: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Layanan</Label>
              <Select
                value={editFormData.service_id}
                onValueChange={(value) => setEditFormData({ ...editFormData, service_id: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {services.map((service) => (
                    <SelectItem key={service.id} value={service.id}>
                      {service.name} - {formatPrice(service.price)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Tanggal</Label>
              <Input
                type="date"
                value={editFormData.booking_date}
                onChange={(e) => setEditFormData({ ...editFormData, booking_date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Waktu</Label>
              <Input
                type="time"
                value={editFormData.booking_time}
                onChange={(e) => setEditFormData({ ...editFormData, booking_time: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={editFormData.status}
                onValueChange={(value) => setEditFormData({ ...editFormData, status: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Catatan</Label>
              <Textarea
                value={editFormData.notes}
                onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })}
                rows={3}
              />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleUpdateBooking} disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Simpan
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Proses Pembayaran</DialogTitle>
            <DialogDescription>
              Booking: {selectedBooking?.customer_name} - {selectedBooking?.service_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm font-semibold">Layanan Utama:</p>
              <p className="text-lg">{selectedBooking?.service_name}</p>
              <p className="text-sm text-muted-foreground">
                {formatPrice(services.find(s => s.id === selectedBooking?.service_id)?.price || 0)}
              </p>
            </div>

            <div className="space-y-2">
              <Label>Tambah Layanan (opsional)</Label>
              <Select
                onValueChange={(value) => {
                  if (!paymentFormData.additional_services.includes(value)) {
                    setPaymentFormData({
                      ...paymentFormData,
                      additional_services: [...paymentFormData.additional_services, value],
                    });
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih layanan tambahan" />
                </SelectTrigger>
                <SelectContent>
                  {services
                    .filter(s => s.id !== selectedBooking?.service_id)
                    .map((service) => (
                      <SelectItem key={service.id} value={service.id}>
                        {service.name} - {formatPrice(service.price)}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              {paymentFormData.additional_services.length > 0 && (
                <div className="space-y-2 mt-2">
                  {paymentFormData.additional_services.map((serviceId) => {
                    const service = services.find(s => s.id === serviceId);
                    return (
                      <div key={serviceId} className="flex items-center justify-between p-2 bg-muted rounded">
                        <span className="text-sm">{service?.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm">{formatPrice(service?.price || 0)}</span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setPaymentFormData({
                                ...paymentFormData,
                                additional_services: paymentFormData.additional_services.filter(id => id !== serviceId),
                              });
                            }}
                          >
                            ✕
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Metode Pembayaran</Label>
              <Select
                value={paymentFormData.payment_method}
                onValueChange={(value) => setPaymentFormData({ ...paymentFormData, payment_method: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Tunai</SelectItem>
                  <SelectItem value="transfer">Transfer Bank</SelectItem>
                  <SelectItem value="qris">QRIS</SelectItem>
                  <SelectItem value="debit">Kartu Debit</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Catatan Pembayaran</Label>
              <Textarea
                value={paymentFormData.notes}
                onChange={(e) => setPaymentFormData({ ...paymentFormData, notes: e.target.value })}
                rows={3}
              />
            </div>

            <div className="p-4 bg-primary/10 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-lg">Total Pembayaran:</span>
                <span className="font-bold text-2xl">
                  {formatPrice(
                    (services.find(s => s.id === selectedBooking?.service_id)?.price || 0) +
                    paymentFormData.additional_services.reduce((sum, id) => {
                      return sum + (services.find(s => s.id === id)?.price || 0);
                    }, 0)
                  )}
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setPaymentDialogOpen(false)}>
              Batal
            </Button>
            <Button onClick={handleCompletePayment} disabled={loading} className="bg-gradient-primary">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Proses Pembayaran
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

export default Cashier;
