import React from 'react';
import { Task } from '../types';

interface DashboardProps {
  tasks: Task[];
}

const Dashboard: React.FC<DashboardProps> = ({ tasks }) => {
  const pendingCount = tasks.filter(t => t.status === 'Pendente').length;
  const inProgressCount = tasks.filter(t => t.status === 'Em Andamento').length;
  const completedCount = tasks.filter(t => t.status === 'Concluída').length;
  const lateCount = tasks.filter(t => t.status === 'Pendente' && t.date !== 'Hoje' && t.date !== 'Amanhã').length;

  return (
    <div className="flex flex-col gap-10 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Olá, Roberto</h1>
        <p className="text-gray-500 dark:text-gray-400 font-medium">Aqui está o resumo das suas atividades hoje.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="group bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <span className="material-symbols-outlined text-2xl">folder_open</span>
            </div>
            <span className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 text-xs font-bold px-2.5 py-1 rounded-full border border-green-100 dark:border-green-800">+2%</span>
          </div>
          <div>
            <p className="text-gray-500 dark:text-gray-400 text-sm font-semibold tracking-wide uppercase">Pendentes</p>
            <p className="text-4xl font-black text-gray-900 dark:text-white mt-1">{pendingCount}</p>
          </div>
        </div>

        <div className="group bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400 rounded-xl group-hover:bg-yellow-500 group-hover:text-white transition-colors">
              <span className="material-symbols-outlined text-2xl">pending</span>
            </div>
          </div>
          <div>
            <p className="text-gray-500 dark:text-gray-400 text-sm font-semibold tracking-wide uppercase">Em Andamento</p>
            <p className="text-4xl font-black text-gray-900 dark:text-white mt-1">{inProgressCount}</p>
          </div>
        </div>

        <div className="group bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
          <div className="flex justify-between items-start mb-4">
            <div className="p-3 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-xl group-hover:bg-green-600 group-hover:text-white transition-colors">
              <span className="material-symbols-outlined text-2xl">check_circle</span>
            </div>
            <span className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 text-xs font-bold px-2.5 py-1 rounded-full border border-green-100 dark:border-green-800">+15%</span>
          </div>
          <div>
            <p className="text-gray-500 dark:text-gray-400 text-sm font-semibold tracking-wide uppercase">Concluídas</p>
            <p className="text-4xl font-black text-gray-900 dark:text-white mt-1">{completedCount}</p>
          </div>
        </div>

        <div className="group bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft hover:shadow-lg hover:-translate-y-1 transition-all duration-300 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-2 opacity-5">
              <span className="material-symbols-outlined text-9xl text-primary">warning</span>
          </div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="p-3 bg-primary-light dark:bg-primary/10 text-primary rounded-xl group-hover:bg-primary group-hover:text-white transition-colors">
              <span className="material-symbols-outlined text-2xl">warning</span>
            </div>
            <span className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-xs font-bold px-2.5 py-1 rounded-full border border-red-100 dark:border-red-800">+1%</span>
          </div>
          <div className="relative z-10">
            <p className="text-gray-500 dark:text-gray-400 text-sm font-semibold tracking-wide uppercase">Atrasadas</p>
            <p className="text-4xl font-black text-gray-900 dark:text-white mt-1">{lateCount}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Task List */}
        <div className="lg:col-span-2 flex flex-col gap-5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">Minhas Tarefas Recentes</h2>
            <button className="text-sm font-bold text-primary hover:text-red-700 flex items-center gap-1 hover:gap-2 transition-all">
              Ver todas <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft overflow-hidden">
            {tasks.slice(0, 5).map((task, index) => (
              <div key={task.id} className="group p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-50 dark:border-gray-800 last:border-0 hover:bg-gray-50/80 dark:hover:bg-gray-800/50 transition-colors">
                <div className="flex items-start gap-4">
                  <div className={`mt-1.5 size-3 rounded-full ring-4 ${
                    task.status === 'Concluída' 
                      ? 'bg-green-500 ring-green-100 dark:ring-green-900' 
                      : task.priority === 'Crítica' ? 'bg-purple-600 ring-purple-100 dark:ring-purple-900'
                      : 'bg-gray-300 ring-gray-100 dark:bg-gray-600 dark:ring-gray-700'
                  }`}></div>
                  <div>
                    <h3 className={`font-bold text-gray-900 dark:text-white text-base ${task.status === 'Concluída' ? 'line-through text-gray-400 dark:text-gray-600' : 'group-hover:text-primary transition-colors'}`}>{task.title}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 font-medium mt-0.5 flex items-center gap-2">
                      <span>{task.department}</span>
                      <span className="size-1 rounded-full bg-gray-300 dark:bg-gray-600"></span>
                      <span>#{task.id}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 pl-7 sm:pl-0">
                  <span className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                    task.priority === 'Crítica' ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 border-purple-100 dark:border-purple-800' :
                    task.priority === 'Alta' ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-100 dark:border-red-800' : 
                    task.priority === 'Média' ? 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300 border-yellow-100 dark:border-yellow-800' : 
                    'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                  }`}>
                    {task.priority}
                  </span>
                  <span className="text-sm font-semibold text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 px-3 py-1.5 rounded-lg border border-gray-100 dark:border-gray-700 flex items-center gap-1.5 min-w-[100px] justify-center">
                    <span className="material-symbols-outlined text-base">calendar_today</span>
                    {task.date}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Productivity Chart */}
        <div className="bg-white dark:bg-gray-900 p-8 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft flex flex-col h-full relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none"></div>
          
          <div className="flex justify-between items-center mb-8 relative z-10">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Produtividade Semanal</h2>
            <button className="text-gray-400 hover:text-primary transition-colors">
              <span className="material-symbols-outlined">more_horiz</span>
            </button>
          </div>
          
          <div className="flex items-baseline gap-3 mb-8 relative z-10">
            <span className="text-5xl font-black text-gray-900 dark:text-white tracking-tight">85%</span>
            <div className="bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded-lg border border-green-100 dark:border-green-800 flex items-center gap-1">
              <span className="material-symbols-outlined text-base text-green-600 dark:text-green-400">trending_up</span>
              <span className="text-sm font-bold text-green-700 dark:text-green-400">+5%</span>
            </div>
          </div>
          
          <div className="flex-1 flex items-end justify-between gap-3 relative z-10">
            {['Seg', 'Ter', 'Qua', 'Qui', 'Sex'].map((day, i) => (
              <div key={day} className="flex flex-col items-center gap-3 w-full group cursor-pointer">
                <div className="w-full relative h-40 bg-gray-50 dark:bg-gray-800 rounded-xl overflow-hidden">
                   <div 
                    className={`absolute bottom-0 w-full rounded-xl transition-all duration-500 ease-out group-hover:opacity-90 ${i === 2 ? 'bg-primary shadow-[0_4px_12px_rgba(236,19,19,0.3)]' : 'bg-gray-800 dark:bg-gray-600'}`} 
                    style={{ height: `${[40, 60, 85, 50, 70][i]}%` }}
                  ></div>
                </div>
                <span className={`text-xs font-bold ${i === 2 ? 'text-primary' : 'text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300'}`}>{day}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;