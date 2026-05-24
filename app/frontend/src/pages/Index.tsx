import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '@/lib/client';
import { Button } from '@/components/ui/button';
import { Plus, Sparkles, Code2, Eye, Trash2, LogIn, Send, LayoutTemplate, Rocket, Upload, X, Image as ImageIcon, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

// 模板数据（从 Workspace 复制）
const TEMPLATES = [
  {
    id: 1,
    name: '登录页面',
    description: '现代化的用户登录界面，包含表单验证和动画效果',
    category: '落地页',
    icon: '🔐',
  },
  {
    id: 2,
    name: '计算器应用',
    description: '功能完整的计算器，支持基本运算',
    category: '工具',
    icon: '🧮',
  },
  {
    id: 3,
    name: '待办事项列表',
    description: '简洁的 TODO 应用，支持添加、删除和标记完成',
    category: '效率',
    icon: '✅',
  },
  {
    id: 4,
    name: '天气卡片',
    description: '展示天气信息的精美卡片组件',
    category: '组件',
    icon: '🌤️',
  },
  {
    id: 5,
    name: '个人作品集',
    description: '展示个人项目和技能的简约作品集页面',
    category: '落地页',
    icon: '💼',
  },
  {
    id: 6,
    name: '数据仪表盘',
    description: '展示关键指标的现代化仪表盘界面',
    category: '仪表盘',
    icon: '📊',
  }
];

interface Project {
  id: number;
  name: string;
  description: string;
  status: string;
  created_at: string;
}

export default function Index() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  
  // AI 对话相关状态
  const [aiInput, setAiInput] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // 模板市场相关状态
  const [showTemplates, setShowTemplates] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const res = await client.auth.me();
      if (res.data) {
        setUser(res.data);
        loadProjects();
      } else {
        setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  };

  const loadProjects = async () => {
    try {
      const res = await client.entities.projects.query({
        query: {},
        sort: '-created_at',
        limit: 50,
      });
      setProjects(res.data?.items || []);
    } catch (e: any) {
      toast.error('Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = () => {
    client.auth.toLogin();
  };

  const handleCreateProject = async () => {
    if (!newProjectName.trim()) {
      toast.error('Please enter a project name');
      return;
    }
    setCreating(true);
    try {
      const res = await client.entities.projects.create({
        data: {
          name: newProjectName.trim(),
          description: '',
          status: 'active',
        },
      });
      if (res.data) {
        navigate(`/workspace/${res.data.id}`);
      }
    } catch (e: any) {
      toast.error('Failed to create project');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteProject = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this project?')) return;
    try {
      await client.entities.projects.delete({ id: String(id) });
      setProjects(projects.filter((p) => p.id !== id));
      toast.success('Project deleted');
    } catch {
      toast.error('Failed to delete project');
    }
  };

  // 图片上传处理
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('请上传图片文件');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('图片大小不能超过 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedImage(reader.result as string);
      toast.success('图片上传成功');
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setUploadedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // AI 快速提问 - 直接创建工作区并开始对话
  const handleAiQuickStart = async () => {
    if ((!aiInput.trim() && !uploadedImage) || aiGenerating) return;

    setAiGenerating(true);
    
    try {
      // 创建新项目
      const projectName = aiInput.trim().substring(0, 30) || 'AI生成的项目';
      const res = await client.entities.projects.create({
        data: {
          name: projectName,
          description: aiInput.trim() || '通过 AI 创建',
          status: 'active',
        },
      });

      if (res.data) {
        // 跳转到工作区，并传递初始消息
        navigate(`/workspace/${res.data.id}`, {
          state: {
            initialMessage: aiInput,
            initialImage: uploadedImage
          }
        });
      }
    } catch (e: any) {
      toast.error('创建项目失败');
      setAiGenerating(false);
    }
  };

  // 使用模板 - 创建新项目并加载模板
  const useTemplate = async (template: any) => {
    try {
      setCreating(true);
      // 创建新项目
      const res = await client.entities.projects.create({
        data: {
          name: `${template.name} - 模板`,
          description: template.description,
          status: 'active',
        },
      });

      if (res.data) {
        setShowTemplates(false);
        // 跳转到工作区
        navigate(`/workspace/${res.data.id}`, {
          state: {
            templateId: template.id
          }
        });
        toast.success(`已创建「${template.name}」项目`);
      }
    } catch (e: any) {
      toast.error('创建项目失败');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-purple-500"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        {/* 头部导航 */}
        <header className="border-b border-gray-200 bg-white/80 backdrop-blur-xl sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="https://mgx-backend-cdn.metadl.com/generate/images/1260942/2026-05-24/pe3tzqiaagsq/logo-codeforge-ai.png"
                alt="CodeForge AI"
                className="w-8 h-8"
              />
              <span className="text-xl font-semibold text-gray-900">
                CodeForge AI
              </span>
            </div>
            <Button
              onClick={handleLogin}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              <LogIn className="w-4 h-4 mr-2" />
              登录
            </Button>
          </div>
        </header>

        {/* 主内容区 - 居中布局 */}
        <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
          <div className="w-full max-w-4xl mx-auto">
            {/* Logo 和标题 */}
            <div className="text-center mb-12">
              <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                CodeForge AI
              </h1>
              <p className="text-lg text-gray-600">
                AI 驱动的代码生成助手，让开发更简单
              </p>
            </div>

            {/* AI 对话框 - 类似豆包/千问 */}
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 mb-8">
              {/* 图片预览 */}
              {uploadedImage && (
                <div className="mb-4 relative inline-block">
                  <img src={uploadedImage} alt="Uploaded" className="max-h-32 rounded-lg border border-gray-200" />
                  <button
                    onClick={removeImage}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center hover:bg-red-600 transition-colors shadow-md"
                  >
                    <X className="w-3 h-3 text-white" />
                  </button>
                </div>
              )}
              
              <div className="flex gap-3">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                  accept="image/*"
                  className="hidden"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={aiGenerating}
                  className="text-gray-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg px-3 shrink-0"
                  title="上传图片"
                >
                  <ImageIcon className="w-5 h-5" />
                </Button>
                <input
                  type="text"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAiQuickStart()}
                  placeholder={uploadedImage ? "描述你想要的效果..." : "有什么可以帮你的？"}
                  disabled={aiGenerating}
                  className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 disabled:opacity-50 transition-all"
                />
                <Button
                  onClick={handleAiQuickStart}
                  disabled={aiGenerating || (!aiInput.trim() && !uploadedImage)}
                  className="bg-purple-600 hover:bg-purple-700 text-white rounded-lg px-6 transition-all"
                >
                  {aiGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                </Button>
              </div>
              
              {/* 快捷提示 */}
              <div className="mt-4 flex flex-wrap gap-2 text-xs text-gray-500">
                <span>试试：</span>
                <button onClick={() => setAiInput('创建一个现代化的登录页面')} className="px-3 py-1.5 bg-gray-100 hover:bg-purple-50 hover:text-purple-600 rounded-full transition-colors">登录页面</button>
                <button onClick={() => setAiInput('帮我做一个待办事项列表应用')} className="px-3 py-1.5 bg-gray-100 hover:bg-purple-50 hover:text-purple-600 rounded-full transition-colors">待办列表</button>
                <button onClick={() => setAiInput('生成一个数据仪表盘')} className="px-3 py-1.5 bg-gray-100 hover:bg-purple-50 hover:text-purple-600 rounded-full transition-colors">数据仪表盘</button>
                <button onClick={() => fileInputRef.current?.click()} className="px-3 py-1.5 bg-gray-100 hover:bg-purple-50 hover:text-purple-600 rounded-full transition-colors">📷 上传图片</button>
              </div>
            </div>

            {/* 功能卡片 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
              <button
                onClick={() => setShowTemplates(true)}
                className="group bg-white border border-gray-200 rounded-xl p-6 hover:border-purple-300 hover:shadow-md transition-all text-left"
              >
                <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center mb-3 group-hover:bg-purple-100 transition-colors">
                  <LayoutTemplate className="w-5 h-5 text-purple-600" />
                </div>
                <h3 className="text-base font-semibold mb-1 text-gray-900">📦 模板市场</h3>
                <p className="text-sm text-gray-500">浏览预置模板，快速开始</p>
              </button>

              <button
                onClick={() => toast.info('请先创建项目后再使用部署功能')}
                className="group bg-white border border-gray-200 rounded-xl p-6 hover:border-green-300 hover:shadow-md transition-all text-left"
              >
                <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center mb-3 group-hover:bg-green-100 transition-colors">
                  <Rocket className="w-5 h-5 text-green-600" />
                </div>
                <h3 className="text-base font-semibold mb-1 text-gray-900">🚀 一键部署</h3>
                <p className="text-sm text-gray-500">快速部署到云平台</p>
              </button>

              <button
                onClick={handleLogin}
                className="group bg-white border border-gray-200 rounded-xl p-6 hover:border-blue-300 hover:shadow-md transition-all text-left"
              >
                <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center mb-3 group-hover:bg-blue-100 transition-colors">
                  <Code2 className="w-5 h-5 text-blue-600" />
                </div>
                <h3 className="text-base font-semibold mb-1 text-gray-900">✨ 新建项目</h3>
                <p className="text-sm text-gray-500">从头开始创建项目</p>
              </button>
            </div>
          </div>
        </main>

        {/* 模板市场弹窗 */}
        {showTemplates && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-gray-200 rounded-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden shadow-xl">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">📦 项目模板市场</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowTemplates(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
              
              <div className="p-6 overflow-y-auto max-h-[calc(80vh-80px)]">
                <div className="text-center py-12 text-gray-500">
                  <LayoutTemplate className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p className="text-lg mb-2">模板市场即将上线</p>
                  <p className="text-sm">登录后即可浏览和使用所有模板</p>
                  <Button
                    onClick={() => {
                      setShowTemplates(false);
                      handleLogin();
                    }}
                    className="mt-6 bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    <LogIn className="w-4 h-4 mr-2" />
                    立即登录
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      {/* Header */}
      <header className="border-b border-white/5 bg-[#0a0a0f]/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="https://mgx-backend-cdn.metadl.com/generate/images/1260942/2026-05-24/pe3tzqiaagsq/logo-codeforge-ai.png"
              alt="CodeForge AI"
              className="w-8 h-8"
            />
            <span className="text-xl font-semibold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
              CodeForge AI
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              onClick={() => setShowTemplates(true)}
              className="text-gray-400 hover:text-purple-400 hover:bg-purple-500/10"
            >
              <LayoutTemplate className="w-4 h-4 mr-2" />
              模板市场
            </Button>
            <Button
              variant="ghost"
              onClick={() => toast.info('请先创建或打开一个项目')}
              className="text-gray-400 hover:text-green-400 hover:bg-green-500/10"
            >
              <Rocket className="w-4 h-4 mr-2" />
              一键部署
            </Button>
            <Button
              onClick={() => setShowCreateModal(true)}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              新建项目
            </Button>
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 flex items-center justify-center text-sm font-medium">
              {user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
          </div>
        </div>
      </header>

      {/* Dashboard Content */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* AI 快速提问框 */}
        <div className="mb-12">
          <div className="bg-[#1a1a2e]/60 border border-white/5 rounded-2xl p-6 backdrop-blur-xl">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              AI 快速开始 - 告诉我你想做什么？
            </h3>
            
            {/* 图片预览 */}
            {uploadedImage && (
              <div className="mb-4 relative inline-block">
                <img src={uploadedImage} alt="Uploaded" className="max-h-32 rounded-lg border border-white/10" />
                <button
                  onClick={removeImage}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                >
                  <X className="w-3 h-3 text-white" />
                </button>
              </div>
            )}
            
            <div className="flex gap-3">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageUpload}
                accept="image/*"
                className="hidden"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={aiGenerating}
                className="text-gray-400 hover:text-purple-400 hover:bg-purple-500/10 rounded-xl px-3 shrink-0"
                title="上传图片"
              >
                <ImageIcon className="w-5 h-5" />
              </Button>
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAiQuickStart()}
                placeholder={uploadedImage ? "描述你想要的效果..." : "例如：创建一个计算器应用、帮我做一个待办事项列表..."}
                disabled={aiGenerating}
                className="flex-1 bg-[#0a0a0f] border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 disabled:opacity-50"
              />
              <Button
                onClick={handleAiQuickStart}
                disabled={aiGenerating || (!aiInput.trim() && !uploadedImage)}
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-xl px-6"
              >
                {aiGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </Button>
            </div>
            
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-gray-500">
              <span>💡 快速尝试：</span>
              <button onClick={() => setAiInput('创建一个现代化的登录页面')} className="hover:text-purple-400 transition-colors">登录页面</button>
              <span>•</span>
              <button onClick={() => setAiInput('帮我做一个待办事项列表应用')} className="hover:text-purple-400 transition-colors">待办列表</button>
              <span>•</span>
              <button onClick={() => setAiInput('生成一个数据仪表盘')} className="hover:text-purple-400 transition-colors">数据仪表盘</button>
              <span>•</span>
              <button onClick={() => fileInputRef.current?.click()} className="hover:text-purple-400 transition-colors">📷 上传图片</button>
            </div>
          </div>
        </div>

        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">我的项目</h2>
          <p className="text-gray-400">创建和管理你的 AI 生成的 Web 应用程序</p>
        </div>

        {projects.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-[#1a1a2e] flex items-center justify-center">
              <Code2 className="w-10 h-10 text-purple-400" />
            </div>
            <h3 className="text-xl font-semibold mb-2">No projects yet</h3>
            <p className="text-gray-400 mb-6">Create your first project to start building with AI</p>
            <Button
              onClick={() => setShowCreateModal(true)}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create First Project
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <div
                key={project.id}
                onClick={() => navigate(`/workspace/${project.id}`)}
                className="group relative bg-[#1a1a2e]/60 border border-white/5 rounded-xl p-6 cursor-pointer hover:border-purple-500/30 hover:bg-[#1a1a2e]/80 transition-all duration-300"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-purple-600/5 to-blue-600/5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center">
                      <Code2 className="w-5 h-5 text-purple-400" />
                    </div>
                    <button
                      onClick={(e) => handleDeleteProject(project.id, e)}
                      className="opacity-0 group-hover:opacity-100 p-2 rounded-lg hover:bg-red-500/10 text-gray-400 hover:text-red-400 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <h3 className="text-lg font-semibold mb-1 text-white group-hover:text-purple-300 transition-colors">
                    {project.name}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {project.description || 'No description'}
                  </p>
                  <div className="mt-4 text-xs text-gray-600">
                    {new Date(project.created_at).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#1a1a2e] border border-white/10 rounded-2xl p-8 w-full max-w-md mx-4">
            <h3 className="text-xl font-semibold mb-4">创建新项目</h3>
            <input
              type="text"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateProject()}
              placeholder="输入项目名称..."
              className="w-full bg-[#0a0a0f] border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 mb-6"
              autoFocus
            />
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowCreateModal(false);
                  setNewProjectName('');
                }}
                className="flex-1 border-white/10 text-gray-300 hover:bg-white/5"
              >
                取消
              </Button>
              <Button
                onClick={handleCreateProject}
                disabled={creating}
                className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
              >
                {creating ? '创建中...' : '创建'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 模板市场弹窗 */}
      {showTemplates && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#1a1a2e] border border-white/10 rounded-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <h2 className="text-xl font-semibold">📦 项目模板市场</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowTemplates(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[calc(80vh-80px)]">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {TEMPLATES.map((template) => (
                  <div
                    key={template.id}
                    className="bg-[#0f0f1a] border border-white/5 rounded-xl p-4 hover:border-purple-500/30 transition-all cursor-pointer group"
                    onClick={() => useTemplate(template)}
                  >
                    <div className="aspect-video bg-gradient-to-br from-purple-500/10 to-blue-500/10 rounded-lg mb-3 flex items-center justify-center group-hover:from-purple-500/20 group-hover:to-blue-500/20 transition-all">
                      <span className="text-4xl">{template.icon}</span>
                    </div>
                    <h3 className="font-medium mb-1">{template.name}</h3>
                    <p className="text-xs text-gray-500 line-clamp-2 mb-3">{template.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-purple-400">{template.category}</span>
                      <Button size="sm" className="text-xs px-3 py-1 h-7">
                        使用模板
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}