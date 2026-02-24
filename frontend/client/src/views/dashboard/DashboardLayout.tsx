import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { logout } from '../../utils/auth'; 
import { 
    Menu, X, Home, Package, RefreshCw, Truck, 
    Users, DollarSign, BarChart3, LogOut, Sun, Moon, 
    ShoppingCart, Settings
} from 'lucide-react';

const DashboardLayout: React.FC = () => {
    const location = useLocation();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    
    const [darkMode, setDarkMode] = useState(() => {
        return localStorage.getItem('theme') === 'dark';
    });

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    }, [darkMode]);

    useEffect(() => { setIsMenuOpen(false); }, [location]);

    const handleLogout = () => {
        logout();
        window.location.href = '/login'; 
    };

    // ✅ MEJORA DE CONTRASTE: Texto blanco puro sobre fondo azul
    const isActive = (path: string) => 
        location.pathname === path 
        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/40' 
        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400';

    return (
        <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
            
            {/* --- NAVBAR SUPERIOR --- */}
            <header className="sticky top-0 z-[100] bg-slate-900 dark:bg-black text-white border-b border-slate-800">
                <div className="flex justify-between items-center px-6 md:px-8 py-4">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
                            <Settings className="text-white" size={24} />
                        </div>
                        <h2 className="text-xl font-black tracking-tighter">ERP <span className="text-blue-500">SYSTEM</span></h2>
                    </div>
                    
                    <div className="flex items-center gap-3">
                        <button onClick={() => setDarkMode(!darkMode)} className="p-2.5 bg-slate-800 dark:bg-slate-900 rounded-xl border border-slate-700">
                            {darkMode ? <Sun size={20} className="text-yellow-400" /> : <Moon size={20} className="text-slate-400" />}
                        </button>
                        <button className="md:hidden p-2 text-slate-300" onClick={() => setIsMenuOpen(!isMenuOpen)}>
                            {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
                        </button>
                    </div>
                </div>

                {/* ✅ MENÚ MÓVIL CORREGIDO: Ahora muestra TODOS los módulos */}
                <nav className={`md:hidden overflow-hidden transition-all duration-300 bg-slate-900 ${isMenuOpen ? 'max-h-[600px] border-t border-slate-800' : 'max-h-0'}`}>
                    <div className="grid grid-cols-2 gap-2 p-4">
                        <Link to="/dashboard/home" className="flex items-center gap-2 p-3 rounded-lg bg-slate-800 text-white text-xs font-bold"><Home size={16}/> Inicio</Link>
                        <Link to="/dashboard/productos" className="flex items-center gap-2 p-3 rounded-lg bg-slate-800 text-white text-xs font-bold"><Package size={16}/> Productos</Link>
                        <Link to="/dashboard/stock" className="flex items-center gap-2 p-3 rounded-lg bg-slate-800 text-white text-xs font-bold"><RefreshCw size={16}/> Stock</Link>
                        <Link to="/dashboard/ventas" className="flex items-center gap-2 p-3 rounded-lg bg-slate-800 text-white text-xs font-bold"><DollarSign size={16}/> Ventas</Link>
                        <Link to="/dashboard/compras" className="flex items-center gap-2 p-3 rounded-lg bg-slate-800 text-white text-xs font-bold"><ShoppingCart size={16}/> Compras</Link>
                        <Link to="/dashboard/clientes" className="flex items-center gap-2 p-3 rounded-lg bg-slate-800 text-white text-xs font-bold"><Users size={16}/> Clientes</Link>
                        <Link to="/dashboard/proveedores" className="flex items-center gap-2 p-3 rounded-lg bg-slate-800 text-white text-xs font-bold"><Truck size={16}/> Prov.</Link>
                        <Link to="/dashboard/reportes" className="flex items-center gap-2 p-3 rounded-lg bg-slate-800 text-white text-xs font-bold"><BarChart3 size={16}/> Reportes</Link>
                        <button onClick={handleLogout} className="col-span-2 mt-2 flex items-center justify-center gap-2 p-3 rounded-lg bg-red-600 text-white font-black text-xs uppercase"><LogOut size={16}/> Cerrar Sesión</button>
                    </div>
                </nav>
            </header>

            <div className="flex flex-1 w-full overflow-hidden">
                {/* --- SIDEBAR ESCRITORIO --- */}
                <aside className="hidden md:flex flex-col w-72 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-6 sticky top-[72px] h-[calc(100vh-72px)]">
                    <nav className="flex-1 space-y-1 overflow-y-auto pr-2 custom-scrollbar">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-3 mb-3">General</p>
                        <Link to="/dashboard/home" className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${isActive('/dashboard/home')}`}>
                            <Home size={18}/> <span>Resumen General</span>
                        </Link>
                        
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-3 mt-6 mb-3">Logística</p>
                        <Link to="/dashboard/productos" className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${isActive('/dashboard/productos')}`}>
                            <Package size={18}/> <span>Productos</span>
                        </Link>
                        <Link to="/dashboard/stock" className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${isActive('/dashboard/stock')}`}>
                            <RefreshCw size={18}/> <span>Ajustes Stock</span>
                        </Link>

                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-3 mt-6 mb-3">Operaciones</p>
                        <Link to="/dashboard/ventas" className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${isActive('/dashboard/ventas')}`}>
                            <DollarSign size={18}/> <span>Ventas</span>
                        </Link>
                        <Link to="/dashboard/compras" className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${isActive('/dashboard/compras')}`}>
                            <ShoppingCart size={18}/> <span>Compras</span>
                        </Link>
                        
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-3 mt-6 mb-3">Contactos</p>
                        <Link to="/dashboard/clientes" className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${isActive('/dashboard/clientes')}`}>
                            <Users size={18}/> <span>Clientes</span>
                        </Link>
                        <Link to="/dashboard/proveedores" className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${isActive('/dashboard/proveedores')}`}>
                            <Truck size={18}/> <span>Proveedores</span>
                        </Link>

                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-3 mt-6 mb-3">Analítica</p>
                        <Link to="/dashboard/reportes" className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${isActive('/dashboard/reportes')}`}>
                            <BarChart3 size={18}/> <span>Reportes</span>
                        </Link>
                    </nav>

                    <button onClick={handleLogout} className="mt-6 flex items-center justify-center gap-3 w-full p-4 bg-red-50 dark:bg-red-900/10 text-red-600 rounded-2xl font-black text-sm hover:bg-red-100 transition-all">
                        <LogOut size={18}/> <span>Salir</span>
                    </button>
                </aside>

                {/* --- CONTENIDO PRINCIPAL --- */}
                <main className="flex-1 w-full overflow-y-auto">
                    <Outlet /> 
                </main>
            </div>
        </div>
    );
};

export default DashboardLayout;