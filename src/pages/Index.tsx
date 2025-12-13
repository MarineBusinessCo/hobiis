import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import ServiceCard from "@/components/ServiceCard";
import TestimonialSlider from "@/components/TestimonialSlider";
import { Sparkles } from "lucide-react";

interface Service {
  id: string;
  name: string;
  description: string | null;
  price: number;
  duration_minutes: number | null;
  duration_unit: string | null;
  is_active: boolean | null;
  show_on_home: boolean | null;
}

const Index = () => {
  const [user, setUser] = useState<any>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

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
    fetchServices();
  }, []);

  const fetchServices = async () => {
    const { data, error } = await supabase
      .from("services")
      .select("*")
      .eq("is_active", true)
      .eq("show_on_home", true)
      .order("name");

    if (!error && data) {
      setServices(data);
    }
    setLoading(false);
  };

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
            {loading ? (
              <div className="text-center text-muted-foreground">Memuat layanan...</div>
            ) : services.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {services.map((service) => (
                  <ServiceCard
                    key={service.id}
                    icon={Sparkles}
                    title={service.name}
                    description={service.description || ""}
                    duration={service.duration_minutes}
                    durationUnit={service.duration_unit}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center text-muted-foreground">Belum ada layanan yang tersedia</div>
            )}
          </div>
        </section>

        <TestimonialSlider />
      </main>

      <Footer />
    </div>
  );
};

export default Index;