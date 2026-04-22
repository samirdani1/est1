import { useState, useRef } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useSettings } from "../contexts/SettingsContext";
import { User, LogOut, Camera, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Navbar() {
  const { user, logout, updateUserProfile } = useAuth();
  const { settings } = useSettings();
  const [showProfile, setShowProfile] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState(false);
  const [photoUrl, setPhotoUrl] = useState(user?.photoURL || "");
  const fileRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpdate = async () => {
    if (photoUrl.trim()) {
      await updateUserProfile(user?.displayName || "", photoUrl.trim());
      setEditingPhoto(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const result = ev.target?.result as string;
        setPhotoUrl(result);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <nav className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-40">
      <div className="flex items-center gap-3">
        {settings.logoUrl ? (
          <img src={settings.logoUrl} alt="Logo" className="h-8 object-contain" />
        ) : (
          <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: settings.primaryColor }}>
            <span className="text-white font-bold text-sm">E</span>
          </div>
        )}
        <span className="font-semibold text-slate-800 hidden sm:block">{settings.siteName}</span>
      </div>

      <div className="flex items-center gap-4">
        <span className="text-sm text-slate-600 hidden md:block">
          Bienvenue, <span className="font-medium">{user?.displayName || user?.email?.split("@")[0] || "Utilisateur"}</span>
        </span>
        <div className="relative">
          <button
            onClick={() => setShowProfile(!showProfile)}
            className="flex items-center gap-2 hover:bg-slate-50 rounded-full pr-3 pl-1 py-1 transition-colors"
          >
            {user?.photoURL ? (
              <img src={user.photoURL} alt="Profile" className="h-8 w-8 rounded-full object-cover border border-slate-200" />
            ) : (
              <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center">
                <User className="h-4 w-4 text-slate-500" />
              </div>
            )}
          </button>

          <AnimatePresence>
            {showProfile && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 5 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 5 }}
                className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden"
              >
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-slate-800">Profil</h3>
                    <button onClick={() => setShowProfile(false)} className="text-slate-400 hover:text-slate-600">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3 mb-4">
                    {user?.photoURL ? (
                      <img src={user.photoURL} alt="Profile" className="h-12 w-12 rounded-full object-cover" />
                    ) : (
                      <div className="h-12 w-12 rounded-full bg-slate-200 flex items-center justify-center">
                        <User className="h-6 w-6 text-slate-500" />
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-slate-800">{user?.displayName || "Utilisateur"}</p>
                      <p className="text-xs text-slate-500">{user?.email}</p>
                    </div>
                  </div>

                  {editingPhoto ? (
                    <div className="space-y-2 mb-3">
                      <input
                        type="text"
                        value={photoUrl}
                        onChange={(e) => setPhotoUrl(e.target.value)}
                        placeholder="URL de la photo"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                      />
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <button
                        onClick={() => fileRef.current?.click()}
                        className="w-full flex items-center justify-center gap-2 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50"
                      >
                        <Camera className="h-4 w-4" />
                        Choisir un fichier
                      </button>
                      <div className="flex gap-2">
                        <button
                          onClick={handlePhotoUpdate}
                          className="flex-1 py-2 text-sm text-white rounded-lg"
                          style={{ backgroundColor: settings.primaryColor }}
                        >
                          Enregistrer
                        </button>
                        <button
                          onClick={() => setEditingPhoto(false)}
                          className="flex-1 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50"
                        >
                          Annuler
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setEditingPhoto(true)}
                      className="w-full flex items-center justify-center gap-2 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 mb-3"
                    >
                      <Camera className="h-4 w-4" />
                      Changer la photo
                    </button>
                  )}

                  <button
                    onClick={async () => { await logout(); window.location.href = "/login"; }}
                    className="w-full flex items-center justify-center gap-2 py-2 text-sm text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Déconnexion
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </nav>
  );
}
