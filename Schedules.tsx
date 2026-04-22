import { useEffect, useState, useRef } from "react";
import { db, storage } from "../lib/firebase";
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, increment } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../contexts/AuthContext";
import { useSettings } from "../contexts/SettingsContext";
import { Plus, Pencil, Trash2, X, FileText, Download, Eye, Filter } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface Filiere {
  id: string;
  name: string;
}

interface Module {
  id: string;
  name: string;
  filiereId: string;
  semester: string;
}

interface Professor {
  id: string;
  firstName: string;
  lastName: string;
}

interface DocumentItem {
  id: string;
  title: string;
  category: "Cours" | "TD" | "TP";
  filiereId: string;
  moduleId: string;
  professorId: string;
  fileUrl: string;
  storagePath: string;
  fileName: string;
  fileType: string;
  views: number;
  downloads: number;
  createdAt: string;
}

export default function Documents() {
  const { isAdmin } = useAuth();
  const { settings } = useSettings();
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<DocumentItem | null>(null);
  const [filterFiliere, setFilterFiliere] = useState("");
  const [filterSemester, setFilterSemester] = useState("");
  const [filterCategory, setFilterCategory] = useState("");

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<"Cours" | "TD" | "TP">("Cours");
  const [filiereId, setFiliereId] = useState("");
  const [moduleId, setModuleId] = useState("");
  const [professorId, setProfessorId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsub1 = onSnapshot(collection(db, "documents"), (snap) => {
      setDocuments(snap.docs.map((d) => ({ id: d.id, ...d.data() } as DocumentItem)));
    });
    const unsub2 = onSnapshot(collection(db, "filieres"), (snap) => {
      setFilieres(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Filiere)));
    });
    const unsub3 = onSnapshot(collection(db, "modules"), (snap) => {
      setModules(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Module)));
    });
    const unsub4 = onSnapshot(collection(db, "professors"), (snap) => {
      setProfessors(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Professor)));
    });
    return () => { unsub1(); unsub2(); unsub3(); unsub4(); };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file && !editing) return;
    setLoading(true);
    try {
      let fileUrl = editing?.fileUrl || "";
      let storagePath = editing?.storagePath || "";
      let fileName = editing?.fileName || "";
      let fileType = editing?.fileType || "";

      if (file) {
        const path = `documents/${Date.now()}_${file.name}`;
        const storageRef = ref(storage, path);
        await uploadBytes(storageRef, file);
        fileUrl = await getDownloadURL(storageRef);
        storagePath = path;
        fileName = file.name;
        fileType = file.type;
      }

      if (editing) {
        await updateDoc(doc(db, "documents", editing.id), { title, category, filiereId, moduleId, professorId, fileUrl, storagePath, fileName, fileType });
      } else {
        await addDoc(collection(db, "documents"), {
          title, category, filiereId, moduleId, professorId, fileUrl, storagePath, fileName, fileType,
          views: 0, downloads: 0, createdAt: new Date().toISOString(),
        });
      }
      setShowForm(false);
      setEditing(null);
      resetForm();
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setTitle(""); setCategory("Cours"); setFiliereId(""); setModuleId(""); setProfessorId(""); setFile(null);
  };

  const handleDelete = async (docItem: DocumentItem) => {
    if (confirm("Supprimer ce document ?")) {
      if (docItem.storagePath) {
        try {
          const fileRef = ref(storage, docItem.storagePath);
          await deleteObject(fileRef);
        } catch {}
      }
      await deleteDoc(doc(db, "documents", docItem.id));
    }
  };

  const openEdit = (d: DocumentItem) => {
    setEditing(d);
    setTitle(d.title); setCategory(d.category); setFiliereId(d.filiereId); setModuleId(d.moduleId); setProfessorId(d.professorId);
    setShowForm(true);
  };

  const handleDownload = async (d: DocumentItem) => {
    await updateDoc(doc(db, "documents", d.id), { downloads: increment(1) });
    window.open(d.fileUrl, "_blank");
  };

  const handleView = async (d: DocumentItem) => {
    await updateDoc(doc(db, "documents", d.id), { views: increment(1) });
    window.open(d.fileUrl, "_blank");
  };

  const availableModules = modules.filter((m) => m.filiereId === filiereId);

  const filteredDocs = documents.filter((d) => {
    if (filterFiliere && d.filiereId !== filterFiliere) return false;
    if (filterCategory && d.category !== filterCategory) return false;
    if (filterSemester) {
      const mod = modules.find((m) => m.id === d.moduleId);
      if (mod && mod.semester !== filterSemester) return false;
    }
    return true;
  });

  const getFiliereName = (id: string) => filieres.find((f) => f.id === id)?.name || id;
  const getModuleName = (id: string) => modules.find((m) => m.id === id)?.name || id;
  const getProfessorName = (id: string) => {
    const p = professors.find((pr) => pr.id === id);
    return p ? `${p.firstName} ${p.lastName}` : id;
  };

  const categoryColors: Record<string, string> = {
    Cours: "bg-blue-100 text-blue-700",
    TD: "bg-amber-100 text-amber-700",
    TP: "bg-emerald-100 text-emerald-700",
  };

  const getFileIcon = (type: string) => {
    if (type.includes("pdf")) return "PDF";
    if (type.includes("word") || type.includes("document")) return "DOC";
    if (type.includes("excel") || type.includes("sheet")) return "XLS";
    if (type.includes("powerpoint") || type.includes("presentation")) return "PPT";
    return "FILE";
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <FileText className="h-6 w-6" style={{ color: settings.primaryColor }} />
            <h1 className="text-2xl font-bold text-slate-800">Documents</h1>
          </div>
          {isAdmin && (
            <button
              onClick={() => { setShowForm(true); setEditing(null); resetForm(); }}
              className="flex items-center gap-2 px-4 py-2 text-white text-sm font-medium rounded-lg hover:opacity-90"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <Plus className="h-4 w-4" />
              Ajouter un document
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-xl border border-slate-200">
          <Filter className="h-4 w-4 text-slate-400" />
          <select value={filterFiliere} onChange={(e) => setFilterFiliere(e.target.value)} className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
            <option value="">Toutes les filières</option>
            {filieres.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
          <select value={filterSemester} onChange={(e) => setFilterSemester(e.target.value)} className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
            <option value="">Tous les semestres</option>
            {["S1", "S2", "S3", "S4"].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
            <option value="">Toutes les catégories</option>
            {["Cours", "TD", "TP"].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <AnimatePresence>
          {showForm && isAdmin && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleSubmit}
              className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-800">{editing ? "Modifier" : "Nouveau"} Document</h3>
                <button type="button" onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600"><X className="h-4 w-4" /></button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Titre</label>
                  <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" placeholder="Cours de Programmation Web" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Catégorie</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value as any)} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
                    {["Cours", "TD", "TP"].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Filière</label>
                  <select value={filiereId} onChange={(e) => { setFiliereId(e.target.value); setModuleId(""); }} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" required>
                    <option value="">Sélectionner...</option>
                    {filieres.map((f) => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Module</label>
                  <select value={moduleId} onChange={(e) => setModuleId(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" required>
                    <option value="">Sélectionner...</option>
                    {availableModules.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Professeur</label>
                  <select value={professorId} onChange={(e) => setProfessorId(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" required>
                    <option value="">Sélectionner...</option>
                    {professors.map((p) => (
                      <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Fichier {editing && "(laisser vide pour conserver l'actuel)"}</label>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                    required={!editing}
                  />
                  <p className="text-xs text-slate-400 mt-1">Formats acceptés : PDF, Word, Excel, PowerPoint</p>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50">Annuler</button>
                <button type="submit" disabled={loading} className="px-4 py-2 text-sm text-white rounded-lg hover:opacity-90 disabled:opacity-50" style={{ backgroundColor: settings.primaryColor }}>
                  {loading ? "Upload..." : "Enregistrer"}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Fichier</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Titre</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Catégorie</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Filière / Module</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Professeur</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Stats</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDocs.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-600">
                      {getFileIcon(d.fileType)}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-800">{d.title}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${categoryColors[d.category]}`}>{d.category}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    <div>{getFiliereName(d.filiereId)}</div>
                    <div className="text-xs text-slate-400">{getModuleName(d.moduleId)}</div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">{getProfessorName(d.professorId)}</td>
                  <td className="px-6 py-4 text-sm text-slate-500">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {d.views || 0}</span>
                      <span className="flex items-center gap-1"><Download className="h-3 w-3" /> {d.downloads || 0}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => handleView(d)} className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg" title="Voir"><Eye className="h-4 w-4" /></button>
                      <button onClick={() => handleDownload(d)} className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg" title="Télécharger"><Download className="h-4 w-4" /></button>
                      {isAdmin && (
                        <>
                          <button onClick={() => openEdit(d)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"><Pencil className="h-4 w-4" /></button>
                          <button onClick={() => handleDelete(d)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 className="h-4 w-4" /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredDocs.length === 0 && (
                <tr><td colSpan={7} className="px-6 py-8 text-center text-sm text-slate-400">Aucun document trouvé</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
