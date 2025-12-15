import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Settings as SettingsIcon, Upload, X, Mail, Send, CheckCircle } from "lucide-react";

const Settings = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [sendingTestEmail, setSendingTestEmail] = useState(false);
  const [testEmailAddress, setTestEmailAddress] = useState("");
  const [user, setUser] = useState<any>(null);
  const [settingsId, setSettingsId] = useState<string>("");
  const [logoPreview, setLogoPreview] = useState<string>("");
  
  const [formData, setFormData] = useState({
    website_name: "",
    website_description: "",
    address: "",
    phone: "",
    email: "",
    operating_hours: {
      senin: "08:00-17:00",
      selasa: "08:00-17:00",
      rabu: "08:00-17:00",
      kamis: "08:00-17:00",
      jumat: "08:00-17:00",
      sabtu: "08:00-14:00",
      minggu: "Tutup"
    }
  });

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/login");
      return;
    }
    setUser(session.user);
    loadSettings();
  };

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("settings")
        .select("*")
        .single();

      if (error) throw error;

      if (data) {
        setSettingsId(data.id);
        
        const operatingHours = typeof data.operating_hours === 'object' && data.operating_hours !== null
          ? data.operating_hours as Record<string, string>
          : {};
        
        setFormData({
          website_name: data.website_name || "",
          website_description: data.website_description || "",
          address: data.address || "",
          phone: data.phone || "",
          email: data.email || "",
          operating_hours: {
            senin: operatingHours.senin || "08:00-17:00",
            selasa: operatingHours.selasa || "08:00-17:00",
            rabu: operatingHours.rabu || "08:00-17:00",
            kamis: operatingHours.kamis || "08:00-17:00",
            jumat: operatingHours.jumat || "08:00-17:00",
            sabtu: operatingHours.sabtu || "08:00-14:00",
            minggu: operatingHours.minggu || "Tutup"
          }
        });
        
        if (data.logo_url) {
          setLogoPreview(data.logo_url);
        }
      }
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const { error } = await supabase
        .from("settings")
        .update({
          website_name: formData.website_name,
          website_description: formData.website_description,
          address: formData.address,
          phone: formData.phone,
          email: formData.email,
          operating_hours: formData.operating_hours
        })
        .eq("id", settingsId);

      if (error) throw error;

      toast({
        title: "Berhasil",
        description: "Pengaturan berhasil disimpan",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleOperatingHoursChange = (day: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      operating_hours: {
        ...prev.operating_hours,
        [day]: value
      }
    }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Error",
        description: "Hanya file gambar yang diperbolehkan",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "Error",
        description: "Ukuran file maksimal 2MB",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);

    try {
      // Delete old logo if exists
      if (logoPreview) {
        const oldPath = logoPreview.split('/').pop();
        if (oldPath) {
          await supabase.storage.from('logos').remove([oldPath]);
        }
      }

      // Upload new logo
      const fileExt = file.name.split('.').pop();
      const fileName = `logo-${Date.now()}.${fileExt}`;
      const { error: uploadError, data } = await supabase.storage
        .from('logos')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('logos')
        .getPublicUrl(fileName);

      // Update settings with new logo URL
      const { error: updateError } = await supabase
        .from('settings')
        .update({ logo_url: publicUrl })
        .eq('id', settingsId);

      if (updateError) throw updateError;

      setLogoPreview(publicUrl);
      toast({
        title: "Berhasil",
        description: "Logo berhasil diupload",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveLogo = async () => {
    if (!logoPreview) return;

    try {
      // Delete from storage
      const fileName = logoPreview.split('/').pop();
      if (fileName) {
        await supabase.storage.from('logos').remove([fileName]);
      }

      // Update settings
      const { error } = await supabase
        .from('settings')
        .update({ logo_url: null })
        .eq('id', settingsId);

      if (error) throw error;

      setLogoPreview("");
      toast({
        title: "Berhasil",
        description: "Logo berhasil dihapus",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleSendTestEmail = async () => {
    if (!testEmailAddress) {
      toast({
        title: "Error",
        description: "Masukkan alamat email tujuan",
        variant: "destructive",
      });
      return;
    }

    setSendingTestEmail(true);

    try {
      const { data, error } = await supabase.functions.invoke('send-test-email', {
        body: { to_email: testEmailAddress }
      });

      if (error) throw error;

      if (data?.error) {
        throw new Error(data.error);
      }

      toast({
        title: "Berhasil",
        description: "Email test berhasil dikirim!",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Gagal mengirim email test",
        variant: "destructive",
      });
    } finally {
      setSendingTestEmail(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />
      <main className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <SettingsIcon className="w-8 h-8 text-primary" />
            <h1 className="text-3xl font-heading font-bold">Pengaturan Website</h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Logo Website</CardTitle>
                <CardDescription>Upload logo untuk ditampilkan di website</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {logoPreview ? (
                  <div className="flex items-center gap-4">
                    <img
                      src={logoPreview}
                      alt="Logo"
                      className="w-32 h-32 object-contain border rounded-lg"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={handleRemoveLogo}
                    >
                      <X className="w-4 h-4 mr-2" />
                      Hapus Logo
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="logo">Upload Logo</Label>
                    <Input
                      id="logo"
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      disabled={uploading}
                    />
                    <p className="text-sm text-muted-foreground">
                      Format: JPG, PNG, GIF. Maksimal 2MB
                    </p>
                    {uploading && (
                      <div className="flex items-center gap-2 text-sm">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Mengupload...
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Informasi Umum</CardTitle>
                <CardDescription>Konfigurasi informasi dasar website</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="website_name">Nama Website</Label>
                  <Input
                    id="website_name"
                    value={formData.website_name}
                    onChange={(e) => setFormData({ ...formData, website_name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="website_description">Deskripsi</Label>
                  <Textarea
                    id="website_description"
                    value={formData.website_description}
                    onChange={(e) => setFormData({ ...formData, website_description: e.target.value })}
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Alamat</Label>
                  <Textarea
                    id="address"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    rows={2}
                  />
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Telepon</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Jam Operasional</CardTitle>
                <CardDescription>Atur jam buka klinik untuk setiap hari</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {Object.entries(formData.operating_hours).map(([day, hours]) => (
                  <div key={day} className="grid grid-cols-2 gap-4 items-center">
                    <Label className="capitalize">{day}</Label>
                    <Input
                      value={hours as string}
                      onChange={(e) => handleOperatingHoursChange(day, e.target.value)}
                      placeholder="08:00-17:00 atau Tutup"
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="w-5 h-5" />
                  Pengaturan SMTP Email
                </CardTitle>
                <CardDescription>Konfigurasi server email untuk notifikasi</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-muted/50 p-4 rounded-lg space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="font-medium">SMTP Server sudah dikonfigurasi</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Konfigurasi SMTP disimpan dengan aman di server. Gunakan tombol test di bawah untuk memastikan email dapat terkirim.
                  </p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="test_email">Test Email</Label>
                  <div className="flex gap-2">
                    <Input
                      id="test_email"
                      type="email"
                      placeholder="Masukkan email tujuan untuk test"
                      value={testEmailAddress}
                      onChange={(e) => setTestEmailAddress(e.target.value)}
                    />
                    <Button 
                      type="button"
                      onClick={handleSendTestEmail}
                      disabled={sendingTestEmail}
                      variant="outline"
                    >
                      {sendingTestEmail ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Mengirim...
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-2" />
                          Kirim Test
                        </>
                      )}
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Kirim email test untuk memastikan konfigurasi SMTP bekerja dengan benar
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving} className="bg-gradient-primary">
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  "Simpan Pengaturan"
                )}
              </Button>
            </div>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Settings;