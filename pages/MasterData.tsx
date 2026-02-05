import React from 'react';
import { mockProducts } from '../services/dataService';

const MasterData: React.FC = () => {
  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-400 mb-1">
            <span className="hover:text-primary cursor-pointer transition-colors">Home</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span>Catálogo</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-primary font-bold bg-primary/5 px-2 py-0.5 rounded text-xs uppercase tracking-wide">Master Data</span>
          </div>
          <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Master Data</h1>
          <p className="text-gray-500 dark:text-gray-400 font-medium">Gerencie e visualize o catálogo completo de SKUs.</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 hover:border-gray-300 dark:hover:border-gray-600 transition-all shadow-sm">
            <span className="material-symbols-outlined text-[20px]">upload</span> Importar
          </button>
          <button className="flex items-center gap-2 px-5 py-2.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl text-sm font-bold hover:bg-black dark:hover:bg-gray-100 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5">
            <span className="material-symbols-outlined text-[20px]">download</span> Download CSV
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-gray-900 p-2 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft flex flex-col md:flex-row gap-2">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">search</span>
          <input 
            type="text" 
            placeholder="Buscar por SKU, descrição ou categoria..." 
            className="w-full pl-11 pr-4 py-3 rounded-xl border-none bg-transparent text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-primary/20 outline-none transition-all"
          />
        </div>
        <div className="h-auto w-px bg-gray-100 dark:bg-gray-800 my-2 hidden md:block"></div>
        <div className="flex gap-2 p-1">
          <select className="px-4 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-transparent hover:bg-gray-100 dark:hover:bg-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer transition-colors">
            <option>Todas Categorias</option>
            <option>Elétrica</option>
            <option>Industrial</option>
          </select>
          <select className="px-4 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-transparent hover:bg-gray-100 dark:hover:bg-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer transition-colors">
            <option>Todos Status</option>
            <option>Ativo</option>
            <option>Inativo</option>
          </select>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800">
                <th className="py-5 px-6 text-xs font-bold text-gray-400 uppercase tracking-widest w-20">Img</th>
                <th className="py-5 px-6 text-xs font-bold text-gray-400 uppercase tracking-widest">SKU</th>
                <th className="py-5 px-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Descrição</th>
                <th className="py-5 px-6 text-xs font-bold text-gray-400 uppercase tracking-widest text-right">Preço (BRL)</th>
                <th className="py-5 px-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Categoria</th>
                <th className="py-5 px-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Status</th>
                <th className="py-5 px-6 text-xs font-bold text-gray-400 uppercase tracking-widest text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
              {mockProducts.map((product) => (
                <tr key={product.sku} className="group hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-all duration-200">
                  <td className="py-4 px-6">
                    <div className="size-12 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center text-gray-400 shadow-sm group-hover:scale-105 transition-transform">
                      <span className="material-symbols-outlined text-xl">image</span>
                    </div>
                  </td>
                  <td className="py-4 px-6 font-mono text-sm font-bold text-gray-900 dark:text-white tracking-tight">{product.sku}</td>
                  <td className="py-4 px-6 text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-primary transition-colors">{product.name}</td>
                  <td className="py-4 px-6 text-sm font-bold text-gray-900 dark:text-white text-right">R$ {product.price.toFixed(2).replace('.', ',')}</td>
                  <td className="py-4 px-6">
                    <span className="inline-flex items-center px-3 py-1 rounded-md text-xs font-bold bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700">
                      {product.category}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border ${product.status === 'Ativo' ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-100 dark:border-green-800' : 'bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700'}`}>
                      <div className={`size-1.5 rounded-full ${product.status === 'Ativo' ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                      <span className="text-xs font-bold">{product.status}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-center">
                    <button className="size-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
                      <span className="material-symbols-outlined text-[20px]">more_vert</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50 flex items-center justify-between">
          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Mostrando <span className="font-bold text-gray-900 dark:text-white">1-4</span> de <span className="font-bold text-gray-900 dark:text-white">128</span></span>
          <div className="flex gap-2">
            <button className="size-9 flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-500 disabled:opacity-50 transition-colors shadow-sm">
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            </button>
            <button className="size-9 flex items-center justify-center rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-bold text-sm shadow-md hover:bg-black dark:hover:bg-gray-100 transition-all">1</button>
            <button className="size-9 flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 font-bold text-sm transition-colors">2</button>
            <button className="size-9 flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 font-bold text-sm transition-colors">3</button>
            <span className="flex items-end px-2 text-gray-400 font-bold">...</span>
            <button className="size-9 flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-500 transition-colors shadow-sm">
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MasterData;