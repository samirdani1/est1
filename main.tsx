import React, { createContext, useContext, useEffect, useState } from "react";
import { doc, setDoc, onSnapshot } from "firebase/firestore";
import { db } from "../lib/firebase";

interface SiteSettings {
  siteName: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  secondaryColor: string;
  heroTitle: string;
  heroSubtitle: string;
  footerText: string;
  footerLinks: { label: string; url: string }[];
  developedBy: { text: string; url: string; visible: boolean };
  adminEmail: string;
  adminCode: string;
}

const defaultSettings: SiteSettings = {
  siteName: "ESTM Portal",
  logoUrl: "",
  faviconUrl: "",
  primaryColor: "#1e40af",
  secondaryColor: "#3b82f6",
  heroTitle: "Bienvenue sur le Portail Académique ESTM",
  heroSubtitle: "Accédez à vos cours, emplois du temps et documents en un clic",
  footerText: "© 2026 ESTM. Tous droits réservés.",
  footerLinks: [
    { label: "Accueil", url: "#" },
    { label: "Contact", url: "#" },
  ],
  developedBy: { text: "Développé par ESTM IT", url: "#", visible: true },
  adminEmail: "admin@edu.umi.ac.ma",
  adminCode: "ESTM2026",
};

const SettingsContext = createContext<{
  settings: SiteSettings;
  loading: boolean;
  updateSettings: (s: Partial<SiteSettings>) => Promise<void>;
}>({
  settings: defaultSettings,
  loading: true,
  updateSettings: async () => {},
});

export const useSettings = () => useContext(SettingsContext);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, "site_settings", "global"),
      (snap) => {
        if (snap.exists()) {
          setSettings({ ...defaultSettings, ...snap.data() } as SiteSettings);
        } else {
          setDoc(doc(db, "site_settings", "global"), defaultSettings);
        }
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--primary", settings.primaryColor);
    root.style.setProperty("--secondary", settings.secondaryColor);
  }, [settings.primaryColor, settings.secondaryColor]);

  const updateSettings = async (partial: Partial<SiteSettings>) => {
    const ref = doc(db, "site_settings", "global");
    await setDoc(ref, { ...settings, ...partial }, { merge: true });
  };

  return (
    <SettingsContext.Provider value={{ settings, loading, updateSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}
