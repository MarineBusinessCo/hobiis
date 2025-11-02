import { Card, CardContent } from "@/components/ui/card";
import { Quote } from "lucide-react";

const testimonials = [
  {
    name: "Ibu Sari",
    text: "Terapi akupresur di Klinik Sehat Harmoni sangat membantu mengurangi nyeri punggung saya. Terapisnya sangat profesional dan ramah.",
    role: "Pasien Acupressure"
  },
  {
    name: "Bapak Andi",
    text: "Saya rutin bekam di sini setiap bulan. Hasilnya luar biasa, badan terasa lebih ringan dan segar.",
    role: "Pasien Bekam"
  },
  {
    name: "Ibu Rina",
    text: "Hipnoterapi membantu saya mengatasi kecemasan berlebih. Sekarang saya lebih percaya diri dan tenang.",
    role: "Pasien Hipnotherapy"
  }
];

const TestimonialSlider = () => {
  return (
    <section className="py-16 bg-muted/30">
      <div className="container mx-auto px-4">
        <h2 className="font-heading font-bold text-3xl md:text-4xl text-center mb-12">
          Testimoni Pasien Kami
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((testimonial, index) => (
            <Card key={index} className="relative">
              <CardContent className="pt-6">
                <Quote className="w-8 h-8 text-primary/20 mb-4" />
                <p className="text-muted-foreground mb-4 italic">
                  "{testimonial.text}"
                </p>
                <div>
                  <p className="font-semibold">{testimonial.name}</p>
                  <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialSlider;
