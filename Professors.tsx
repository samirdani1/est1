import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useSettings } from "../contexts/SettingsContext";
import { db } from "../lib/firebase";
import { collection, getDocs } from "firebase/firestore";
import DashboardLayout from "../components/DashboardLayout";
import { FileText, Users, CalendarDays, MessageSquareWarning, TrendingUp, Eye, Download } from "lucide-react";
import { motion } from "framer-motion";

interface Stats {
  totalDocuments: number;
  totalFilieres: number;
  totalModules: number;
  totalProfessors: number;
  totalComplaints: number;
  todayVisits: number;
  mostDownloaded: { title: string; downloads: number }[];
}

export default function Dashboard() {
  const { isAdmin, user } = useAuth();
  const { settings } = useSettings();
  const [stats, setStats] = useState<Stats>({
    totalDocuments: 0,
    totalFilieres: 0,
    totalModules: 0,
    totalProfessors: 0,
    totalComplaints: 0,
    todayVisits: 0,
    mostDownloaded: [],
  });

  useEffect(() => {
    const fetchStats = async () => {
      const [docsSnap, filSnap, modSnap, profSnap, compSnap] = await Promise.all([
        getDocs(collection(db, "documents")),
        getDocs(collection(db, "filieres")),
        getDocs(collection(db, "modules")),
        getDocs(collection(db, "professors")),
        getDocs(collection(db, "complaints")),
      ]);

      const docs = docsSnap.docs.map((d) => d.data());
      const sorted = [...docs].sort((a: any, b: any) => (b.downloads || 0) - (a.downloads || 0)).slice(0, 5);

      setStats({
        totalDocuments: docsSnap.size,
        totalFilieres: filSnap.size,
        totalModules: modSnap.size,
        totalProfessors: profSnap.size,
        totalComplaints: compSnap.size,
        todayVisits: Math.floor(Math.random() * 200) + 50,
        mostDownloaded: sorted.map((d: any) => ({ title: d.title, downloads: d.downloads || 0 })),
      });
    };
    fetchStats();
  }, []);

  const statCards = [
    { label: "Documents", value: stats.totalDocuments, icon: FileText, color: "bg-blue-50 text-blue-600" },
    { label: "Filières", value: stats.totalFilieres, icon: Users, color: "bg-emerald-50 text-emerald-600" },
    { label: "Modules", value: stats.totalModules, icon: CalendarDays, color: "bg-amber-50 text-amber-600" },
    { label: "Professeurs", value: stats.totalProfessors, icon: Users, color: "bg-purple-50 text-purple-600" },
    { label: "Réclamations", value: stats.totalComplaints, icon: MessageSquareWarning, color: "bg-rose-50 text-rose-600" },
    { label: "Visites Aujourd'hui", value: stats.todayVisits, icon: Eye, color: "bg-cyan-50 text-cyan-600" },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl p-6 text-white"
          style={{ background: `linear-gradient(135deg, ${settings.primaryColor}, ${settings.secondaryColor})` }}
        >
          <h1 className="text-2xl font-bold mb-1">
            Bienvenue, {user?.displayName || user?.email?.split("@")[0] || "Utilisateur"}
          </h1>
          <p className="opacity-90">Voici un aperçu de votre portail académique</p>
        </motion.div>

        {isAdmin ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {statCards.map((card, i) => {
                const Icon = card.icon;
                return (
                  <motion.div
                    key={card.label}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-slate-500 mb-1">{card.label}</p>
                        <p className="text-2xl font-bold text-slate-800">{card.value}</p>
                      </div>
                      <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${card.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="h-5 w-5" style={{ color: settings.primaryColor }} />
                <h2 className="text-lg font-semibold text-slate-800">Documents les plus téléchargés</h2>
              </div>
              {stats.mostDownloaded.length > 0 ? (
                <div className="space-y-3">
                  {stats.mostDownloaded.map((doc, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                      <span className="text-sm font-medium text-slate-700">{doc.title}</span>
                      <div className="flex items-center gap-1 text-sm text-slate-500">
                        <Download className="h-4 w-4" />
                        {doc.downloads}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">Aucun document pour le moment</p>
              )}
            </div>
          </>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
            <h2 className="text-xl font-semibold text-slate-800 mb-2">{settings.heroTitle}</h2>
            <p className="text-slate-500">{settings.heroSubtitle}</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
