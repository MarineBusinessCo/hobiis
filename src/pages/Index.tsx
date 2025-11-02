import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import ServiceCard from "@/components/ServiceCard";
import TestimonialSlider from "@/components/TestimonialSlider";
import { Activity, MessageSquare, Droplet, GraduationCap, Brain } from "lucide-react";

const Index = () => {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const services = [
    {
      icon: Activity,
      title: "Acupressure Therapy",
      description: "Terapi pijat titik akupresur membantu melancarkan aliran energi, mengurangi nyeri otot, stres, dan meningkatkan vitalitas tubuh tanpa obat-obatan."
    },
    {
      icon: MessageSquare,
      title: "Konsultasi",
      description: "Dapatkan saran profesional dari terapis kami untuk menemukan jenis terapi yang paling sesuai dengan kebutuhan dan kondisi kesehatan Anda."
    },
    {
      icon: Droplet,
      title: "Bekam",
      description: "Terapi bekam tradisional untuk detoksifikasi tubuh, melancarkan peredaran darah, dan mengatasi pegal serta kelelahan kronis."
    },
    {
      icon: GraduationCap,
      title: "Training / Seminar",
      description: "Program pelatihan dan seminar rutin bagi terapis atau masyarakat umum yang ingin belajar teknik terapi alami secara ilmiah dan praktis."
    },
    {
      icon: Brain,
      title: "Hipnotherapy",
      description: "Membantu mengatasi stres, kecemasan, kebiasaan buruk, serta meningkatkan fokus dan rasa percaya diri melalui terapi pikiran bawah sadar."
    }
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={user} />
      
      <main className="flex-grow pt-16">
        <Hero />

        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="font-heading font-bold text-3xl md:text-4xl text-center mb-4">
              Layanan Kami
            </h2>
            <p className="text-center text-muted-foreground mb-12 max-w-2xl mx-auto">
              Kami menyediakan berbagai terapi alami yang disesuaikan dengan kebutuhan kesehatan Anda
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {services.map((service, index) => (
                <ServiceCard
                  key={index}
                  icon={service.icon}
                  title={service.title}
                  description={service.description}
                />
              ))}
            </div>
          </div>
        </section>

        <TestimonialSlider />
      </main>

      <Footer />
    </div>
  );
};

export default Index;
