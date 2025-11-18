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
import { Loader2, DollarSign, Calendar, Printer, Clock, CheckCircle2, Edit } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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

  const handlePrint = (transaction: any) => {
    const printWindow = window.open('', '', 'width=300,height=600');
    if (!printWindow) return;

    const clinicName = settings?.website_name || "Klinik Sehat Harmoni";
    const clinicAddress = settings?.address || "Jl. Sehat Sejahtera No. 123, Jakarta Selatan";
    const clinicPhone = settings?.phone || "+62 812-3456-7890";

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Struk - ${transaction.service_name}</title>
        <style>
          @media print {
            @page {
              margin: 0;
              size: 80mm 300mm;
              padding: 0;
            }
            body {
              margin: 0;
              padding: 0;
            }
          }
          * {
            box-sizing: border-box;
          }
          html, body {
            margin: 0;
            padding: 0;
            width: 80mm;
          }
          body {
            font-family: 'Courier New', 'Courier', monospace;
            background: white;
            color: #000;
            line-height: 1.05;
            font-size: 16px;
            font-weight: bold;
            padding: 5mm;
          }
          .header {
            text-align: center;
            margin-bottom: 3mm;
            border-bottom: 3px dashed #000;
            padding-bottom: 3mm;
          }
          .header h2 {
            margin: 0 0 2mm 0;
            font-size: 18pt;
            font-weight: 900;
            letter-spacing: 0.5px;
          }
          .header p {
            margin: 1mm 0;
            font-size: 13px;
            line-height: 1.05;
            font-weight: bold;
          }
          .header .logo {
            margin: 0 auto 2mm auto;
          }
          .section {
            margin: 2mm 0;
          }
          .row {
            display: flex;
            justify-content: space-between;
            margin: 2mm 0;
            font-size: 14px;
            font-weight: bold;
          }
          .row.bold {
            font-weight: 900;
            border-bottom: 1px dotted #000;
            padding-bottom: 1mm;
          }
          .row-label {
            text-align: left;
            flex: 1;
          }
          .row-value {
            text-align: right;
            flex: 0 0 auto;
            padding-left: 10px;
            font-weight: 900;
          }
          .section-title {
            font-weight: 900;
            font-size: 14px;
            margin: 2mm 0 1mm 0;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .total-section {
            border-top: 3px dashed #000;
            border-bottom: 3px dashed #000;
            padding: 2mm 0;
            margin: 2mm 0;
          }
          .total-row {
            display: flex;
            justify-content: space-between;
            margin: 2mm 0;
            font-size: 16px;
            font-weight: 900;
          }
          .total-amount {
            font-size: 18pt;
            font-weight: 900;
          }
          .notes-section {
            background: #f5f5f5;
            border: 1px solid #ddd;
            padding: 2mm;
            margin: 2mm 0;
            font-size: 13px;
            line-height: 1.05;
            border-radius: 2px;
            font-weight: bold;
          }
          .notes-title {
            font-weight: 900;
            margin-bottom: 1mm;
            font-size: 13px;
          }
          .footer {
            text-align: center;
            margin-top: 3mm;
            padding-top: 3mm;
            border-top: 3px dashed #000;
            font-size: 13px;
            line-height: 1.05;
            font-weight: bold;
          }
          .footer p {
            margin: 1mm 0;
          }
          .divider {
            border-top: 1px dotted #000;
            margin: 2mm 0;
          }
        </style>
      </head>
      <body>
        <div class="header">
          ${settings?.logo_url ? `<div class="logo"><img src="${settings.logo_url}" alt="Logo" style="width: 50px; height: 50px; object-fit: contain;"></div>` : ''}
          <h2>${clinicName}</h2>
          <p>${clinicAddress}</p>
          <p>Telp: ${clinicPhone}</p>
        </div>

        <div class="section">
          <div class="row">
            <span class="row-label">Tanggal</span>
            <span class="row-value">${formatDate(transaction.created_at)}</span>
          </div>
          <div class="row">
            <span class="row-label">No. Trans</span>
            <span class="row-value">${transaction.id.slice(0, 8).toUpperCase()}</span>
          </div>
          ${transaction.customer_name ? `
          <div class="row">
            <span class="row-label">Pasien</span>
            <span class="row-value">${transaction.customer_name}</span>
          </div>
          ` : ''}
          ${transaction.customer_phone ? `
          <div class="row">
            <span class="row-label">Telepon</span>
            <span class="row-value">${transaction.customer_phone}</span>
          </div>
          ` : ''}
        </div>

        <div class="divider"></div>

        <div class="section">
          <div class="section-title">Layanan</div>
          <div class="row bold">
            <span class="row-label">Deskripsi</span>
            <span class="row-value">Harga</span>
          </div>
          <div class="row">
            <span class="row-label">${transaction.service_name}</span>
            <span class="row-value">${formatPrice(transaction.price)}</span>
          </div>
        </div>

        <div class="total-section">
          <div class="total-row">
            <span>TOTAL BAYAR</span>
            <span class="total-amount">${formatPrice(transaction.price)}</span>
          </div>
          <div class="row">
            <span class="row-label">Metode</span>
            <span class="row-value">${transaction.payment_method === 'cash' ? 'Tunai' :
        transaction.payment_method === 'transfer' ? 'Transfer' :
          transaction.payment_method === 'qris' ? 'QRIS' : 'Debit'}</span>
          </div>
        </div>

        ${transaction.notes ? `
        <div class="notes-section">
          <div class="notes-title">CATATAN:</div>
          <div>${transaction.notes}</div>
        </div>
        ` : ''}

        <div class="footer">
          <p>Terima kasih atas kunjungan Anda</p>
          <p>Semoga lekas sembuh</p>
          <div style="margin: 4mm 0;">════════════════════════</div>
          <p>STRUK INI ADALAH BUKTI PEMBAYARAN SAH</p>
          <p style="font-size: 10px; margin-top: 2mm;">Simpan struk ini untuk keperluan Anda</p>
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.onload = () => {
      // Set print settings
      const printSettings = printWindow.document.defaultView?.print;
      setTimeout(() => {
        printWindow.print();
        printWindow.onafterprint = () => printWindow.close();
      }, 250);
    };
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
                  <CardHeader>
                    <CardTitle>Riwayat Transaksi</CardTitle>
                    <CardDescription>10 transaksi terakhir</CardDescription>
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
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handlePrint(transaction)}
                                >
                                  <Printer className="h-4 w-4" />
                                </Button>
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
