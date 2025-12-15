import { useEffect } from "react";
import { useSettings } from "./useSettings";

export const useDynamicFavicon = () => {
  const { settings } = useSettings();

  useEffect(() => {
    if (settings?.logo_url) {
      const favicon = document.getElementById("dynamic-favicon") as HTMLLinkElement;
      if (favicon) {
        favicon.href = settings.logo_url;
        favicon.type = "image/png";
      }
    }
  }, [settings?.logo_url]);
};
