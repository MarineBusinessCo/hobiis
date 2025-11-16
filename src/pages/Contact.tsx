import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, Phone, Mail, Clock, MessageCircle } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";

const Contact = () => {
  const [user, setUser] = useState<any>(null);
  const { settings, loading: settingsLoading } = useSettings();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={user} />

      <main className="flex-grow pt-24 pb-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h1 className="font-heading font-bold text-4xl md:text-5xl mb-4">
              Hubungi Kami
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Kami siap membantu Anda. Hubungi kami untuk konsultasi atau informasi lebih lanjut.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto mb-12">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-primary" />
                  Alamat
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  {settingsLoading ? (
                    "Memuat..."
                  ) : (
                    settings?.address || "Jl. Sehat Sejahtera No. 123, Jakarta Selatan, 12345, Indonesia"
                  )}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Phone className="w-5 h-5 text-primary" />
                  Telepon & WhatsApp
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  {settingsLoading ? (
                    "Memuat..."
                  ) : (
                    <>
                      {settings?.phone || "+62 812-3456-7890"}<br />
                      WhatsApp: {settings?.whatsapp || "+62 812-3456-7890"}<br />
                      <span className="text-sm">Tersedia untuk WhatsApp</span>
                    </>
                  )}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="w-5 h-5 text-primary" />
                  Email
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  {settingsLoading ? (
                    "Memuat..."
                  ) : (
                    settings?.email || "info@sehatharmoni.id"
                  )}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-primary" />
                  Jam Operasional
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  {settingsLoading ? (
                    "Memuat..."
                  ) : settings?.operating_hours && Object.keys(settings.operating_hours).length > 0 ? (
                    Object.entries(settings.operating_hours).map(([day, hours]) => (
                      <span key={day}>{day}: {hours}<br /></span>
                    ))
                  ) : (
                    <>
                      Senin - Jumat: 08.00 - 20.00<br />
                      Sabtu: 09.00 - 17.00<br />
                      Minggu: Tutup
                    </>
                  )}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="max-w-5xl mx-auto">
            <CardHeader>
              <CardTitle>Lokasi Kami</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="aspect-video w-full rounded-lg overflow-hidden">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3966.2!2d106.8!3d-6.2!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNsKwMTInMDAuMCJTIDEwNsKwNDgnMDAuMCJF!5e0!3m2!1sen!2sid!4v1234567890"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Lokasi Klinik Sehat Harmoni"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Contact;
