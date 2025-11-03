import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";

const Footer = () => {
  const { settings } = useSettings();

  return (
    <footer className="bg-card border-t border-border mt-20">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              {settings?.logo_url && (
                <img src={settings.logo_url} alt="Logo" className="w-8 h-8 object-contain" />
              )}
              <h3 className="font-heading font-semibold text-lg">
                {settings?.website_name || "Klinik Sehat Harmoni"}
              </h3>
            </div>
            <p className="text-muted-foreground text-sm">
              {settings?.website_description || "Terapi holistik profesional untuk kesehatan tubuh dan pikiran Anda secara alami."}
            </p>
          </div>

          <div>
            <h3 className="font-heading font-semibold text-lg mb-4">Kontak Kami</h3>
            <div className="space-y-3 text-sm">
              {settings?.address && (
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 mt-0.5 text-primary flex-shrink-0" />
                  <span className="text-muted-foreground">{settings.address}</span>
                </div>
              )}
              {settings?.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-primary flex-shrink-0" />
                  <span className="text-muted-foreground">{settings.phone}</span>
                </div>
              )}
              {settings?.email && (
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-primary flex-shrink-0" />
                  <span className="text-muted-foreground">{settings.email}</span>
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 className="font-heading font-semibold text-lg mb-4">Jam Operasional</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 mt-0.5 text-primary flex-shrink-0" />
                <div className="text-muted-foreground">
                  {settings?.operating_hours ? (
                    Object.entries(settings.operating_hours).map(([day, hours]) => (
                      <p key={day} className="capitalize">
                        {day}: {hours}
                      </p>
                    ))
                  ) : (
                    <>
                      <p>Senin - Jumat: 08.00 - 20.00</p>
                      <p>Sabtu: 09.00 - 17.00</p>
                      <p>Minggu: Tutup</p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-border text-center text-sm text-muted-foreground">
          <p>&copy; 2025 {settings?.website_name || "Klinik Sehat Harmoni"}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
