import { useSettings } from "../contexts/SettingsContext";

export default function Footer() {
  const { settings } = useSettings();

  return (
    <footer className="bg-white border-t border-slate-200 py-6 px-6">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="text-sm text-slate-500">{settings.footerText}</p>
        {settings.developedBy.visible && (
          <a
            href={settings.developedBy.url}
            className="text-sm font-medium hover:opacity-80 transition-opacity"
            style={{ color: settings.primaryColor }}
          >
            {settings.developedBy.text}
          </a>
        )}
      </div>
    </footer>
  );
}
