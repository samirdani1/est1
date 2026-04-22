import { useEffect, useState } from "react";
import { db } from "../lib/firebase";
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot } from "firebase/firestore";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../contexts/AuthContext";
import { useSettings } from "../contexts/SettingsContext";
import { Send, Trash2, CheckCircle, XCircle, MessageSquareWarning, Clock } from "lucide-react";
import { motion } from "framer-motion";

interface Complaint {
  id: string;
  name: string;
  email: string;
  message: string;
  status: "pending" | "resolved" | "rejected";
  createdAt: string;
  response?: string;
}

export default function Complaints() {
  const { isAdmin, user } = useAuth();
  const { settings } = useSettings();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [name, setName] = useState(user?.displayName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [message, setMessage] = useState("");
  const [response, setResponse] = useState("");
  const [respondingTo, setRespondingTo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "complaints"), (snap) => {
      setComplaints(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Complaint)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    });
    return () => unsub();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await addDoc(collection(db, "complaints"), {
        name, email, message, status: "pending", createdAt: new Date().toISOString(),
      });
      setMessage("");
      alert("Réclamation envoyée avec succès !");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (id: string, status: "resolved" | "rejected") => {
    await updateDoc(doc(db, "complaints", id), { status, response: response || undefined });
    setRespondingTo(null);
    setResponse("");
  };

  const handleDelete = async (id: string) => {
    if (confirm("Supprimer cette réclamation ?")) {
      await deleteDoc(doc(db, "complaints", id));
    }
  };

  const statusColors: Record<string, string> = {
    pending: "bg-amber-100 text-amber-700",
    resolved: "bg-emerald-100 text-emerald-700",
    rejected: "bg-red-100 text-red-700",
  };

  const statusLabels: Record<string, string> = {
    pending: "En attente",
    resolved: "Résolu",
    rejected: "Rejeté",
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <MessageSquareWarning className="h-6 w-6" style={{ color: settings.primaryColor }} />
          <h1 className="text-2xl font-bold text-slate-800">{isAdmin ? "Gestion des Réclamations" : "Soumettre une Réclamation"}</h1>
        </div>

        {!isAdmin && (
          <motion.form
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleSubmit}
            className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 max-w-2xl"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nom</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Message</label>
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" placeholder="Décrivez votre réclamation..." required />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 text-white text-sm font-medium rounded-lg hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <Send className="h-4 w-4" />
              {loading ? "Envoi..." : "Envoyer la réclamation"}
            </button>
          </motion.form>
        )}

        {isAdmin ? (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Étudiant</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Message</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Statut</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 text-sm text-slate-500 whitespace-nowrap">
                      <div className="flex items-center gap-1"><Clock className="h-3 w-3" /> {new Date(c.createdAt).toLocaleDateString("fr-FR")}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-slate-800">{c.name}</div>
                      <div className="text-xs text-slate-400">{c.email}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 max-w-md">
                      <p className="truncate">{c.message}</p>
                      {c.response && <p className="text-xs text-emerald-600 mt-1">Réponse: {c.response}</p>}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${statusColors[c.status]}`}>{statusLabels[c.status]}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {c.status === "pending" && (
                          <>
                            <button onClick={() => setRespondingTo(respondingTo === c.id ? null : c.id)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg" title="Répondre">
                              <Send className="h-4 w-4" />
                            </button>
                            <button onClick={() => handleStatusChange(c.id, "resolved")} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg" title="Résoudre">
                              <CheckCircle className="h-4 w-4" />
                            </button>
                            <button onClick={() => handleStatusChange(c.id, "rejected")} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg" title="Rejeter">
                              <XCircle className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        <button onClick={() => handleDelete(c.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 className="h-4 w-4" /></button>
                      </div>
                      {respondingTo === c.id && (
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            value={response}
                            onChange={(e) => setResponse(e.target.value)}
                            placeholder="Réponse..."
                            className="flex-1 px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                          />
                          <button
                            onClick={() => handleStatusChange(c.id, "resolved")}
                            className="px-3 py-1.5 text-xs text-white rounded-lg"
                            style={{ backgroundColor: settings.primaryColor }}
                          >
                            Envoyer
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {complaints.length === 0 && (
                  <tr><td colSpan={5} className="px-6 py-8 text-center text-sm text-slate-400">Aucune réclamation</td></tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-800">Mes réclamations</h2>
            {complaints.filter((c) => c.email === user?.email).map((c) => (
              <motion.div
                key={c.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white rounded-xl border border-slate-200 p-4"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-400">{new Date(c.createdAt).toLocaleDateString("fr-FR")}</span>
                  <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${statusColors[c.status]}`}>{statusLabels[c.status]}</span>
                </div>
                <p className="text-sm text-slate-700">{c.message}</p>
                {c.response && <p className="text-sm text-emerald-600 mt-2 bg-emerald-50 p-2 rounded-lg">Réponse: {c.response}</p>}
              </motion.div>
            ))}
            {complaints.filter((c) => c.email === user?.email).length === 0 && (
              <p className="text-sm text-slate-400">Vous n'avez soumis aucune réclamation</p>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
