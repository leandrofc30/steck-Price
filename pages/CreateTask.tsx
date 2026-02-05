import React, { useState } from 'react';
import { Task } from '../types';

interface CreateTaskProps {
  onSave: (task: Task) => void;
  onCancel: () => void;
}

const CreateTask: React.FC<CreateTaskProps> = ({ onSave, onCancel }) => {
  // Local state for the assignee input field
  const [assigneeInput, setAssigneeInput] = useState('');
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);

  const [formData, setFormData] = useState<{
    title: string;
    department: string;
    priority: 'Alta' | 'Média' | 'Baixa' | 'Crítica';
    date: string;
    assignees: string[]; // Changed to array
    description: string;
    subTags: string[];
  }>({
    title: '',
    department: 'Manutenção',
    priority: 'Média',
    date: '',
    assignees: ['Carlos Silva'], // Default array
    description: '',
    subTags: ['Operacional']
  });

  const templates = [
    {
      id: 'tpl-1',
      name: 'Manutenção Preventiva',
      description: 'Checklist padrão para manutenção de maquinário.',
      icon: 'build',
      color: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400',
      data: {
        title: 'Manutenção Preventiva - [Equipamento]',
        department: 'Manutenção',
        priority: 'Alta' as const,
        description: '**Equipamento:** \n**Localização:** \n\n**Procedimentos:**\n- [ ] Verificar níveis de óleo\n- [ ] Limpar filtros\n- [ ] Testar funcionamento\n\n**Observações:**',
        subTags: ['Preventiva', 'Máquinas'],
        assignees: ['Carlos Silva']
      }
    },
    {
      id: 'tpl-2',
      name: 'Bug Report',
      description: 'Template para reportar erros no sistema.',
      icon: 'bug_report',
      color: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
      data: {
        title: '[BUG] - ',
        department: 'TI',
        priority: 'Crítica' as const,
        description: '**Ambiente:** Produção\n\n**Passos para reproduzir:**\n1. \n2. \n3. \n\n**Comportamento Esperado:**\n\n**Comportamento Atual:**',
        subTags: ['Bug', 'Hotfix'],
        assignees: ['Roberto Silva']
      }
    },
    {
      id: 'tpl-3',
      name: 'Reunião Mensal',
      description: 'Pauta e estrutura para reuniões de alinhamento.',
      icon: 'groups',
      color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
      data: {
        title: 'Reunião de Alinhamento - [Mês]',
        department: 'Geral',
        priority: 'Média' as const,
        description: '**Pauta:**\n1. Resultados do mês anterior\n2. OKRs\n3. Feedback da equipe\n\n**Participantes:**\n- \n- ',
        subTags: ['Reunião', 'Gestão'],
        assignees: []
      }
    },
    {
      id: 'tpl-4',
      name: 'Onboarding',
      description: 'Processo de entrada de novos colaboradores.',
      icon: 'person_add',
      color: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
      data: {
        title: 'Onboarding: [Nome]',
        department: 'Recursos Humanos',
        priority: 'Alta' as const,
        description: '**Data de Início:** \n\n**Checklist:**\n- [ ] Acesso ao e-mail\n- [ ] Acesso ao Jira\n- [ ] Entrega de notebook\n- [ ] Apresentação ao time',
        subTags: ['RH', 'Onboarding'],
        assignees: ['Ana Costa']
      }
    }
  ];

  const handleApplyTemplate = (template: typeof templates[0]) => {
    setFormData(prev => ({
        ...prev,
        ...template.data,
        date: prev.date // Keep existing date if selected, or leave empty
    }));
    setIsTemplateModalOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newTask: Task = {
      id: `STK-${Math.floor(Math.random() * 9000) + 1000}`,
      title: formData.title || 'Nova Tarefa',
      department: formData.department || 'Geral',
      priority: formData.priority,
      status: 'Pendente',
      date: formData.date ? new Date(formData.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) : new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
      assignee: formData.assignees.length > 0 ? formData.assignees : ['Pendente'],
      observation: formData.description,
      progress: 0,
      checklist: {
        completed: 0,
        total: 5
      }
    };
    onSave(newTask);
  };

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAddAssignee = () => {
    if (assigneeInput.trim() && !formData.assignees.includes(assigneeInput.trim())) {
      setFormData(prev => ({
        ...prev,
        assignees: [...prev.assignees, assigneeInput.trim()]
      }));
      setAssigneeInput('');
    }
  };

  const handleRemoveAssignee = (name: string) => {
    setFormData(prev => ({
      ...prev,
      assignees: prev.assignees.filter(a => a !== name)
    }));
  };

  const handleKeyDownAssignee = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddAssignee();
    }
  };

  return (
    <div className="flex flex-col flex-1 w-full animate-in fade-in slide-in-from-bottom-2 duration-300 pb-8 relative">
      {/* Breadcrumbs */}
      <div className="flex flex-wrap gap-2 pb-4 items-center text-sm">
        <button onClick={onCancel} className="text-gray-500 hover:text-primary transition-colors font-medium dark:text-gray-400 dark:hover:text-primary">Home</button>
        <span className="material-symbols-outlined text-gray-400 text-sm">chevron_right</span>
        <button onClick={onCancel} className="text-gray-500 hover:text-primary transition-colors font-medium dark:text-gray-400 dark:hover:text-primary">Tarefas</button>
        <span className="material-symbols-outlined text-gray-400 text-sm">chevron_right</span>
        <span className="text-gray-900 font-semibold dark:text-white">Nova Tarefa</span>
      </div>

      {/* Page Heading */}
      <div className="flex flex-wrap justify-between items-end gap-3 pb-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-white leading-tight tracking-tight">Criação de Tarefa Avançada</h1>
          <p className="text-gray-500 dark:text-gray-400">Preencha os dados abaixo para criar uma nova solicitação.</p>
        </div>
        <div className="flex gap-3">
          <button 
            type="button"
            onClick={() => setIsTemplateModalOpen(true)}
            className="hidden md:flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-all shadow-sm"
          >
            <span className="material-symbols-outlined text-[20px]">history</span>
            Carregar Modelo
          </button>
        </div>
      </div>

      {/* Main Form Container */}
      <form onSubmit={handleSubmit} className="flex flex-col lg:flex-row gap-6">
        
        {/* Left Column: Primary Content */}
        <div className="flex-1 flex flex-col gap-6">
          
          {/* Smart Title Input */}
          <div className="bg-white dark:bg-gray-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800 group focus-within:ring-2 focus-within:ring-primary/10 focus-within:border-primary/50 transition-all">
            <label className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-gray-900 dark:text-gray-100 uppercase tracking-wide">Título da Tarefa</p>
                <div className="flex items-center gap-1 text-primary text-xs font-medium bg-primary/5 dark:bg-primary/20 px-2 py-1 rounded-full border border-primary/10 dark:border-primary/30">
                  <span className="material-symbols-outlined text-[14px]">auto_awesome</span>
                  IA Suggestions Active
                </div>
              </div>
              <div className="relative">
                <input 
                  type="text" 
                  value={formData.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  className="w-full text-lg font-medium text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-600 border-0 border-b-2 border-gray-200 dark:border-gray-700 focus:border-primary focus:ring-0 px-0 py-3 bg-transparent transition-colors" 
                  placeholder="Ex: Manutenção Preventiva no Setor B..." 
                  required
                />
                <div className="absolute right-0 top-1/2 -translate-y-1/2 hidden group-focus-within:block text-gray-400 text-xs">
                  Press Enter to next
                </div>
              </div>
            </label>
          </div>

          {/* Rich Text Description */}
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800 flex flex-col overflow-hidden transition-shadow hover:shadow-md">
            <div className="bg-gray-50 dark:bg-gray-800 px-4 py-2 border-b border-gray-100 dark:border-gray-700 flex gap-2 items-center">
              {['format_bold', 'format_italic', 'format_list_bulleted', 'link'].map((icon, i) => (
                <button key={i} type="button" className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 transition-colors">
                  <span className="material-symbols-outlined text-[20px]">{icon}</span>
                </button>
              ))}
              <div className="w-px h-4 bg-gray-300 dark:bg-gray-600 mx-1"></div>
              <div className="flex-1"></div>
              <span className="text-xs text-gray-400 font-medium">Markdown Supported</span>
            </div>
            <textarea 
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              className="w-full min-h-[280px] p-6 text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-900 border-none focus:ring-0 resize-y text-base font-normal leading-relaxed placeholder:text-gray-400 dark:placeholder:text-gray-600" 
              placeholder="Descreva os detalhes da tarefa aqui. Use **negrito** para ênfase e - listas para tópicos..."
            ></textarea>
          </div>

          {/* Drag and Drop Attachments */}
          <div className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl p-8 flex flex-col items-center justify-center gap-3 text-center bg-gray-50/50 dark:bg-gray-800/20 hover:bg-gray-50 dark:hover:bg-gray-800 hover:border-primary/50 transition-all cursor-pointer group">
            <div className="size-12 rounded-full bg-white dark:bg-gray-800 shadow-sm flex items-center justify-center text-primary group-hover:scale-110 transition-transform duration-200">
              <span className="material-symbols-outlined">cloud_upload</span>
            </div>
            <div>
              <p className="text-gray-900 dark:text-white font-medium group-hover:text-primary transition-colors">Clique para enviar ou arraste arquivos</p>
              <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">SVG, PNG, JPG ou GIF (max. 10MB)</p>
            </div>
            <input type="file" className="hidden" />
          </div>
        </div>

        {/* Right Column: Meta & Settings */}
        <div className="w-full lg:w-[360px] flex flex-col gap-6">
          
          {/* Card: Key Details */}
          <div className="bg-white dark:bg-gray-900 p-5 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800 flex flex-col gap-6 sticky top-6">
            
            {/* Priority Selector */}
            <div>
              <label className="block text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wide mb-3">Prioridade</label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'Baixa', color: 'peer-checked:bg-green-100 peer-checked:text-green-700 peer-checked:border-green-500 dark:peer-checked:bg-green-900/40 dark:peer-checked:text-green-300' },
                  { id: 'Média', color: 'peer-checked:bg-yellow-100 peer-checked:text-yellow-700 peer-checked:border-yellow-500 dark:peer-checked:bg-yellow-900/40 dark:peer-checked:text-yellow-300' },
                  { id: 'Alta', color: 'peer-checked:bg-orange-100 peer-checked:text-orange-700 peer-checked:border-orange-500 dark:peer-checked:bg-orange-900/40 dark:peer-checked:text-orange-300' },
                  { id: 'Crítica', color: 'peer-checked:bg-purple-100 peer-checked:text-purple-700 peer-checked:border-purple-500 dark:peer-checked:bg-purple-900/40 dark:peer-checked:text-purple-300' }
                ].map((p) => (
                  <label key={p.id} className="cursor-pointer group relative">
                    <input 
                      type="radio" 
                      name="priority" 
                      className="peer sr-only" 
                      checked={formData.priority === p.id}
                      onChange={() => handleChange('priority', p.id)}
                    />
                    <div className={`h-10 rounded-lg bg-gray-50 dark:bg-gray-800 border border-transparent flex items-center justify-center transition-all hover:bg-gray-100 dark:hover:bg-gray-700 ${p.color}`}>
                      <span className="text-[10px] md:text-xs font-bold text-gray-500 dark:text-gray-400 peer-checked:text-inherit">{p.id}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Date & Time */}
            <div>
              <label className="block text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wide mb-3">Prazo Limite</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="material-symbols-outlined text-gray-400 dark:text-gray-500 text-[20px]">calendar_today</span>
                  </div>
                  <input 
                    type="date" 
                    value={formData.date}
                    onChange={(e) => handleChange('date', e.target.value)}
                    className="block w-full pl-10 pr-3 py-2.5 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-primary focus:border-primary transition-colors"
                  />
                </div>
                <div className="relative w-32">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="material-symbols-outlined text-gray-400 dark:text-gray-500 text-[20px]">schedule</span>
                  </div>
                  <input 
                    type="time" 
                    className="block w-full pl-10 pr-3 py-2.5 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-primary focus:border-primary transition-colors"
                  />
                </div>
              </div>
            </div>

            {/* Area Selection */}
            <div>
              <label className="block text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wide mb-3">Área Responsável</label>
              <div className="relative">
                <select 
                  value={formData.department}
                  onChange={(e) => handleChange('department', e.target.value)}
                  className="block w-full pl-3 pr-10 py-2.5 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-primary focus:border-primary appearance-none cursor-pointer"
                >
                  <option>Manutenção</option>
                  <option>TI</option>
                  <option>Recursos Humanos</option>
                  <option>Financeiro</option>
                  <option>Compras</option>
                  <option>Geral</option>
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-500">
                  <span className="material-symbols-outlined">expand_more</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {formData.subTags.map(tag => (
                   <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-800">
                    {tag}
                    <button type="button" className="text-blue-400 hover:text-blue-600 rounded-full hover:bg-blue-100 dark:hover:bg-blue-900">
                      <span className="material-symbols-outlined text-[14px]">close</span>
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Assignees (Multiple) */}
            <div>
              <label className="block text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wide mb-3">Atribuído a</label>
              
              {/* Assignee Chips */}
              <div className="flex flex-wrap gap-2 mb-2">
                {formData.assignees.map((assignee) => (
                  <div key={assignee} className="flex items-center gap-1 pl-1 pr-2 py-1 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full text-xs font-bold text-gray-700 dark:text-gray-300">
                    <div className="size-5 rounded-full bg-primary/10 text-primary flex items-center justify-center border border-primary/20 text-[10px]">
                      {assignee.charAt(0)}
                    </div>
                    {assignee}
                    <button 
                      type="button" 
                      onClick={() => handleRemoveAssignee(assignee)}
                      className="ml-1 text-gray-400 hover:text-red-500 rounded-full"
                    >
                      <span className="material-symbols-outlined text-[14px]">close</span>
                    </button>
                  </div>
                ))}
              </div>

              {/* Input for new assignee */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input 
                    type="text"
                    value={assigneeInput}
                    onChange={(e) => setAssigneeInput(e.target.value)}
                    onKeyDown={handleKeyDownAssignee}
                    className="w-full pl-3 pr-8 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-primary focus:border-primary transition-colors"
                    placeholder="Adicionar responsável..."
                  />
                  <button 
                    type="button" 
                    onClick={handleAddAssignee}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-primary hover:text-primary-hover"
                    disabled={!assigneeInput.trim()}
                  >
                    <span className="material-symbols-outlined text-[20px]">add_circle</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="h-px bg-gray-100 dark:bg-gray-800 w-full my-1"></div>

            {/* Integrations */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-gray-500 dark:text-gray-400">calendar_month</span>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Sync Google Calendar</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" defaultChecked />
                <div className="w-9 h-5 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-3 pt-4">
              <button type="submit" className="w-full flex justify-center items-center gap-2 bg-primary hover:bg-primary-hover text-white font-bold py-3.5 px-6 rounded-lg shadow-lg hover:shadow-red-500/20 transition-all transform hover:-translate-y-0.5">
                <span className="material-symbols-outlined">add_task</span>
                Criar Tarefa
              </button>
              <div className="flex gap-3">
                <button type="button" className="flex-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white font-medium py-3 px-4 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  Salvar Rascunho
                </button>
                <button type="button" onClick={onCancel} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-500 hover:text-red-600 font-medium py-3 px-4 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors">
                  <span className="material-symbols-outlined">delete</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      </form>

      {/* Template Selection Modal */}
      {isTemplateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden transform scale-100 transition-all border border-gray-200 dark:border-gray-800">
                <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/50">
                    <h3 className="text-lg font-black text-gray-900 dark:text-white tracking-tight">Selecionar Modelo de Tarefa</h3>
                    <button onClick={() => setIsTemplateModalOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
                        <span className="material-symbols-outlined">close</span>
                    </button>
                </div>
                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {templates.map(tpl => (
                        <button 
                            key={tpl.id}
                            onClick={() => handleApplyTemplate(tpl)}
                            className="flex flex-col items-start p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-primary/50 dark:hover:border-primary/50 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all group text-left"
                        >
                            <div className={`p-3 rounded-lg ${tpl.color} mb-3 group-hover:scale-110 transition-transform`}>
                                <span className="material-symbols-outlined">{tpl.icon}</span>
                            </div>
                            <h4 className="font-bold text-gray-900 dark:text-white mb-1">{tpl.name}</h4>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{tpl.description}</p>
                        </button>
                    ))}
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default CreateTask;