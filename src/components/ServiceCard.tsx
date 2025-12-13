import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LucideIcon, Clock } from "lucide-react";

interface ServiceCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  duration?: number | null;
  durationUnit?: string | null;
}

const ServiceCard = ({ icon: Icon, title, description, duration, durationUnit }: ServiceCardProps) => {
  return (
    <Card className="hover:shadow-medium transition-all duration-300 hover:-translate-y-1">
      <CardHeader>
        <div className="w-12 h-12 rounded-lg bg-gradient-primary flex items-center justify-center mb-4">
          <Icon className="w-6 h-6 text-white" />
        </div>
        <CardTitle className="font-heading">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <CardDescription className="text-sm leading-relaxed">
          {description}
        </CardDescription>
        {duration && (
          <div className="flex items-center gap-2 mt-3 text-sm text-muted-foreground">
            <Clock className="w-4 h-4 text-primary" />
            <span>{duration} {durationUnit || 'menit'}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ServiceCard;
