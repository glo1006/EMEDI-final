import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, useParams, useNavigate } from 'react-router-dom';
import { 
  Home, 
  User, 
  ClipboardList, 
  FileText, 
  Files, 
  Plus, 
  Search,
  Menu,
  X,
  ChevronRight,
  LogOut,
  UserCircle,
  Loader2,
  UserPlus,
  Database,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { collection, query, onSnapshot, orderBy, doc, getDoc, serverTimestamp, setDoc, writeBatch, getDocFromServer, addDoc } from 'firebase/firestore';
import { db, auth, OperationType, handleFirestoreError } from './lib/firebase';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const PRELOADED_PATIENTS = [
  { firstName: "Mariana", lastName: "López García", curp: "LOGM010315MJCPRNA4", dob: "2001-03-15", gender: "Mujer", phoneNumber: "3312456789", email: "mariana.lopez01@gmail.com", address: "Av. Vallarta 245, Guadalajara, Jalisco", bloodType: "O+", allergies: ["Penicilina"] },
  { firstName: "Carlos", lastName: "Hernández Ruiz", curp: "HERC990821HJCRZL7", dob: "1999-08-21", gender: "Hombre", phoneNumber: "3325678912", email: "carlos.hdz99@hotmail.com", address: "Calle Morelos 118, Zapopan, Jalisco", bloodType: "A-", allergies: [] },
  { firstName: "Fernanda", lastName: "Castillo Méndez", curp: "CAMF041110MJCSNRA2", dob: "2004-11-10", gender: "Mujer", phoneNumber: "3337894561", email: "fernanda.cm04@gmail.com", address: "Av. Patria 560, Guadalajara, Jalisco", bloodType: "B+", allergies: ["Polen"] },
  { firstName: "Diego", lastName: "Ramírez Torres", curp: "RATD980502HJCMRGA5", dob: "1998-05-02", gender: "Hombre", phoneNumber: "3316782345", email: "diego.ramirez98@yahoo.com", address: "Calle Juárez 980, Tlaquepaque, Jalisco", bloodType: "AB+", allergies: ["Mariscos"] },
  { firstName: "Sofía", lastName: "Navarro Pérez", curp: "NAPS030726MJCVRFA1", dob: "2003-07-26", gender: "Mujer", phoneNumber: "3321459876", email: "sofia.navarro03@gmail.com", address: "Av. México 742, Guadalajara, Jalisco", bloodType: "A+", allergies: ["Lactosa"] },
  { firstName: "Andrés", lastName: "Molina Castro", curp: "MOCA950914HJCLSNB8", dob: "1995-09-14", gender: "Hombre", phoneNumber: "3334567812", email: "andres.molina95@hotmail.com", address: "Calle Hidalgo 330, Zapopan, Jalisco", bloodType: "O-", allergies: [] },
  { firstName: "Valeria", lastName: "Ortega Silva", curp: "OESV021201MJCRTL3", dob: "2002-12-01", gender: "Mujer", phoneNumber: "3319876543", email: "valeria.ortega02@gmail.com", address: "Av. Chapultepec 421, Guadalajara, Jalisco", bloodType: "B-", allergies: ["Nueces"] },
  { firstName: "Javier", lastName: "Flores Medina", curp: "FOMJ970430HJCLDRA6", dob: "1997-04-30", gender: "Hombre", phoneNumber: "3328765431", email: "javier.flores97@yahoo.com", address: "Calle Independencia 155, Tonalá, Jalisco", bloodType: "AB-", allergies: ["Polvo"] },
  { firstName: "Natalia", lastName: "Cruz Herrera", curp: "CUHN000617MJCRRTA9", dob: "2000-06-17", gender: "Mujer", phoneNumber: "3332145678", email: "natalia.cruz00@gmail.com", address: "Av. Revolución 845, Guadalajara, Jalisco", bloodType: "O+", allergies: ["Picadura de abeja"] },
  { firstName: "Ricardo", lastName: "Vega Salazar", curp: "VESR960923HJCGLCD2", dob: "1996-09-23", gender: "Hombre", phoneNumber: "3314567890", email: "ricardo.vega96@hotmail.com", address: "Calle Colón 287, Zapopan, Jalisco", bloodType: "A+", allergies: ["Gluten"] },
];

// --- Types ---
interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  curp: string;
  dob: string;
  gender: string;
  phoneNumber: string;
  email: string;
  address: string;
  bloodType: string;
  allergies: string[];
  history?: string[];
  medications?: string[];
  documents?: any[];
}

interface Note {
  id: string;
  content: string;
  doctorName: string;
  date: any;
  type: string;
}

// --- Firebase Context ---
const FirebaseContext = React.createContext<{ ready: boolean; seeding: boolean; loadingState?: string }>({ ready: false, seeding: false });

function useFirebase() {
  return React.useContext(FirebaseContext);
}

// --- Layout Component ---
function Layout({ children }: { children: React.ReactNode }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const { id } = useParams();

  const navItems = [
    { name: 'Inicio', path: '/', icon: Home },
    { name: 'Nuevo Paciente', path: '/nuevo-paciente', icon: UserPlus },
  ];

  if (id) {
    navItems.push(
      { name: 'Datos Personales', path: `/paciente/${id}/datos`, icon: User },
      { name: 'Historial Clínico', path: `/paciente/${id}/historial`, icon: ClipboardList },
      { name: 'Notas de Consultas', path: `/paciente/${id}/consultas`, icon: FileText },
      { name: 'Documentos', path: `/paciente/${id}/documentos`, icon: Files },
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans flex flex-col">
      {/* Header */}
      <header className="bg-[#1a3a5a] text-white sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <span className="text-2xl font-bold tracking-tighter">EMEDI</span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex space-x-8">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "text-sm font-medium transition-colors hover:text-blue-200 py-5",
                  location.pathname === item.path ? "text-blue-300 border-b-2 border-blue-300" : "text-white/80"
                )}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          <div className="flex items-center space-x-4">
            <div className="hidden sm:flex items-center space-x-2 text-sm bg-white/10 px-3 py-1 rounded-full">
              <UserCircle size={16} />
              <span>Dr. García</span>
            </div>
            <button className="md:hidden" onClick={() => setIsMenuOpen(!isMenuOpen)}>
              {isMenuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-[#1a3a5a] text-white border-t border-white/10 overflow-hidden"
          >
            <nav className="flex flex-col p-4 space-y-4">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center space-x-3 text-lg font-medium p-2 hover:bg-white/10 rounded-lg"
                >
                  <item.icon size={20} />
                  <span>{item.name}</span>
                </Link>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content */}
      <main className="flex-grow max-w-7xl mx-auto px-4 py-8 w-full">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t py-8 bg-white">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center text-sm text-gray-500">
          <p>&copy; {new Date().getFullYear()} EMEDI - Tarjetón Médico Virtual</p>
          <div className="flex space-x-4 mt-4 md:mt-0">
            <Link to="#" className="hover:underline">Privacidad</Link>
            <Link to="#" className="hover:underline">Términos</Link>
            <Link to="#" className="hover:underline">Soporte</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

// --- Home Page ---
function HomePage() {
  const [searchCode, setSearchCode] = useState("");
  const [seeding, setSeeding] = useState(false);
  const navigate = useNavigate();
  
  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (searchCode.trim()) {
      navigate(`/paciente/${searchCode.trim().toUpperCase()}`);
    }
  };

  const seedDatabase = async () => {
    if (!db) {
      alert("Firebase no está configurado. Por favor acepta los términos de Firebase en el panel de configuración.");
      return;
    }
    setSeeding(true);
    try {
      const batch = writeBatch(db);
      for (const patient of PRELOADED_PATIENTS) {
        const docRef = doc(db, 'patients', patient.curp);
        batch.set(docRef, {
          ...patient,
          createdAt: serverTimestamp()
        }, { merge: true });
      }
      await batch.commit();
      alert("Base de datos inicializada con éxito.");
    } catch (err) {
      console.error(err);
      alert("Error al inicializar la base de datos.");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <section className="text-center py-16 relative overflow-hidden bg-gradient-to-br from-[#1a3a5a] to-[#2a5a8a] rounded-3xl text-white shadow-xl">
        <div className="relative z-10 px-4">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-6xl font-black mb-4 tracking-tighter"
          >
            EMEDI
          </motion.h1>
          <p className="text-xl opacity-90 font-medium">
            Tarjetón Médico Virtual Inteligente
          </p>
          
          <div className="mt-8 max-w-xl mx-auto flex flex-col items-center">
            <form onSubmit={handleSearch} className="w-full relative group">
              <input 
                type="text"
                placeholder="Buscar paciente por CURP..."
                className="w-full bg-white/20 backdrop-blur-xl border border-white/30 rounded-2xl px-6 py-4 outline-none focus:ring-4 focus:ring-white/20 transition-all text-white placeholder-white/60 font-bold"
                value={searchCode}
                onChange={e => setSearchCode(e.target.value)}
              />
              <button type="submit" className="absolute right-4 top-4 opacity-60 hover:opacity-100 transition-opacity">
                <Search />
              </button>
            </form>
            
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link 
                to="/nuevo-paciente" 
                className="bg-white text-[#1a3a5a] px-8 py-3 rounded-2xl font-black text-lg hover:bg-blue-50 transition-all shadow-xl active:scale-95 flex items-center gap-2"
              >
                <UserPlus size={24} />
                Agregar Nuevo Paciente
              </Link>
              
              <button 
                onClick={seedDatabase}
                disabled={seeding || !db}
                className="bg-blue-400/20 text-white border border-white/30 px-8 py-3 rounded-2xl font-bold text-lg hover:bg-white/10 transition-all active:scale-95 flex items-center gap-2 disabled:opacity-50"
              >
                <Database size={24} />
                {seeding ? "Cargando..." : "Inicializar Base de Datos"}
              </button>
            </div>
          </div>
        </div>
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-blue-400 opacity-20 rounded-full blur-[100px]"></div>
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-96 h-96 bg-indigo-500 opacity-20 rounded-full blur-[100px]"></div>
      </section>

      <div className="bg-white p-12 rounded-[2.5rem] shadow-xl border border-gray-100 flex flex-col md:flex-row items-center gap-8">
        <div className="flex-grow space-y-6 text-center md:text-left">
          <h2 className="text-3xl font-black text-[#1a3a5a]">Bienvenido al Portal Médico</h2>
          <p className="text-gray-500 max-w-2xl font-medium">
            Busque a un paciente por su CURP para acceder a su expediente clínico completo, 
            o registre a un nuevo paciente en el sistema.
          </p>
        </div>
        
        <div className={cn(
          "flex items-center gap-4 p-6 rounded-3xl border shadow-inner transition-all",
          db ? "bg-green-50 border-green-100 text-green-700" : "bg-red-50 border-red-100 text-red-700"
        )}>
          {db ? (
            <>
              <div className="p-3 bg-green-500 text-white rounded-2xl shadow-lg shadow-green-200">
                <CheckCircle2 size={32} />
              </div>
              <div>
                <p className="font-black leading-tight uppercase text-xs tracking-widest opacity-60">Estado del Sistema</p>
                <p className="text-xl font-black tracking-tight">Base de Datos Conectada</p>
              </div>
            </>
          ) : (
            <>
              <div className="p-3 bg-red-500 text-white rounded-2xl shadow-lg shadow-red-200">
                <AlertCircle size={32} />
              </div>
              <div>
                <p className="font-black leading-tight uppercase text-xs tracking-widest opacity-60">Estado del Sistema</p>
                <p className="text-xl font-black tracking-tight">Persistence Desactivada</p>
                <p className="text-[10px] font-bold opacity-60">Por favor configura Firebase para guardar cambios.</p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function NewPatient() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Partial<Patient>>({
    firstName: "",
    lastName: "",
    curp: "",
    dob: "",
    gender: "Masculino",
    phoneNumber: "",
    email: "",
    address: "",
    bloodType: "O+",
    allergies: []
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.curp || !formData.firstName) {
      alert("Por favor complete los campos obligatorios (Nombre y CURP)");
      return;
    }

    if (!db) {
      alert("La persistencia está desactivada. Por favor configura Firebase para guardar este paciente permanentemente.");
      navigate(`/paciente/${formData.curp}/datos`);
      return;
    }

    setLoading(true);
    try {
      const docRef = doc(db, 'patients', formData.curp);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const confirmOverwrite = window.confirm("Ya existe un paciente con esta CURP. ¿Deseas sobrescribir los datos?");
        if (!confirmOverwrite) {
          setLoading(false);
          return;
        }
      }

      await setDoc(docRef, {
        ...formData,
        curp: formData.curp?.toUpperCase().trim(),
        createdAt: serverTimestamp(),
        history: formData.history || [],
        documents: formData.documents || []
      });
      
      alert("Paciente registrado con éxito.");
      navigate(`/paciente/${formData.curp?.toUpperCase().trim()}`);
    } catch (err) {
      console.error(err);
      handleFirestoreError(err, OperationType.WRITE, `patients/${formData.curp}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-[2.5rem] p-10 shadow-xl border border-gray-100 max-w-4xl mx-auto"
    >
      <h2 className="text-4xl font-black tracking-tight mb-10 flex items-center gap-4 text-[#1a3a5a]">
        <div className="p-3 bg-blue-50 rounded-2xl"><UserPlus /></div>
        Registro de Nuevo Paciente
      </h2>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
        <div className="space-y-6">
          <label className="block">
            <span className="text-xs font-bold text-gray-400 uppercase">Nombre(s) *</span>
            <input 
              required
              type="text" 
              className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
              value={formData.firstName}
              onChange={e => setFormData({...formData, firstName: e.target.value})}
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-gray-400 uppercase">Apellidos *</span>
            <input 
              required
              type="text" 
              className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
              value={formData.lastName}
              onChange={e => setFormData({...formData, lastName: e.target.value})}
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-gray-400 uppercase">CURP *</span>
            <input 
              required
              type="text" 
              className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none uppercase font-mono"
              value={formData.curp}
              onChange={e => setFormData({...formData, curp: e.target.value.toUpperCase().trim()})}
              placeholder="Ej: LOGM010315..."
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-gray-400 uppercase">Fecha de Nacimiento</span>
            <input 
              type="date" 
              className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
              value={formData.dob}
              onChange={e => setFormData({...formData, dob: e.target.value})}
            />
          </label>
        </div>

        <div className="space-y-6">
          <label className="block">
            <span className="text-xs font-bold text-gray-400 uppercase">Género</span>
            <select 
              className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
              value={formData.gender}
              onChange={e => setFormData({...formData, gender: e.target.value})}
            >
              <option value="Masculino">Masculino</option>
              <option value="Femenino">Femenino</option>
              <option value="Otro">Otro</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-bold text-gray-400 uppercase">Teléfono</span>
            <input 
              type="text" 
              className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
              value={formData.phoneNumber}
              onChange={e => setFormData({...formData, phoneNumber: e.target.value})}
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-gray-400 uppercase">Correo Electrónico</span>
            <input 
              type="email" 
              className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
              value={formData.email}
              onChange={e => setFormData({...formData, email: e.target.value})}
            />
          </label>
        </div>

        <label className="block md:col-span-2">
          <span className="text-xs font-bold text-gray-400 uppercase">Dirección</span>
          <textarea 
            className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
            rows={2}
            value={formData.address}
            onChange={e => setFormData({...formData, address: e.target.value})}
          />
        </label>

        <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-gray-100 pt-8 mt-4">
          <label className="block">
            <span className="text-xs font-bold text-gray-400 uppercase">Tipo de Sangre</span>
            <select 
              className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
              value={formData.bloodType}
              onChange={e => setFormData({...formData, bloodType: e.target.value})}
            >
              <option value="O+">O+</option>
              <option value="O-">O-</option>
              <option value="A+">A+</option>
              <option value="A-">A-</option>
              <option value="B+">B+</option>
              <option value="B-">B-</option>
              <option value="AB+">AB+</option>
              <option value="AB-">AB-</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-bold text-gray-400 uppercase">Alergias (separadas por comas)</span>
            <input 
              type="text" 
              placeholder="Ej: Penicilina, Nueces..."
              className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
              value={formData.allergies?.join(", ") || ""}
              onChange={e => setFormData({...formData, allergies: e.target.value.split(",").map(s => s.trim()).filter(s => s !== "")})}
            />
          </label>
        </div>

        <div className="md:col-span-2 flex justify-end gap-4 mt-8">
          <button 
            type="button"
            onClick={() => navigate("/")}
            className="bg-gray-200 text-gray-700 px-8 py-3 rounded-2xl font-bold hover:bg-gray-300 transition-colors"
          >
            Cancelar
          </button>
          <button 
            type="submit"
            disabled={loading}
            className="bg-blue-600 text-white px-10 py-3 rounded-2xl font-black text-lg hover:bg-blue-700 transition-all shadow-xl flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="animate-spin" /> : <Plus />}
            Crear Expediente
          </button>
        </div>
      </form>
    </motion.div>
  );
}

// --- Shared Components ---
function DataField({ label, value }: { label: string, value: string }) {
  return (
    <div className="border-b border-gray-100 pb-3">
      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-lg font-semibold text-gray-800">{value}</p>
    </div>
  );
}

// --- Patient Dashboard ---
function PatientDashboard() {
  const { id } = useParams();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const { ready, seeding, loadingState } = useFirebase();

  useEffect(() => {
    // Safety timeout to prevent infinite loading if something hangs
    const safetyTimeout = setTimeout(() => {
      if (loading) {
        console.warn("Patient dashboard loading timed out, forcing display.");
        setLoading(false);
      }
    }, 15000);

    if (!id || !ready || seeding) return;
    
    const fetchPatient = async () => {
      if (!db) {
        setLoading(false);
        return;
      }

      try {
        const docRef = doc(db, 'patients', id);
        // Use getDocFromServer to ensure we are seeing the latest data and detect network issues
        const docSnap = await getDocFromServer(docRef);
        if (docSnap.exists()) {
          setPatient({ id: docSnap.id, ...docSnap.data() } as Patient);
        } else {
          setPatient(null);
        }
      } catch (err) {
        console.error("Fetch error:", err);
      } finally {
        setLoading(false);
        clearTimeout(safetyTimeout);
      }
    };
    fetchPatient();

    return () => clearTimeout(safetyTimeout);
  }, [id, ready, seeding]);

  if (!ready || seeding || loading) return (
    <div className="flex flex-col items-center justify-center py-20 space-y-4">
      <Loader2 className="animate-spin text-blue-600" size={48} />
      <p className="text-gray-500 font-bold animate-pulse">
        {!ready ? "Conectando con la base de datos..." : (loadingState || "Sincronizando información...")}
      </p>
    </div>
  );

  if (!patient && id) {
    return (
      <div className="text-center py-20 bg-white rounded-[2.5rem] shadow-xl border border-gray-100 max-w-2xl mx-auto space-y-6">
        <div className="w-24 h-24 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
          <Search size={48} />
        </div>
        <h2 className="text-3xl font-black text-[#1a3a5a]">Paciente no encontrado</h2>
        <p className="text-gray-500 font-medium px-10">
          No existe ningún expediente registrado con la CURP: <span className="font-mono text-red-600 font-bold">{id}</span>
        </p>
        <div className="flex justify-center gap-4">
          <Link to="/" className="text-sm font-bold text-gray-500 hover:text-[#1a3a5a]">Volver al Inicio</Link>
          <Link to="/nuevo-paciente" className="text-sm font-bold text-blue-600 hover:underline">Registrar Nuevo Paciente</Link>
        </div>
      </div>
    );
  }

  const sections = [
    { 
      title: "Datos Personales", 
      id: "personal", 
      path: `/paciente/${id}/datos`, 
      img: "https://images.unsplash.com/photo-1576091160550-217359f4ecf8?q=80&w=800&auto=format&fit=crop", 
      description: "Información de contacto y datos básicos del paciente."
    },
    { 
      title: "Historial Clínico", 
      id: "clinical", 
      path: `/paciente/${id}/historial`, 
      img: "https://images.unsplash.com/photo-1505751172876-fa1923c5c528?q=80&w=800&auto=format&fit=crop", 
      description: "Alergias, enfermedades crónicas y antecedentes."
    },
    { 
      title: "Notas de Consultas", 
      id: "notes", 
      path: `/paciente/${id}/consultas`, 
      img: "https://images.unsplash.com/photo-1454165833767-027ffcb58c17?q=80&w=800&auto=format&fit=crop", 
      description: "Registro de visitas previas y planes de tratamiento."
    },
    { 
      title: "Documentos", 
      id: "docs", 
      path: `/paciente/${id}/documentos`, 
      img: "https://images.unsplash.com/photo-1586769852836-bc069f19e1b6?q=80&w=800&auto=format&fit=crop", 
      description: "Estudios de laboratorio, recetas e imágenes."
    },
  ];

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row justify-between items-center bg-white p-8 rounded-[2.5rem] shadow-lg border border-gray-100">
        <div>
          <h1 className="text-4xl font-black text-[#1a3a5a] tracking-tight">Expediente del Paciente</h1>
          <p className="text-gray-500 font-medium mt-1">CURP: <span className="font-mono text-blue-600 font-bold">{id}</span></p>
        </div>
        <div className="mt-4 md:mt-0 flex gap-4">
          <Link to="/" className="text-sm font-bold text-gray-500 hover:text-[#1a3a5a] transition-colors">Volver al Inicio</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {sections.map((section, idx) => (
          <motion.div
            key={section.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.1 }}
          >
            <Link 
              to={section.path}
              className="group relative h-72 block overflow-hidden rounded-[2.5rem] shadow-lg transition-all hover:shadow-2xl hover:-translate-y-2 border border-gray-100"
            >
              <img 
                src={section.img} 
                alt={section.title} 
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent flex flex-col justify-end p-8">
                <h3 className="text-white text-3xl font-black mb-1">{section.title}</h3>
                <p className="text-white/70 text-sm mb-6 max-w-xs font-medium">{section.description}</p>
                <div className="inline-flex items-center gap-2 text-white font-black tracking-tight group-hover:gap-4 transition-all">
                  Gestionar Sección <ChevronRight size={20} />
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// --- Functional Pages ---

function PersonalData() {
  const { id: patientId } = useParams();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<Partial<Patient>>({});
  const { ready, seeding } = useFirebase();

  useEffect(() => {
    if (!patientId || !ready || seeding) return;

    const fetchPatient = async () => {
      if (!db) {
        setLoading(false);
        return;
      }
      try {
        const docRef = doc(db, 'patients', patientId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data() as Patient;
          setPatient({ id: docSnap.id, ...data });
          setFormData(data);
        } else {
          setPatient(null);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchPatient();
  }, [patientId, ready, seeding]);

  const handleSave = async () => {
    if (!db) {
      setPatient(prev => prev ? { ...prev, ...formData } : null);
      setIsEditing(false);
      return;
    }

    try {
      setLoading(true);
      const docRef = doc(db, 'patients', patientId);
      await setDoc(docRef, formData, { merge: true });
      setPatient(prev => prev ? { ...prev, ...formData } : null);
      setIsEditing(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `patients/${patientId}`);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-blue-600" size={48} /></div>;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <Link to={`/paciente/${patientId}`} className="inline-flex items-center gap-2 text-blue-600 font-bold hover:underline mb-4">
        &larr; Volver al Panel
      </Link>
      <div className="bg-white rounded-[2.5rem] p-10 shadow-xl border border-gray-100 max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-10">
        <h2 className="text-4xl font-black tracking-tight flex items-center gap-4 text-[#1a3a5a]">
          <div className="p-3 bg-blue-50 rounded-2xl"><User /></div>
          Datos Personales
        </h2>
        <div className="flex gap-2">
          {!isEditing ? (
            <button 
              onClick={() => setIsEditing(true)}
              className="bg-blue-600 text-white px-6 py-2 rounded-full text-sm font-bold hover:bg-blue-700 transition-colors"
            >
              Editar Información
            </button>
          ) : (
            <>
              <button 
                onClick={() => setIsEditing(false)}
                className="bg-gray-200 text-gray-700 px-6 py-2 rounded-full text-sm font-bold hover:bg-gray-300 transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={handleSave}
                className="bg-green-600 text-white px-6 py-2 rounded-full text-sm font-bold hover:bg-green-700 transition-colors"
              >
                Guardar
              </button>
            </>
          )}
        </div>
      </div>

      {!isEditing ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="space-y-6">
            <DataField label="Nombre" value={patient?.firstName || ""} />
            <DataField label="Apellidos" value={patient?.lastName || ""} />
            <DataField label="CURP" value={patient?.curp || ""} />
            <DataField label="Fecha de Nacimiento" value={patient?.dob || ""} />
          </div>
          <div className="space-y-6">
            <DataField label="Género" value={patient?.gender || ""} />
            <DataField label="Teléfono" value={patient?.phoneNumber || ""} />
            <DataField label="Correo Electrónico" value={patient?.email || ""} />
            <DataField label="Dirección" value={patient?.address || ""} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <label className="block">
              <span className="text-xs font-bold text-gray-400 uppercase">Nombre</span>
              <input 
                type="text" 
                className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.firstName || ""}
                onChange={e => setFormData({...formData, firstName: e.target.value})}
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-gray-400 uppercase">Apellidos</span>
              <input 
                type="text" 
                className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.lastName || ""}
                onChange={e => setFormData({...formData, lastName: e.target.value})}
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-gray-400 uppercase">CURP</span>
              <input 
                type="text" 
                className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.curp || ""}
                onChange={e => setFormData({...formData, curp: e.target.value})}
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-gray-400 uppercase">Fecha de Nacimiento</span>
              <input 
                type="date" 
                className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.dob || ""}
                onChange={e => setFormData({...formData, dob: e.target.value})}
              />
            </label>
          </div>
          <div className="space-y-4">
            <label className="block">
              <span className="text-xs font-bold text-gray-400 uppercase">Género</span>
              <select 
                className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.gender || ""}
                onChange={e => setFormData({...formData, gender: e.target.value})}
              >
                <option value="Masculino">Masculino</option>
                <option value="Femenino">Femenino</option>
                <option value="Otro">Otro</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-bold text-gray-400 uppercase">Teléfono</span>
              <input 
                type="text" 
                className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.phoneNumber || ""}
                onChange={e => setFormData({...formData, phoneNumber: e.target.value})}
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-gray-400 uppercase">Correo Electrónico</span>
              <input 
                type="email" 
                className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.email || ""}
                onChange={e => setFormData({...formData, email: e.target.value})}
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-gray-400 uppercase">Dirección</span>
              <textarea 
                className="w-full mt-1 p-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.address || ""}
                onChange={e => setFormData({...formData, address: e.target.value})}
              />
            </label>
          </div>
        </div>
      )}
      </div>
    </motion.div>
  );
}

function ClinicalHistory() {
  const { id: patientId } = useParams();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [historyItems, setHistoryItems] = useState<string[]>([]);
  const [medications, setMedications] = useState<string[]>([]);
  const [newItem, setNewItem] = useState("");
  const [newMed, setNewMed] = useState("");
  const { ready, seeding, loadingState } = useFirebase();

  useEffect(() => {
    if (!patientId || !ready || seeding) return;
    
    const fetchHistory = async () => {
      if (!db) {
        setLoading(false);
        return;
      }
      try {
        const docRef = doc(db, 'patients', patientId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data() as Patient;
          setPatient(data);
          setHistoryItems(data.history || []);
          setMedications(data.medications || []);
        } else {
          setPatient(null);
          setHistoryItems([]);
          setMedications([]);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [patientId, ready, seeding]);

  const handleUpdateField = async (field: keyof Patient, value: any) => {
    if (!db) {
      setPatient(prev => prev ? { ...prev, [field]: value } : null);
      return;
    }
    try {
      const docRef = doc(db, 'patients', patientId);
      await setDoc(docRef, { [field]: value }, { merge: true });
      setPatient(prev => prev ? { ...prev, [field]: value } : null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `patients/${patientId}`);
    }
  };

  const addItem = async () => {
    if (!newItem.trim()) return;
    const updated = [...historyItems, newItem];
    if (db) {
      try {
        const docRef = doc(db, 'patients', patientId);
        await setDoc(docRef, { history: updated }, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `patients/${patientId}`);
        return;
      }
    }
    setHistoryItems(updated);
    setNewItem("");
  };

  const addMedication = async () => {
    if (!newMed.trim()) return;
    const updated = [...medications, newMed];
    if (db) {
      try {
        const docRef = doc(db, 'patients', patientId);
        await setDoc(docRef, { medications: updated }, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `patients/${patientId}`);
        return;
      }
    }
    setMedications(updated);
    setNewMed("");
  };

  if (!ready || seeding || loading) return (
    <div className="flex flex-col items-center justify-center py-20 space-y-4">
      <Loader2 className="animate-spin text-blue-600" size={48} />
      <p className="text-gray-500 font-bold animate-pulse">
        {!ready ? "Conectando con la base de datos..." : (loadingState || "Sincronizando información...")}
      </p>
    </div>
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <Link to={`/paciente/${patientId}`} className="inline-flex items-center gap-2 text-blue-600 font-bold hover:underline mb-4">
        &larr; Volver al Panel
      </Link>
      <div className="bg-white rounded-[2.5rem] p-10 shadow-xl border border-gray-100 max-w-4xl mx-auto"
      >
        <div className="flex justify-between items-center mb-10">
        <h2 className="text-4xl font-black tracking-tight flex items-center gap-4 text-[#1a3a5a]">
          <div className="p-3 bg-blue-50 rounded-2xl"><ClipboardList /></div>
          Historial Clínico
        </h2>
        <button 
          onClick={() => setIsEditing(!isEditing)}
          className="bg-blue-600 text-white px-6 py-2 rounded-full text-sm font-bold hover:bg-blue-700 transition-colors"
        >
          {isEditing ? 'Finalizar Edición' : 'Editar Historial'}
        </button>
      </div>
      
      <div className="space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-red-50 p-6 rounded-3xl border border-red-100 shadow-sm">
            <h3 className="text-red-800 text-xs font-bold uppercase tracking-widest mb-2">Tipo de Sangre</h3>
            {isEditing ? (
              <select 
                className="text-2xl font-black text-red-600 bg-transparent outline-none border-b border-red-200"
                value={patient?.bloodType || ""}
                onChange={e => handleUpdateField('bloodType', e.target.value)}
              >
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </select>
            ) : (
              <p className="text-4xl font-black text-red-600">{patient?.bloodType || "N/A"}</p>
            )}
          </div>
          <div className="bg-amber-50 p-6 rounded-3xl border border-amber-100 shadow-sm">
            <h3 className="text-amber-800 text-xs font-bold uppercase tracking-widest mb-2">Alergias</h3>
            {isEditing ? (
              <input 
                type="text"
                className="text-lg font-bold text-amber-700 bg-transparent outline-none border-b border-amber-200 w-full"
                value={patient?.allergies?.join(", ") || ""}
                placeholder="Separadas por comas"
                onChange={e => handleUpdateField('allergies', e.target.value.split(",").map(s => s.trim()))}
              />
            ) : (
              <p className="text-xl font-bold text-amber-700">{patient?.allergies?.join(", ") || "Ninguna"}</p>
            )}
          </div>
          <div className="bg-indigo-50 p-6 rounded-3xl border border-indigo-100 shadow-sm">
            <h3 className="text-indigo-800 text-xs font-bold uppercase tracking-widest mb-2">IMC</h3>
            <p className="text-xl font-bold text-indigo-700">23.7 (Normal)</p>
          </div>
        </div>

        <section className="bg-gray-50 p-8 rounded-[2rem] border border-gray-100">
          <h3 className="text-xl font-black mb-6 text-gray-800 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-blue-500 rounded-full inline-block"></span>
            Antecedentes Patológicos
          </h3>
          <ul className="space-y-4">
            {historyItems.map((item, i) => (
              <li key={i} className="flex items-start gap-3 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                <ChevronRight className="text-blue-500 shrink-0 mt-0.5" size={18} />
                <span className="text-gray-700 font-medium">{item}</span>
              </li>
            ))}
            {isEditing && (
              <div className="flex gap-2">
                <input 
                  type="text" 
                  className="flex-grow p-4 rounded-2xl border border-gray-200 outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Agregar nuevo antecedente..."
                  value={newItem}
                  onChange={e => setNewItem(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && addItem()}
                />
                <button 
                  onClick={addItem}
                  className="bg-blue-600 text-white p-4 rounded-2xl hover:bg-blue-700"
                >
                  <Plus />
                </button>
              </div>
            )}
          </ul>
        </section>

        <section className="bg-gray-50 p-8 rounded-[2rem] border border-gray-100">
          <h3 className="text-xl font-black mb-6 text-gray-800 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-blue-500 rounded-full inline-block"></span>
            Medicamentos Permanentes
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {medications.map((med, i) => (
              <div key={i} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex justify-between items-center group">
                <div>
                  <p className="font-bold text-lg text-[#1a3a5a]">{med}</p>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Tratamiento Activo</p>
                </div>
                <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all">
                  <CheckCircle2 size={16} />
                </div>
              </div>
            ))}
            {isEditing && (
              <div className="col-span-1 sm:col-span-2 flex gap-2">
                <input 
                  type="text" 
                  className="flex-grow p-4 rounded-2xl border border-gray-200 outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Agregar medicamento..."
                  value={newMed}
                  onChange={e => setNewMed(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && addMedication()}
                />
                <button 
                  onClick={addMedication}
                  className="bg-blue-600 text-white p-4 rounded-2xl hover:bg-blue-700"
                >
                  <Plus />
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
      </div>
    </motion.div>
  );
}

function Consultations() {
  const { id: patientId } = useParams();
  const [notes, setNotes] = useState<Note[]>([]);
  const [newNote, setNewNote] = useState("");
  const [loading, setLoading] = useState(true);
  const { ready, seeding, loadingState } = useFirebase();

  useEffect(() => {
    // Safety timeout
    const safetyTimeout = setTimeout(() => {
      if (loading) setLoading(false);
    }, 15000);

    if (!patientId || !ready || seeding) return;
    
    if (!db) {
      setLoading(false);
      clearTimeout(safetyTimeout);
      return;
    }

    const notesRef = collection(db, 'patients', patientId, 'notes');
    const q = query(notesRef, orderBy('date', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Note[];
      setNotes(notesData);
      setLoading(false);
      clearTimeout(safetyTimeout);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `patients/${patientId}/notes`);
      setLoading(false);
      clearTimeout(safetyTimeout);
    });

    return () => {
      unsubscribe();
      clearTimeout(safetyTimeout);
    };
  }, [patientId, ready, seeding]);

  const handleAddNote = async () => {
    if (!newNote.trim() || !db) return;

    try {
      const notesRef = collection(db, 'patients', patientId, 'notes');
      await addDoc(notesRef, {
        content: newNote,
        doctorName: "Dr. García",
        date: serverTimestamp(),
        type: "General"
      });
      setNewNote("");
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `patients/${patientId}/notes`);
    }
  };

  if (!ready || seeding || loading) return (
    <div className="flex flex-col items-center justify-center py-20 space-y-4">
      <Loader2 className="animate-spin text-blue-600" size={48} />
      <p className="text-gray-500 font-bold animate-pulse">
        {!ready ? "Conectando con la base de datos..." : "Sincronizando información..."}
      </p>
    </div>
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <Link to={`/paciente/${patientId}`} className="inline-flex items-center gap-2 text-blue-600 font-bold hover:underline mb-4">
        &larr; Volver al Panel
      </Link>
      <div className="bg-white rounded-[2.5rem] p-10 shadow-xl border border-gray-100 max-w-4xl mx-auto"
      >
        <h2 className="text-4xl font-black tracking-tight mb-10 flex items-center gap-4 text-[#1a3a5a]">
          <div className="p-3 bg-blue-50 rounded-2xl"><FileText /></div>
          Notas de Consultas
        </h2>

      <div className="mb-12 p-8 bg-blue-600 rounded-[2rem] shadow-2xl relative overflow-hidden group">
        <div className="relative z-10">
          <h3 className="text-xl font-bold mb-4 text-white">Registrar Consulta Actual</h3>
          <textarea 
            className="w-full p-6 rounded-2xl border-none focus:ring-4 focus:ring-white/20 outline-none transition-all bg-white/10 backdrop-blur-md text-white placeholder-white/50 text-lg"
            rows={5}
            placeholder="Diagnóstico, tratamiento y observaciones..."
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
          />
          <div className="mt-6 flex justify-end">
            <button 
              onClick={handleAddNote}
              disabled={!newNote.trim()}
              className="group flex items-center gap-3 bg-white text-blue-600 px-8 py-3 rounded-2xl font-black text-lg hover:bg-gray-100 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xl active:scale-95"
            >
              <Plus size={24} className="group-hover:rotate-90 transition-transform" />
              Guardar Consulta
            </button>
          </div>
        </div>
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-white/10 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-1000"></div>
      </div>

      <div className="space-y-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-2xl font-black text-gray-800">Historial de Visitas</h3>
          <span className="text-sm font-bold text-gray-400 bg-gray-100 px-3 py-1 rounded-full">{notes.length} Notas</span>
        </div>

        {notes.length === 0 && (
          <div className="text-center py-20 bg-gray-50 rounded-[2rem] border-2 border-dashed border-gray-200">
            <FileText className="mx-auto text-gray-300 mb-4" size={48} />
            <p className="text-gray-500 font-bold">No hay registros previos para este paciente.</p>
          </div>
        )}

        <div className="space-y-6">
          {notes.map((note) => (
            <motion.div 
              layout
              key={note.id} 
              className="p-8 border border-gray-100 rounded-[2rem] hover:border-blue-200 hover:shadow-xl transition-all bg-white relative overflow-hidden group"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center font-black text-gray-500">
                    {note.doctorName.charAt(4)}
                  </div>
                  <div>
                    <p className="font-black text-xl text-gray-800">{note.doctorName}</p>
                    <p className="text-xs font-bold text-blue-500 uppercase tracking-widest">
                      {note.date?.toDate ? note.date.toDate().toLocaleDateString('es-MX', { dateStyle: 'medium' }) : 'Reciente'}
                    </p>
                  </div>
                </div>
                <span className="bg-gray-100 text-gray-600 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest group-hover:bg-[#1a3a5a] group-hover:text-white transition-colors">
                  {note.type}
                </span>
              </div>
              <p className="text-gray-600 leading-relaxed text-lg font-medium whitespace-pre-wrap">{note.content}</p>
            </motion.div>
          ))}
        </div>
      </div>
      </div>
    </motion.div>
  );
}

function Documents() {
  const { id: patientId } = useParams();
  const [docsList, setDocsList] = useState<{title: string, date: string, type: string}[]>([]);
  const [loading, setLoading] = useState(true);
  const { ready, seeding, loadingState } = useFirebase();

  useEffect(() => {
    // Safety timeout
    const safetyTimeout = setTimeout(() => {
      if (loading) setLoading(false);
    }, 15000);

    if (!patientId || !ready || seeding) return;
    
    const fetchDocs = async () => {
      try {
        if (!db) {
          setLoading(false);
          return;
        }
        const docRef = doc(db, 'patients', patientId);
        const docSnap = await getDocFromServer(docRef);
        if (docSnap.exists()) {
          setDocsList(docSnap.data().documents || []);
        } else {
          setDocsList([]);
        }
      } catch (err) {
        console.error("Docs fetch error:", err);
      } finally {
        setLoading(false);
        clearTimeout(safetyTimeout);
      }
    };
    fetchDocs();

    return () => clearTimeout(safetyTimeout);
  }, [patientId, ready, seeding]);

  const [selectedDoc, setSelectedDoc] = useState<any>(null);

  const addDocEntry = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onloadend = async () => {
      const dataUrl = reader.result as string;
      const newDoc = { 
        title: file.name, 
        date: new Date().toLocaleDateString('es-MX', { dateStyle: 'medium' }), 
        type: file.type.split('/')[1]?.toUpperCase() || "DOC",
        url: dataUrl
      };
      
      const updated = [...docsList, newDoc];
      if (db && patientId) {
        try {
          const docRef = doc(db, 'patients', patientId);
          await setDoc(docRef, { documents: updated }, { merge: true });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `patients/${patientId}`);
        }
      }
      setDocsList(updated);
    };
    reader.readAsDataURL(file);
  };

  const isImage = (type: string) => ['JPG', 'JPEG', 'PNG', 'WEBP', 'GIF'].includes(type.toUpperCase());

  if (!ready || seeding || loading) return (
    <div className="flex flex-col items-center justify-center py-20 space-y-4">
      <Loader2 className="animate-spin text-blue-600" size={48} />
      <p className="text-gray-500 font-bold animate-pulse">
        {!ready ? "Conectando con la base de datos..." : (loadingState || "Sincronizando información...")}
      </p>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <Link to={`/paciente/${patientId}`} className="inline-flex items-center gap-2 text-blue-600 font-bold hover:underline mb-4">
        &larr; Volver al Panel
      </Link>
      <div className="bg-white rounded-[2.5rem] p-10 shadow-xl border border-gray-100 max-w-4xl mx-auto">
        <h2 className="text-4xl font-black tracking-tight mb-10 flex items-center gap-4 text-[#1a3a5a]">
          <div className="p-3 bg-blue-50 rounded-2xl"><Files /></div>
          Documentos Generales
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {docsList.map((d, i) => (
            <div key={i}>
              <DocumentCard 
                title={d.title} 
                date={d.date} 
                type={d.type} 
                url={(d as any).url}
                onClick={() => setSelectedDoc(d)}
              />
            </div>
          ))}
          <label className="h-48 flex flex-col items-center justify-center p-8 border-4 border-dashed border-gray-100 rounded-[2rem] hover:border-blue-300 hover:bg-blue-50/50 transition-all group scale-100 hover:scale-[1.02] active:scale-95 cursor-pointer">
            <input type="file" className="hidden" accept="image/*" onChange={addDocEntry} />
            <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Plus className="text-blue-600 group-hover:text-white transition-colors" size={32} />
            </div>
            <span className="text-sm font-black text-gray-400 group-hover:text-blue-600 uppercase tracking-widest text-center">Subir Documento</span>
          </label>
        </div>
      </div>

      <AnimatePresence>
        {selectedDoc && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1a3a5a]/90 backdrop-blur-md"
            onClick={() => setSelectedDoc(null)}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white w-full max-w-4xl rounded-[3rem] overflow-hidden shadow-2xl relative"
              onClick={e => e.stopPropagation()}
            >
              <button 
                onClick={() => setSelectedDoc(null)}
                className="absolute top-6 right-6 w-12 h-12 bg-white/80 backdrop-blur-md rounded-full shadow-lg flex items-center justify-center text-gray-900 hover:bg-red-500 hover:text-white transition-all z-10"
              >
                <X size={24} />
              </button>
              
              <div className="p-8 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                <div>
                  <h3 className="text-2xl font-black text-[#1a3a5a] mb-1">{selectedDoc.title}</h3>
                  <p className="text-sm font-bold text-gray-400 uppercase tracking-tighter">{selectedDoc.date} • {selectedDoc.type}</p>
                </div>
              </div>
              
              <div className="p-10 flex items-center justify-center bg-white min-h-[400px] max-h-[80vh] overflow-auto">
                {(selectedDoc as any).url && isImage(selectedDoc.type) ? (
                  <img src={(selectedDoc as any).url} alt={selectedDoc.title} className="max-w-full h-auto rounded-xl shadow-lg" />
                ) : (
                  <div className="flex flex-col items-center text-gray-400 text-center">
                    <FileText size={120} className="mb-6 opacity-20" />
                    <p className="font-bold text-xl">Vista previa no disponible</p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function DocumentCard({ title, date, type, url, onClick }: { title: string; date: string; type: string; url?: string; onClick: () => void }) {
  const isImage = (type: string) => ['JPG', 'JPEG', 'PNG', 'WEBP', 'GIF'].includes(type.toUpperCase());

  return (
    <div 
      onClick={onClick}
      className="h-48 p-8 border border-gray-100 rounded-[2rem] hover:shadow-2xl hover:-translate-y-2 transition-all cursor-pointer group bg-white flex flex-col justify-between overflow-hidden relative"
    >
      <div className="flex justify-between items-start relative z-10">
        {url && isImage(type) ? (
          <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-white shadow-sm ring-2 ring-blue-50">
            <img src={url} alt={title} className="w-full h-full object-cover" />
          </div>
        ) : (
          <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 group-hover:bg-[#1a3a5a] group-hover:text-white transition-all shadow-sm">
            <FileText size={24} />
          </div>
        )}
        <span className="text-[10px] font-black text-gray-300 border border-gray-100 bg-white/80 backdrop-blur-sm px-3 py-1 rounded-full uppercase tracking-widest group-hover:text-blue-500 group-hover:border-blue-100">{type}</span>
      </div>
      <div className="relative z-10">
        <p className="font-black text-lg text-gray-800 leading-tight mb-1 group-hover:text-[#1a3a5a] truncate">{title}</p>
        <p className="text-xs font-bold text-gray-400 tracking-wider uppercase">{date}</p>
      </div>
      {url && isImage(type) && (
        <div className="absolute inset-0 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity pointer-events-none">
          <img src={url} className="w-full h-full object-cover" alt="" />
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [isFirebaseReady, setIsFirebaseReady] = useState(!!db);
  const [isSeeding, setIsSeeding] = useState(false);
  const [loadingState, setLoadingState] = useState("Inicializando...");

  useEffect(() => {
    const checkFirebase = setInterval(() => {
      if (db) {
        setIsFirebaseReady(true);
        setLoadingState("Conectado. Verificando integridad...");
        clearInterval(checkFirebase);
      }
    }, 100);
    
    // Safety timeout: if after 10 seconds we are still not ready, something is wrong
    const timeout = setTimeout(() => {
      if (!db) {
        console.warn("Firebase initialization timeout.");
        // We could force ready here but if db is null it will crash later anyway
      }
    }, 10000);

    return () => {
      clearInterval(checkFirebase);
      clearTimeout(timeout);
    };
  }, []);

  useEffect(() => {
    if (isFirebaseReady && db) {
      const autoSeed = async () => {
        const timeout = setTimeout(() => {
          if (isSeeding) {
            console.warn("Auto-seed taking too long, forcing completion flag.");
            setIsSeeding(false);
          }
        }, 8000); // 8 seconds safety for seeding

        try {
          const firstPatientRef = doc(db, 'patients', PRELOADED_PATIENTS[0].curp);
          setLoadingState("Sincronizando registros...");
          
          // Use getDocFromServer to bypass cache and really check the live DB
          // Wrap in a Promise.race to prevent infinite hang if network is weird
          const snapPromise = getDocFromServer(firstPatientRef);
          const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error("Timeout checking database")), 5000)
          );

          const snap = await Promise.race([snapPromise, timeoutPromise]).catch((e) => {
            console.error("Check failed or timed out", e);
            return null;
          }) as any;
          
          if (!snap || !snap.exists()) {
            console.log("Seeding database with preloaded patients...");
            setIsSeeding(true);
            setLoadingState("Generando base de datos inicial...");
            const batch = writeBatch(db);
            for (const p of PRELOADED_PATIENTS) {
              const ref = doc(db, 'patients', p.curp);
              batch.set(ref, { 
                ...p, 
                createdAt: serverTimestamp(),
                history: [],
                documents: [],
                medications: []
              }, { merge: true });
            }
            await batch.commit();
            console.log("Database auto-seeded successfully.");
          }
        } catch (err) {
          console.error("Auto-seed process error", err);
        } finally {
          setIsSeeding(false);
          clearTimeout(timeout);
        }
      };
      autoSeed();
    }
  }, [isFirebaseReady]);

  return (
    <Router>
      <FirebaseContext.Provider value={{ ready: isFirebaseReady, seeding: isSeeding, loadingState }}>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/nuevo-paciente" element={<NewPatient />} />
            <Route path="/paciente/:id" element={<PatientDashboard />} />
            <Route path="/paciente/:id/datos" element={<PersonalData />} />
            <Route path="/paciente/:id/historial" element={<ClinicalHistory />} />
            <Route path="/paciente/:id/consultas" element={<Consultations />} />
            <Route path="/paciente/:id/documentos" element={<Documents />} />
          </Routes>
        </Layout>
      </FirebaseContext.Provider>
    </Router>
  );
}
