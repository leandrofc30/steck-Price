import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Task } from '../types';

interface TasksProps {
  tasks: Task[];
  onUpdateTasks: (tasks: Task[]) => void;
  onNavigateCreate: () => void;
}

type ViewMode = 'kanban' | 'list' | 'calendar';

interface FilterState {
  assignee: string | null;
  department: string | null;
  priority: string | null;
}

// Mock Activity History Data
const mockHistory = [
  { id: 1, user: 'Roberto Silva', action: 'criou a tarefa', time: '2 dias atrás', type: 'create' },
  { id: 2, user: 'Roberto Silva', action: 'alterou a prioridade para Alta', time: '1 dia atrás', type: 'update' },
  { id: 3, user: 'Ana Costa', action: 'adicionou um comentário', time: '4 horas atrás', type: 'comment' },
  { id: 4, user: 'Carlos Souza', action: 'moveu para Em Andamento', time: '1 hora atrás', type: 'move' },
];

const EditableObservation = ({ task, onUpdate }: { task: Task, onUpdate: (id: string, val: string) => void }) => {
  const [value, setValue] = useState(task.observation || '');

  useEffect(() => {
    setValue(task.observation || '');
  }, [task.observation]);

  const handleBlur = () => {
    if (value !== task.observation) {
      onUpdate(task.id, value);
    }
  };

  return (
    <textarea
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={handleBlur}
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      placeholder="Adicionar observação..."
      className="w-full text-xs text-gray-500 dark:text-gray-400 mb-4 bg-transparent border border-transparent hover:bg-gray-50 dark:hover:bg-gray-800 hover:border-gray-200 dark:hover:border-gray-700 focus:bg-white dark:focus:bg-gray-900 focus:border-primary/30 focus:ring-2 focus:ring-primary/10 rounded-lg p-2 transition-all outline-none resize-none placeholder:text-gray-300 dark:placeholder:text-gray-600"
      rows={2}
    />
  );
};

const Tasks: React.FC<TasksProps> = ({ tasks, onUpdateTasks, onNavigateCreate }) => {
  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [historyTask, setHistoryTask] = useState<Task | null>(null);
  const [editAssigneeInput, setEditAssigneeInput] = useState('');
  const [checklistItems, setChecklistItems] = useState<{id: number, text: string, done: boolean}[]>([]);
  const [activeFilters, setActiveFilters] = useState<FilterState>({
    assignee: null,
    department: null,
    priority: null
  });
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
  const filterMenuRef = useRef<HTMLDivElement>(null);

  // Drag and Drop States
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [activeColumn, setActiveColumn] = useState<string | null>(null);
  const [savingColumns, setSavingColumns] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (filterMenuRef.current && !filterMenuRef.current.contains(event.target as Node)) {
        setIsFilterMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (editingTask) {
      const items = Array.from({ length: editingTask.checklist.total }, (_, i) => ({
        id: i,
        text: `Item da checklist ${i + 1}`,
        done: i < editingTask.checklist.completed
      }));
      setChecklistItems(items);
    }
  }, [editingTask?.id]);

  const columns = [
    { id: 'Pendente', title: 'A Fazer', color: 'bg-purple-500' },
    { id: 'Em Andamento', title: 'Em Andamento', color: 'bg-blue-500' },
    { id: 'Concluída', title: 'Concluído', color: 'bg-green-500' },
  ];

  const uniqueAssignees = useMemo(() => {
    const allAssignees = tasks.flatMap(t => t.assignee);
    return Array.from(new Set(allAssignees)).filter(Boolean).sort();
  }, [tasks]);

  const uniqueDepartments = useMemo(() => {
    return Array.from(new Set(tasks.map(t => t.department))).filter(Boolean).sort();
  }, [tasks]);

  const displayedTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchAssignee = activeFilters.assignee ? task.assignee.includes(activeFilters.assignee) : true;
      const matchDepartment = activeFilters.department ? task.department === activeFilters.department : true;
      const matchPriority = activeFilters.priority ? task.priority === activeFilters.priority : true;
      return matchAssignee && matchDepartment && matchPriority;
    });
  }, [tasks, activeFilters]);

  const activeFilterCount = Object.values(activeFilters).filter(Boolean).length;

  const getDepartmentStyle = (dept: string) => {
    const styles: Record<string, string> = {
      'TI': 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300',
      'Compras': 'bg-pink-50 dark:bg-pink-900/20 text-pink-700 dark:text-pink-300',
      'Financeiro': 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300',
      'Manutenção': 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300',
      'Geral': 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300',
    };
    return styles[dept] || 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300';
  };

  const getPriorityBadge = (priority: string) => {
    const styles: Record<string, string> = {
      'Alta': 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-100 dark:border-red-800',
      'Média': 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300 border-yellow-100 dark:border-yellow-800',
      'Baixa': 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-100 dark:border-green-800',
      'Crítica': 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 border-purple-100 dark:border-purple-800',
    };
    const style = styles[priority] || 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700';
    
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border ${style}`}>
        <span className="material-symbols-outlined text-[14px] fill">flag</span>
        {priority}
      </span>
    );
  };

  const handleFilterChange = (key: keyof FilterState, value: string | null) => {
    setActiveFilters(prev => ({ ...prev, [key]: value === '' ? null : value }));
  };

  const clearAllFilters = () => {
    setActiveFilters({ assignee: null, department: null, priority: null });
    setIsFilterMenuOpen(false);
  };

  const handleEditClick = (e: React.MouseEvent, task: Task) => {
    e.stopPropagation();
    setEditingTask({ ...task, assignee: [...task.assignee] });
    setEditAssigneeInput('');
  };

  const handleDeleteRequest = (e: React.MouseEvent, task: Task) => {
    e.stopPropagation();
    setTaskToDelete(task);
  };

  const handleHistoryClick = (e: React.MouseEvent, task: Task) => {
    e.stopPropagation();
    setHistoryTask(task);
  };

  const handleDeleteConfirm = () => {
    if (taskToDelete) {
      const updatedTasks = tasks.filter(t => t.id !== taskToDelete.id);
      onUpdateTasks(updatedTasks);
      setTaskToDelete(null);
    }
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    const completedCount = checklistItems.filter(i => i.done).length;
    const totalCount = checklistItems.length;
    const progress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    const taskToSave = {
        ...editingTask,
        progress,
        checklist: { completed: completedCount, total: totalCount }
    };
    onUpdateTasks(tasks.map(t => t.id === editingTask.id ? taskToSave : t));
    setEditingTask(null);
  };

  const handleUpdateObservation = (taskId: string, newObservation: string) => {
    onUpdateTasks(tasks.map(t => t.id === taskId ? { ...t, observation: newObservation } : t));
  };

  const handleAddEditAssignee = () => {
    if (editingTask && editAssigneeInput.trim() && !editingTask.assignee.includes(editAssigneeInput.trim())) {
      setEditingTask({ ...editingTask, assignee: [...editingTask.assignee, editAssigneeInput.trim()] });
      setEditAssigneeInput('');
    }
  };

  const handleRemoveEditAssignee = (name: string) => {
    if (editingTask) {
      setEditingTask({ ...editingTask, assignee: editingTask.assignee.filter(a => a !== name) });
    }
  };

  const handleEditAssigneeKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddEditAssignee();
    }
  };

  const toggleChecklistItem = (id: number) => {
      setChecklistItems(prev => prev.map(item => item.id === id ? { ...item, done: !item.done } : item));
  };

  const addChecklistItem = () => {
      const newId = checklistItems.length > 0 ? Math.max(...checklistItems.map(i => i.id)) + 1 : 1;
      setChecklistItems([...checklistItems, { id: newId, text: 'Nova tarefa da checklist', done: false }]);
  };
  
  const removeChecklistItem = (id: number) => {
      setChecklistItems(prev => prev.filter(item => item.id !== id));
  };

  // --- Drag and Drop Logic ---
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.effectAllowed = "move";
    const target = e.currentTarget as HTMLElement;
    target.classList.add('grabbing');
  };

  const handleDragEnd = (e: React.DragEvent) => {
    setDraggedTaskId(null);
    setActiveColumn(null);
    const target = e.currentTarget as HTMLElement;
    target.classList.remove('grabbing');
  };

  const handleDragOver = (e: React.DragEvent, colId: string) => {
    e.preventDefault();
    if (activeColumn !== colId) {
      setActiveColumn(colId);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;
    if (x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) {
        setActiveColumn(null);
    }
  };

  const handleDrop = (e: React.DragEvent, colId: string) => {
    e.preventDefault();
    setActiveColumn(null);
    if (!draggedTaskId) return;

    const taskToMove = tasks.find(t => t.id === draggedTaskId);
    if (taskToMove) {
      // Remove a tarefa da posição antiga e a insere ao final da nova coluna
      const otherTasks = tasks.filter(t => t.id !== draggedTaskId);
      const updatedTask = { ...taskToMove, status: colId as Task['status'] };
      onUpdateTasks([...otherTasks, updatedTask]);
    }
    setDraggedTaskId(null);
  };

  const handleSaveColumn = (colId: string) => {
    setSavingColumns(prev => ({ ...prev, [colId]: true }));
    // Simula uma chamada de API para persistir o estado da coluna
    setTimeout(() => {
      setSavingColumns(prev => ({ ...prev, [colId]: false }));
      // Feedback visual de sucesso via botão temporariamente verde
      const btn = document.getElementById(`save-btn-${colId}`);
      if (btn) {
        btn.classList.add('bg-green-500', 'text-white');
        setTimeout(() => {
          btn.classList.remove('bg-green-500', 'text-white');
        }, 1500);
      }
    }, 800);
  };

  const renderStackedAvatars = (assignees: string[]) => {
    const displayLimit = 3;
    const extraCount = assignees.length - displayLimit;
    const showAssignees = assignees.slice(0, displayLimit);

    return (
      <div className="flex items-center -space-x-2">
        {showAssignees.map((assignee, index) => (
          <div 
            key={assignee + index}
            className="size-7 rounded-full bg-gray-100 dark:bg-gray-800 border-2 border-white dark:border-gray-900 shadow-sm flex items-center justify-center text-[10px] font-bold text-gray-600 dark:text-gray-300 overflow-hidden ring-1 ring-gray-100 dark:ring-gray-800" 
            title={assignee}
            style={{ zIndex: displayLimit - index }}
          >
            {assignee.charAt(0)}
          </div>
        ))}
        {extraCount > 0 && (
          <div 
             className="size-7 rounded-full bg-gray-50 dark:bg-gray-800 border-2 border-white dark:border-gray-900 shadow-sm flex items-center justify-center text-[9px] font-bold text-gray-500 dark:text-gray-400 overflow-hidden ring-1 ring-gray-100 dark:ring-gray-800"
             style={{ zIndex: 0 }}
          >
            +{extraCount}
          </div>
        )}
      </div>
    );
  };

  const KanbanView = () => (
    <div className="flex-1 overflow-x-auto pb-4">
      <div className="flex h-full min-w-[1000px] gap-8">
        {columns.map(col => (
          <div 
            key={col.id} 
            className={`flex-1 flex flex-col h-full max-h-full transition-all duration-300 rounded-2xl p-2
              ${activeColumn === col.id ? 'bg-primary/5 ring-2 ring-primary ring-dashed scale-[1.01]' : 'bg-transparent'}
            `}
            onDragOver={(e) => handleDragOver(e, col.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, col.id)}
          >
            {/* Column Header */}
            <div className="mb-4 flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <div className={`size-2.5 rounded-full ${col.id === 'Pendente' ? 'bg-purple-500' : col.id === 'Em Andamento' ? 'bg-blue-400' : 'bg-green-500'}`}></div>
                <h3 className="font-bold text-gray-900 dark:text-white text-lg">{col.title}</h3>
                <span className="bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded-full text-xs font-bold min-w-[24px] text-center">
                  {displayedTasks.filter(t => t.status === col.id).length}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  id={`save-btn-${col.id}`}
                  onClick={() => handleSaveColumn(col.id)}
                  disabled={savingColumns[col.id]}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-tight transition-all border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm hover:border-primary/50 hover:text-primary ${savingColumns[col.id] ? 'opacity-50 cursor-wait' : ''}`}
                >
                  <span className={`material-symbols-outlined text-[16px] ${savingColumns[col.id] ? 'animate-spin' : ''}`}>
                    {savingColumns[col.id] ? 'sync' : 'save'}
                  </span>
                  {savingColumns[col.id] ? 'Salvando...' : 'Salvar'}
                </button>
                <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                  <span className="material-symbols-outlined text-[20px]">more_horiz</span>
                </button>
              </div>
            </div>

            {/* Tasks Container */}
            <div className="flex-1 overflow-y-auto pr-2 space-y-4 min-h-[200px]">
              {displayedTasks.filter(t => t.status === col.id).map(task => (
                <div 
                  key={task.id} 
                  draggable
                  onDragStart={(e) => handleDragStart(e, task.id)}
                  onDragEnd={handleDragEnd}
                  className={`p-5 rounded-2xl border shadow-soft hover:shadow-lg transition-all duration-200 cursor-grab active:cursor-grabbing group relative
                    ${task.priority === 'Crítica' 
                      ? 'bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-red-900/30' 
                      : 'bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800'}
                    ${draggedTaskId === task.id ? 'opacity-40 rotate-2 scale-95 border-primary ring-2 ring-primary/20' : 'hover:-translate-y-1'}
                  `}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded-full text-[11px] font-bold tracking-wide ${getDepartmentStyle(task.department)}`}>
                        {task.department}
                      </span>
                      <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 px-2 py-0.5 rounded-full">
                        #{task.id}
                      </span>
                    </div>
                    <div className="flex gap-1 -mr-2 -mt-2">
                      <button 
                        onClick={(e) => handleHistoryClick(e, task)} 
                        className="text-gray-300 dark:text-gray-600 hover:text-blue-500 dark:hover:text-blue-400 transition-colors p-1 rounded-full hover:bg-blue-50 dark:hover:bg-blue-900/20"
                        title="Histórico"
                      >
                        <span className="material-symbols-outlined text-[20px]">history</span>
                      </button>
                       <button 
                        onClick={(e) => handleEditClick(e, task)} 
                        className="text-gray-300 dark:text-gray-600 hover:text-gray-600 dark:hover:text-gray-300 transition-colors p-1 rounded-full hover:bg-gray-50 dark:hover:bg-gray-800"
                        title="Editar"
                      >
                        <span className="material-symbols-outlined text-[20px]">edit</span>
                      </button>
                      <button 
                        onClick={(e) => handleDeleteRequest(e, task)} 
                        className="text-gray-300 dark:text-gray-600 hover:text-red-500 dark:hover:text-red-400 transition-colors p-1 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20"
                        title="Excluir"
                      >
                        <span className="material-symbols-outlined text-[20px]">delete</span>
                      </button>
                    </div>
                  </div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2 text-lg leading-snug">{task.title}</h4>
                  
                  <EditableObservation task={task} onUpdate={handleUpdateObservation} />
                  
                  <div className="flex items-center gap-2 mb-4">
                     <div className="flex-1 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full" style={{ width: `${task.progress}%` }}></div>
                     </div>
                     <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400">{task.checklist.completed}/{task.checklist.total}</span>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-gray-50 dark:border-gray-800">
                    <div className="flex items-center gap-3">
                      {getPriorityBadge(task.priority)}
                    </div>
                    <div className="flex items-center gap-2">
                       <span className="text-[11px] font-semibold text-gray-400 dark:text-gray-500">{task.displayDate || task.date}</span>
                       {renderStackedAvatars(task.assignee)}
                    </div>
                  </div>
                </div>
              ))}
              <button onClick={onNavigateCreate} className="w-full py-4 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700 text-gray-400 dark:text-gray-500 font-bold text-sm hover:border-primary/50 hover:text-primary hover:bg-primary/5 transition-all flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-[18px]">add</span> Adicionar Card
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const ListView = () => (
    <div className="flex flex-col gap-8 pb-10">
      {columns.map(col => {
        const tasksInCol = displayedTasks.filter(t => t.status === col.id);
        if (tasksInCol.length === 0) return null;

        return (
          <div key={col.id} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
             <div className="flex items-center gap-3 mb-4">
                <span className={`material-symbols-outlined ${col.id === 'Pendente' ? 'text-purple-500' : col.id === 'Em Andamento' ? 'text-blue-500' : 'text-green-500'}`}>
                  {col.id === 'Pendente' ? 'radio_button_unchecked' : col.id === 'Em Andamento' ? 'contrast' : 'check_circle'}
                </span>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">{col.title}</h3>
                <span className="bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 px-2 py-0.5 rounded-lg text-xs font-bold">{tasksInCol.length}</span>
                <button className="ml-auto size-8 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
                  <span className="material-symbols-outlined text-[20px]">add</span>
                </button>
             </div>

             <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm">
               <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50/50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800 text-xs font-bold text-gray-400 uppercase tracking-widest">
                  <div className="col-span-4 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[16px]">check_box_outline_blank</span>
                    Task Name
                  </div>
                  <div className="col-span-2">Description</div>
                  <div className="col-span-1">Priority</div>
                  <div className="col-span-1">Assigned</div>
                  <div className="col-span-2">Timeline</div>
                  <div className="col-span-1">Progress</div>
                  <div className="col-span-1 text-center">Actions</div>
               </div>

               <div className="divide-y divide-gray-50 dark:divide-gray-800">
                 {tasksInCol.map(task => (
                   <div key={task.id} onClick={(e) => handleEditClick(e, task)} className="grid grid-cols-12 gap-4 px-6 py-4 items-center group hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer">
                      <div className="col-span-4 flex items-center gap-3">
                        <button className="text-gray-300 dark:text-gray-600 hover:text-primary transition-colors">
                           <span className="material-symbols-outlined text-[20px]">{task.status === 'Concluída' ? 'check_box' : 'check_box_outline_blank'}</span>
                        </button>
                        <span className="font-bold text-gray-900 dark:text-white text-sm">{task.title}</span>
                      </div>
                      <div className="col-span-2 text-xs text-gray-500 dark:text-gray-400 font-medium truncate pr-4">
                        {task.observation || 'No description provided.'}
                      </div>
                      <div className="col-span-1">
                        {getPriorityBadge(task.priority)}
                      </div>
                      <div className="col-span-1">
                        {renderStackedAvatars(task.assignee)}
                      </div>
                      <div className="col-span-2 flex items-center gap-2">
                         <span className="material-symbols-outlined text-[16px] text-gray-400">calendar_today</span>
                         <span className="text-xs font-bold text-gray-600 dark:text-gray-300">{task.displayDate || task.date}</span>
                      </div>
                      <div className="col-span-1 flex flex-col justify-center">
                         <div className="flex items-center gap-2">
                           <div className="flex-1 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                               <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: `${task.progress}%` }}></div>
                           </div>
                           <span className="text-[10px] font-bold text-gray-500 dark:text-gray-400">{task.checklist.completed}/{task.checklist.total}</span>
                         </div>
                      </div>
                      <div className="col-span-1 flex justify-center opacity-0 group-hover:opacity-100 transition-opacity gap-1">
                         <button 
                            onClick={(e) => handleHistoryClick(e, task)} 
                            className="text-gray-400 hover:text-blue-500 p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                            title="Histórico"
                          >
                           <span className="material-symbols-outlined text-[20px]">history</span>
                         </button>
                         <button 
                            onClick={(e) => handleDeleteRequest(e, task)} 
                            className="text-gray-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                            title="Excluir"
                          >
                           <span className="material-symbols-outlined text-[20px]">delete</span>
                         </button>
                      </div>
                   </div>
                 ))}
               </div>
             </div>
          </div>
        );
      })}
    </div>
  );

  const CalendarView = () => {
    const today = new Date();
    const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).getDay();
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    const blanks = Array.from({ length: firstDay }, (_, i) => i);
    const monthName = today.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

    return (
      <div className="flex flex-col h-full bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50/30 dark:bg-gray-800/30">
           <h2 className="text-lg font-bold text-gray-900 dark:text-white capitalize flex items-center gap-2">
             <span className="material-symbols-outlined text-gray-400">calendar_month</span>
             {monthName}
           </h2>
           <div className="flex gap-2">
             <button className="size-8 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400"><span className="material-symbols-outlined">chevron_left</span></button>
             <button className="size-8 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400"><span className="material-symbols-outlined">chevron_right</span></button>
           </div>
        </div>
        
        <div className="grid grid-cols-7 border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800">
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (
            <div key={d} className="py-2 text-center text-xs font-bold text-gray-400 uppercase tracking-wide">{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 flex-1 auto-rows-fr bg-gray-100 dark:bg-gray-800 gap-px border-l border-t border-gray-100 dark:border-gray-800">
          {blanks.map(b => <div key={`blank-${b}`} className="bg-white dark:bg-gray-900 min-h-[120px]"></div>)}
          {days.map(day => {
            const dateStr = new Date(today.getFullYear(), today.getMonth(), day).toISOString().split('T')[0];
            const dayTasks = displayedTasks.filter(t => t.date === dateStr);
            const isToday = day === today.getDate();
            return (
              <div key={day} className={`bg-white dark:bg-gray-900 min-h-[120px] p-2 flex flex-col gap-1 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50 ${isToday ? 'bg-blue-50/30 dark:bg-blue-900/10' : ''}`}>
                 <span className={`text-xs font-bold mb-1 flex justify-center items-center size-6 rounded-full ${isToday ? 'bg-primary text-white' : 'text-gray-400'}`}>
                   {day}
                 </span>
                 <div className="flex flex-col gap-1 overflow-y-auto max-h-[100px] custom-scrollbar">
                   {dayTasks.map(t => (
                     <div key={t.id} onClick={(e) => handleEditClick(e, t)} className={`px-2 py-1.5 rounded-md border text-[10px] font-bold truncate cursor-pointer shadow-sm hover:shadow-md transition-all ${
                       t.status === 'Concluída' ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-100 dark:border-green-800' :
                       t.priority === 'Crítica' ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-100 dark:border-red-800' :
                       'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700'
                     }`}>
                       {t.title}
                     </div>
                   ))}
                 </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full gap-6 relative animate-in fade-in duration-300">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Board de Tarefas</h1>
          <p className="text-gray-500 dark:text-gray-400 font-medium mt-1">Gerenciamento visual do fluxo de trabalho.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="bg-gray-100 dark:bg-gray-800 p-1 rounded-xl flex items-center font-bold text-sm text-gray-500 dark:text-gray-400">
            <button onClick={() => setViewMode('kanban')} className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all ${viewMode === 'kanban' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'hover:text-gray-700 dark:hover:text-gray-200'}`}><span className="material-symbols-outlined text-[18px]">view_kanban</span>Kanban</button>
            <button onClick={() => setViewMode('list')} className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all ${viewMode === 'list' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'hover:text-gray-700 dark:hover:text-gray-200'}`}><span className="material-symbols-outlined text-[18px]">format_list_bulleted</span>Lista</button>
            <button onClick={() => setViewMode('calendar')} className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all ${viewMode === 'calendar' ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm' : 'hover:text-gray-700 dark:hover:text-gray-200'}`}><span className="material-symbols-outlined text-[18px]">calendar_month</span>Timeline</button>
          </div>
          <div className="h-8 w-px bg-gray-200 dark:bg-gray-700 hidden xl:block"></div>
          <div className="flex items-center -space-x-2">
            <button onClick={() => handleFilterChange('assignee', null)} className={`size-10 rounded-full border-2 border-white dark:border-gray-900 bg-gray-900 dark:bg-gray-700 text-white flex items-center justify-center text-xs font-bold hover:z-10 transition-transform hover:scale-110 ${activeFilters.assignee === null ? 'ring-2 ring-primary ring-offset-2' : ''}`} title="Todos">All</button>
            {uniqueAssignees.slice(0, 5).map((assignee, i) => (
              <button key={assignee} onClick={() => handleFilterChange('assignee', assignee)} className={`size-10 rounded-full border-2 border-white dark:border-gray-900 flex items-center justify-center text-xs font-bold hover:z-10 transition-transform hover:scale-110 ${activeFilters.assignee === assignee ? 'ring-2 ring-primary ring-offset-2 z-10' : 'bg-gray-100 dark:bg-gray-800 text-gray-600'}`} style={{ backgroundColor: activeFilters.assignee === assignee ? undefined : `hsl(${i * 60}, 70%, 90%)` }} title={assignee}>{assignee.charAt(0)}</button>
            ))}
          </div>
          <div className="flex gap-2 relative">
             <button onClick={() => setIsFilterMenuOpen(!isFilterMenuOpen)} className={`flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-900 border rounded-xl text-sm font-bold shadow-sm transition-colors ${activeFilterCount > 0 ? 'border-primary text-primary bg-primary/5' : 'border-gray-200 dark:border-gray-700 text-gray-600'}`}><span className="material-symbols-outlined text-[18px]">filter_list</span>Filter{activeFilterCount > 0 && <span className="bg-primary text-white text-[10px] px-1.5 py-0.5 rounded-full">{activeFilterCount}</span>}</button>
             {isFilterMenuOpen && (
               <div ref={filterMenuRef} className="absolute top-full right-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 z-50 p-4 flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-200">
                 <div className="flex items-center justify-between border-b border-gray-50 dark:border-gray-700 pb-2"><h3 className="font-bold text-gray-900 dark:text-white">Filtros</h3><button onClick={clearAllFilters} className="text-xs font-bold text-primary hover:underline">Limpar</button></div>
                 <div className="flex flex-col gap-2"><label className="text-xs font-bold text-gray-500 uppercase">Departamento</label><select value={activeFilters.department || ''} onChange={(e) => handleFilterChange('department', e.target.value)} className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-700 dark:text-gray-200 outline-none"><option value="">Todos</option>{uniqueDepartments.map(dept => (<option key={dept} value={dept}>{dept}</option>))}</select></div>
                 <div className="flex flex-col gap-2"><label className="text-xs font-bold text-gray-500 uppercase">Prioridade</label><select value={activeFilters.priority || ''} onChange={(e) => handleFilterChange('priority', e.target.value)} className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-700 dark:text-gray-200 outline-none"><option value="">Todas</option><option value="Alta">Alta</option><option value="Média">Média</option><option value="Baixa">Baixa</option><option value="Crítica">Crítica</option></select></div>
               </div>
             )}
             <button onClick={onNavigateCreate} className="size-10 rounded-xl bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/30 hover:bg-primary-hover hover:scale-105 transition-all"><span className="material-symbols-outlined">add</span></button>
          </div>
        </div>
      </div>

      {viewMode === 'kanban' && <KanbanView />}
      {viewMode === 'list' && <ListView />}
      {viewMode === 'calendar' && <CalendarView />}

      {/* History Modal */}
      {historyTask && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden transform scale-100 transition-all border border-gray-200 dark:border-gray-700">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/50"><h3 className="text-lg font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-2"><span className="material-symbols-outlined text-blue-500">history</span>Histórico da Tarefa</h3><button onClick={() => setHistoryTask(null)} className="text-gray-400 hover:text-red-500"><span className="material-symbols-outlined">close</span></button></div>
            <div className="p-6">
                <div className="flex flex-col gap-2 mb-6"><h4 className="text-base font-bold text-gray-900 dark:text-white leading-snug">{historyTask.title}</h4><span className="text-xs font-mono font-bold text-gray-400 tracking-wider">ID: #{historyTask.id}</span></div>
                <div className="space-y-6 relative pl-2 max-h-[400px] overflow-y-auto custom-scrollbar">
                    <div className="absolute left-3.5 top-2 bottom-4 w-px bg-gray-100 dark:bg-gray-800"></div>
                    {mockHistory.map((item) => (
                        <div key={item.id} className="flex gap-4 relative">
                            <div className={`size-7 rounded-full border-2 border-white dark:border-gray-900 shadow-sm flex items-center justify-center text-[10px] font-bold z-10 ${item.type === 'create' ? 'bg-green-100 text-green-700' : item.type === 'update' ? 'bg-blue-100 text-blue-700' : item.type === 'move' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'}`}>{item.user.charAt(0)}</div>
                            <div className="flex-1"><p className="text-sm text-gray-900 dark:text-gray-200"><span className="font-bold">{item.user}</span> {item.action}</p><span className="text-[10px] text-gray-400 font-black uppercase tracking-widest">{item.time}</span></div>
                        </div>
                    ))}
                </div>
                <button onClick={() => setHistoryTask(null)} className="w-full mt-8 py-3 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-bold text-sm hover:bg-gray-200 transition-colors">Fechar</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {taskToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-sm overflow-hidden transform scale-100 transition-all border border-gray-200 dark:border-gray-700">
            <div className="p-6 text-center flex flex-col items-center gap-4"><div className="size-14 rounded-full bg-red-50 dark:bg-red-900/20 text-red-500 flex items-center justify-center mb-2"><span className="material-symbols-outlined text-3xl">delete</span></div><h3 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">Excluir Tarefa?</h3><p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Você tem certeza que deseja excluir a tarefa <span className="text-gray-900 dark:text-white font-bold">"{taskToDelete.title}"</span>?</p><div className="grid grid-cols-2 gap-3 w-full mt-4"><button onClick={() => setTaskToDelete(null)} className="w-full py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 font-bold text-sm hover:bg-gray-50 transition-colors">Cancelar</button><button onClick={handleDeleteConfirm} className="w-full py-3 rounded-xl bg-red-600 text-white font-bold text-sm hover:bg-red-700 shadow-lg transition-all">Sim, excluir</button></div></div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden transform scale-100 transition-all border border-gray-200 dark:border-gray-700">
            <div className="px-8 py-5 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-white dark:bg-gray-900 sticky top-0 z-10"><div className="flex items-center gap-3"><span className="bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 px-2 py-1 rounded-md text-xs font-mono font-bold">#{editingTask.id}</span><div className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${editingTask.status === 'Concluída' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-gray-100 text-gray-600 border-gray-200'}`}>{editingTask.status}</div></div><div className="flex items-center gap-2"><button type="button" onClick={(e) => handleHistoryClick(e, editingTask)} className="text-gray-400 hover:text-blue-500 p-2 hover:bg-blue-50 rounded-lg transition-colors"><span className="material-symbols-outlined">history</span></button><button onClick={() => setEditingTask(null)} className="ml-2 text-gray-400 hover:text-red-500 p-2 hover:bg-red-50 rounded-lg transition-colors"><span className="material-symbols-outlined">close</span></button></div></div>
            <form onSubmit={handleSaveEdit} className="flex-1 flex flex-col md:flex-row overflow-hidden">
                <div className="flex-1 overflow-y-auto p-8 border-r border-gray-100 dark:border-gray-800 scrollbar-thin">
                    <input type="text" value={editingTask.title} onChange={(e) => setEditingTask({...editingTask, title: e.target.value})} className="w-full text-3xl font-black text-gray-900 dark:text-white placeholder:text-gray-300 border-none focus:ring-0 px-0 bg-transparent mb-6" placeholder="Título da Tarefa" required />
                    <div className="mb-8 group"><div className="flex items-center gap-2 mb-2 text-gray-900 dark:text-white font-bold text-sm"><span className="material-symbols-outlined text-[20px] text-gray-400">description</span>Descrição</div><div className="bg-gray-50/50 dark:bg-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800 border border-transparent hover:border-gray-200 dark:hover:border-gray-700 rounded-xl transition-all"><textarea value={editingTask.observation || ''} onChange={(e) => setEditingTask({...editingTask, observation: e.target.value})} className="w-full bg-transparent border-none focus:ring-0 p-4 min-h-[120px] text-gray-700 dark:text-gray-300 text-sm leading-relaxed resize-y" placeholder="Adicione uma descrição detalhada..." /></div></div>
                    <div className="mb-8"><div className="flex items-center justify-between mb-3"><div className="flex items-center gap-2 text-gray-900 dark:text-white font-bold text-sm"><span className="material-symbols-outlined text-[20px] text-gray-400">check_box</span>Checklist</div><span className="text-xs font-bold text-gray-400">{checklistItems.filter(i => i.done).length}/{checklistItems.length}</span></div><div className="w-full bg-gray-100 dark:bg-gray-800 h-1.5 rounded-full mb-4 overflow-hidden"><div className="bg-blue-500 h-full transition-all duration-300" style={{ width: `${checklistItems.length > 0 ? (checklistItems.filter(i => i.done).length / checklistItems.length) * 100 : 0}%` }}></div></div><div className="space-y-2">{checklistItems.map((item) => (<div key={item.id} className="flex items-start gap-3 group"><input type="checkbox" checked={item.done} onChange={() => toggleChecklistItem(item.id)} className="mt-1 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer" /><input type="text" value={item.text} onChange={(e) => setChecklistItems(prev => prev.map(i => i.id === item.id ? {...i, text: e.target.value} : i))} className={`flex-1 bg-transparent border-none p-0 text-sm focus:ring-0 ${item.done ? 'text-gray-400 line-through' : 'text-gray-700 dark:text-gray-300'}`} /><button type="button" onClick={() => removeChecklistItem(item.id)} className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><span className="material-symbols-outlined text-[18px]">close</span></button></div>))}<button type="button" onClick={addChecklistItem} className="flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-gray-900 mt-3 py-1"><span className="material-symbols-outlined text-[18px]">add</span> Adicionar item</button></div></div>
                    <div><div className="flex items-center gap-2 mb-4 text-gray-900 dark:text-white font-bold text-sm"><span className="material-symbols-outlined text-[20px] text-gray-400">history</span>Histórico de Atividades</div><div className="space-y-6 relative pl-2"><div className="absolute left-3.5 top-2 bottom-4 w-px bg-gray-100 dark:bg-gray-800"></div>{mockHistory.map((item) => (<div key={item.id} className="flex gap-4 relative"><div className={`size-7 rounded-full border-2 border-white dark:border-gray-900 shadow-sm flex items-center justify-center text-[10px] font-bold z-10 ${item.type === 'create' ? 'bg-green-100 text-green-700' : item.type === 'update' ? 'bg-blue-100 text-blue-700' : item.type === 'move' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'}`}>{item.user.charAt(0)}</div><div className="flex-1"><p className="text-sm text-gray-900 dark:text-gray-200"><span className="font-bold">{item.user}</span> {item.action}</p><span className="text-xs text-gray-400 font-medium">{item.time}</span></div></div>))}</div></div>
                </div>
                <div className="w-full md:w-80 bg-gray-50/50 dark:bg-gray-800/20 p-6 flex flex-col gap-6 border-l border-gray-100 dark:border-gray-800 overflow-y-auto">
                    <div className="flex flex-col gap-2"><label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Status</label><select value={editingTask.status} onChange={(e) => setEditingTask({...editingTask, status: e.target.value as any})} className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm font-semibold text-gray-700 dark:text-gray-200 outline-none shadow-sm"><option value="Pendente">A Fazer</option><option value="Em Andamento">Em Andamento</option><option value="Concluída">Concluída</option></select></div>
                    <div className="flex flex-col gap-2"><label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Prioridade</label><select value={editingTask.priority} onChange={(e) => setEditingTask({...editingTask, priority: e.target.value as any})} className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm font-semibold text-gray-700 dark:text-gray-200 outline-none shadow-sm"><option value="Baixa">Baixa</option><option value="Média">Média</option><option value="Alta">Alta</option><option value="Crítica">Crítica</option></select></div>
                    <div className="flex flex-col gap-2"><label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Departamento</label><select value={editingTask.department} onChange={(e) => setEditingTask({...editingTask, department: e.target.value})} className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm font-semibold text-gray-700 dark:text-gray-200 outline-none shadow-sm"><option>TI</option><option>Compras</option><option>Financeiro</option><option>Manutenção</option><option>Geral</option></select></div>
                    <div className="flex flex-col gap-2"><label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Data de Entrega</label><input type="date" value={editingTask.date.includes('-') ? editingTask.date : ''} onChange={(e) => setEditingTask({...editingTask, date: e.target.value})} className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 outline-none shadow-sm" /></div>
                    <div className="h-px bg-gray-200 dark:bg-gray-800 w-full"></div>
                    <div className="flex flex-col gap-2"><label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Responsáveis</label><div className="flex flex-wrap gap-2 mb-1">{editingTask.assignee.map((name) => (<div key={name} className="flex items-center gap-1 pl-1 pr-2 py-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full text-xs font-bold text-gray-700 dark:text-gray-300 shadow-sm"><div className="size-5 rounded-full bg-primary/10 text-primary flex items-center justify-center border border-primary/20 text-[10px]">{name.charAt(0)}</div>{name}<button type="button" onClick={() => handleRemoveEditAssignee(name)} className="ml-1 text-gray-400 hover:text-red-500"><span className="material-symbols-outlined text-[14px]">close</span></button></div>))}<div className="relative"><input type="text" value={editAssigneeInput} onChange={(e) => setEditAssigneeInput(e.target.value)} onKeyDown={handleEditAssigneeKeyDown} className="w-full pl-3 pr-10 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm font-medium text-gray-700 dark:text-white outline-none shadow-sm" placeholder="Adicionar..." /><button type="button" onClick={handleAddEditAssignee} disabled={!editAssigneeInput.trim()} className="absolute right-2 top-1/2 -translate-y-1/2 text-primary hover:text-primary-hover disabled:text-gray-300"><span className="material-symbols-outlined text-[18px]">add_circle</span></button></div></div></div>
                    <div className="mt-auto pt-6 flex flex-col gap-3"><button type="submit" className="w-full py-3 text-sm font-bold text-white bg-primary hover:bg-primary-hover rounded-xl transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center gap-2"><span className="material-symbols-outlined text-[18px]">save</span>Salvar Alterações</button></div>
                </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tasks;