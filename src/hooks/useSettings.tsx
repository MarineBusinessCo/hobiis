import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface Settings {
  id: string;
  website_name: string;
  website_description: string;
  logo_url: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  operating_hours: Record<string, string>;
}

export const useSettings = () => {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("settings")
        .select("*")
        .single();

      if (error) throw error;
      
      if (data) {
        const operatingHours = typeof data.operating_hours === 'object' && data.operating_hours !== null
          ? data.operating_hours as Record<string, string>
          : {};
        
        setSettings({
          ...data,
          operating_hours: operatingHours
        });
      }
    } catch (error) {
      console.error("Error loading settings:", error);
    } finally {
      setLoading(false);
    }
  };

  return { settings, loading, refetch: loadSettings };
};
