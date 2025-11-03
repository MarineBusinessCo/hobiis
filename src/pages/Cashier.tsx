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
import { Loader2, DollarSign, Calendar, Printer } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";

const Cashier = () => {
  const [user, setUser] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { settings } = useSettings();

  const [formData, setFormData] = useState({
    service_id: "",
    customer_name: "",
    customer_phone: "",
    payment_method: "cash",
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      toast({
        title: "Transaksi gagal",
        description: error.message,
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
        <title>Struk - ${transaction.service_name}</title>
        <style>
          @media print {
            @page { margin: 0; size: 80mm auto; }
          }
          body {
            font-family: 'Courier New', monospace;
            width: 80mm;
            margin: 0;
            padding: 10mm;
            font-size: 12px;
            line-height: 1.4;
          }
          .header {
            text-align: center;
            margin-bottom: 10px;
            border-bottom: 2px dashed #000;
            padding-bottom: 10px;
          }
          .header h2 {
            margin: 0;
            font-size: 18px;
          }
          .header p {
            margin: 2px 0;
            font-size: 10px;
          }
          .content {
            margin: 10px 0;
          }
          .row {
            display: flex;
            justify-content: space-between;
            margin: 5px 0;
          }
          .bold {
            font-weight: bold;
          }
          .total {
            border-top: 2px dashed #000;
            border-bottom: 2px dashed #000;
            padding: 10px 0;
            margin: 10px 0;
            font-size: 16px;
            font-weight: bold;
          }
          .footer {
            text-align: center;
            margin-top: 15px;
            font-size: 11px;
            border-top: 2px dashed #000;
            padding-top: 10px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          ${settings?.logo_url ? `<img src="${settings.logo_url}" alt="Logo" style="width: 60px; height: 60px; object-fit: contain; margin: 0 auto 5px;">` : ''}
          <h2>${clinicName}</h2>
          <p>${clinicAddress}</p>
          <p>Telp: ${clinicPhone}</p>
        </div>
        
        <div class="content">
          <div class="row">
            <span>Tanggal:</span>
            <span>${formatDate(transaction.created_at)}</span>
          </div>
          <div class="row">
            <span>No. Trans:</span>
            <span>${transaction.id.slice(0, 8)}</span>
          </div>
          ${transaction.customer_name ? `
          <div class="row">
            <span>Pasien:</span>
            <span>${transaction.customer_name}</span>
          </div>
          ` : ''}
          ${transaction.customer_phone ? `
          <div class="row">
            <span>Telepon:</span>
            <span>${transaction.customer_phone}</span>
          </div>
          ` : ''}
        </div>

        <div class="content">
          <div class="row bold">
            <span>Layanan</span>
            <span>Harga</span>
          </div>
          <div class="row">
            <span>${transaction.service_name}</span>
            <span>${formatPrice(transaction.price)}</span>
          </div>
        </div>

        <div class="total">
          <div class="row">
            <span>TOTAL</span>
            <span>${formatPrice(transaction.price)}</span>
          </div>
          <div class="row">
            <span>Pembayaran</span>
            <span>${transaction.payment_method === 'cash' ? 'Tunai' : 
                     transaction.payment_method === 'transfer' ? 'Transfer' :
                     transaction.payment_method === 'qris' ? 'QRIS' : 'Debit'}</span>
          </div>
        </div>

        ${transaction.notes ? `
        <div class="content">
          <div class="bold">Catatan:</div>
          <div>${transaction.notes}</div>
        </div>
        ` : ''}

        <div class="footer">
          <p>Terima kasih atas kunjungan Anda</p>
          <p>Semoga lekas sembuh</p>
          <p>*** STRUK INI ADALAH BUKTI PEMBAYARAN SAH ***</p>
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.print();
      printWindow.onafterprint = () => printWindow.close();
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
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Cashier;
