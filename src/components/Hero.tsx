import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import heroImage from "@/assets/hero-clinic.jpg";
import { useSettings } from "@/hooks/useSettings";

const Hero = () => {
  const { settings } = useSettings();

  return (
    <section className="relative min-h-[600px] flex items-center justify-center overflow-hidden">
      <div 
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${heroImage})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/80 to-background/60" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-2xl">
          <h1 className="font-heading font-bold text-4xl md:text-5xl lg:text-6xl mb-6 leading-tight">
            Pulihkan Tubuh dan Pikiran Anda dengan{" "}
            <span className="text-primary">Terapi Holistik</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground mb-8">
            {settings?.website_description || "Klinik Sehat Harmoni menyediakan terapi alami seperti akupresur, bekam, hipnoterapi, serta konsultasi dan pelatihan profesional untuk meningkatkan kesehatan menyeluruh Anda."}
          </p>
          <div className="flex flex-wrap gap-4">
            <Button asChild size="lg" className="bg-gradient-primary hover:opacity-90 transition-opacity">
              <Link to="/services">Lihat Layanan Kami</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/contact">Hubungi Kami</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
