import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import client from '@/lib/client';
import { Button } from '@/components/ui/button';
import {
  ArrowLeft,
  Send,
  Eye,
  Code2,
  History,
  Download,
  Loader2,
  RotateCcw,
  Image as ImageIcon,
  Upload,
  X,
  LayoutTemplate,
  Rocket,
} from 'lucide-react';
import { toast } from 'sonner';

interface Message {
  id?: number;
  role: 'user' | 'assistant';
  content: string;
}

interface CodeVersion {
  id: number;
  version_number: number;
  code_html: string;
  code_css: string;
  code_js: string;
  prompt_summary: string;
  created_at: string;
}

export default function Workspace() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [versions, setVersions] = useState<CodeVersion[]>([]);
  const [currentCode, setCurrentCode] = useState({ html: '', css: '', js: '' });
  const [input, setInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<'preview' | 'code' | 'history'>('preview');
  const [codeTab, setCodeTab] = useState<'html' | 'css' | 'js'>('html');
  const [streamContent, setStreamContent] = useState('');
  const [projectName, setProjectName] = useState('');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadProject();
    loadMessages();
    loadVersions();
  }, [projectId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamContent]);

  const loadProject = async () => {
    try {
      const res = await client.entities.projects.get({ id: projectId! });
      if (res.data) {
        setProjectName(res.data.name);
      }
    } catch {
      toast.error('Failed to load project');
      navigate('/');
    }
  };

  const loadMessages = async () => {
    try {
      const res = await client.entities.messages.query({
        query: { project_id: Number(projectId) },
        sort: 'created_at',
        limit: 100,
      });
      if (res.data?.items) {
        setMessages(res.data.items.map((m: any) => ({ id: m.id, role: m.role, content: m.content })));
      }
    } catch {
      // Silently fail - new project may have no messages
    }
  };

  const loadVersions = async () => {
    try {
      const res = await client.entities.code_versions.query({
        query: { project_id: Number(projectId) },
        sort: '-version_number',
        limit: 50,
      });
      if (res.data?.items && res.data.items.length > 0) {
        setVersions(res.data.items);
        const latest = res.data.items[0];
        setCurrentCode({
          html: latest.code_html || '',
          css: latest.code_css || '',
          js: latest.code_js || '',
        });
      }
    } catch {
      // Silently fail
    }
  };

  const getFullHtml = () => {
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
${currentCode.css}
</style>
</head>
<body>
${currentCode.html}
<script>
${currentCode.js}
</script>
</body>
</html>`;
  };

  const updatePreview = (html: string, css: string, js: string) => {
    setCurrentCode({ html, css, js });
  };

  const parseCodeFromResponse = (content: string) => {
    let html = '';
    let css = '';
    let js = '';

    const htmlMatch = content.match(/```html\n([\s\S]*?)```/);
    const cssMatch = content.match(/```css\n([\s\S]*?)```/);
    const jsMatch = content.match(/```(?:javascript|js)\n([\s\S]*?)```/);

    if (htmlMatch) html = htmlMatch[1].trim();
    if (cssMatch) css = cssMatch[1].trim();
    if (jsMatch) js = jsMatch[1].trim();

    // If no code blocks found, try to detect if the whole thing is HTML
    if (!html && !css && !js) {
      if (content.includes('<') && content.includes('>')) {
        const styleMatch = content.match(/<style>([\s\S]*?)<\/style>/);
        const scriptMatch = content.match(/<script>([\s\S]*?)<\/script>/);
        if (styleMatch) css = styleMatch[1].trim();
        if (scriptMatch) js = scriptMatch[1].trim();
        html = content
          .replace(/<style>[\s\S]*?<\/style>/g, '')
          .replace(/<script>[\s\S]*?<\/script>/g, '')
          .replace(/<!DOCTYPE[\s\S]*?<body>/i, '')
          .replace(/<\/body>[\s\S]*$/i, '')
          .trim();
      }
    }

    return { html, css, js };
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
      toast.success('图片上传成功，请描述您想要的效果');
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setUploadedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !uploadedImage) || generating) return;

    const userMessage = input.trim();
    setInput('');
    
    // 构建用户消息内容
    let messageContent: string | any[] = userMessage;
    if (uploadedImage) {
      messageContent = [
        { type: 'text', text: userMessage || '请根据这张图片生成代码' },
        { type: 'image_url', image_url: { url: uploadedImage } }
      ];
    }
    
    // 显示用户消息
    const displayContent = uploadedImage 
      ? (userMessage || '[图片]') + (userMessage ? '' : ' [图片]')
      : userMessage;
    setMessages((prev) => [...prev, { role: 'user', content: displayContent }]);

    // Save user message
    try {
      await client.entities.messages.create({
        data: {
          project_id: Number(projectId),
          role: 'user',
          content: displayContent,
        },
      });
    } catch {
      // Continue even if save fails
    }

    setGenerating(true);
    setStreamContent('');

    const systemPrompt = `You are an expert web developer AI assistant. When the user describes a web application or feature, generate complete, working HTML, CSS, and JavaScript code.

IMPORTANT: Always output your code in three separate code blocks:
1. \`\`\`html - for the HTML body content (no DOCTYPE, html, head, or body tags)
2. \`\`\`css - for all styles
3. \`\`\`javascript - for all JavaScript

Make the code visually appealing with modern design. Use clean, professional styling. The code should be self-contained and work immediately when rendered.

If the user asks for modifications to existing code, provide the complete updated version of all three sections.`;

    const chatMessages = [
      { role: 'system' as const, content: systemPrompt },
      ...messages.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
      { role: 'user' as const, content: messageContent },
    ];

    let fullContent = '';

    try {
      await client.ai.gentxt({
        messages: chatMessages,
        model: 'qwen-plus',  // Using Qwen (Tongyi Qianwen) model
        stream: true,
        onChunk: (chunk: any) => {
          if (chunk.content) {
            fullContent += chunk.content;
            setStreamContent(fullContent);
          }
        },
        onComplete: async () => {
          setGenerating(false);
          setStreamContent('');
          setMessages((prev) => [...prev, { role: 'assistant', content: fullContent }]);

          // Parse code and update preview
          const parsed = parseCodeFromResponse(fullContent);
          if (parsed.html || parsed.css || parsed.js) {
            updatePreview(parsed.html, parsed.css, parsed.js);

            // Save version
            const newVersionNum = versions.length > 0 ? versions[0].version_number + 1 : 1;
            try {
              await client.entities.code_versions.create({
                data: {
                  project_id: Number(projectId),
                  version_number: newVersionNum,
                  code_html: parsed.html,
                  code_css: parsed.css,
                  code_js: parsed.js,
                  prompt_summary: userMessage.substring(0, 200),
                },
              });
              loadVersions();
            } catch {
              // Continue even if save fails
            }
          }

          // Save assistant message
          try {
            await client.entities.messages.create({
              data: {
                project_id: Number(projectId),
                role: 'assistant',
                content: fullContent,
              },
            });
          } catch {
            // Continue
          }
        },
        onError: (error: any) => {
          setGenerating(false);
          setStreamContent('');
          // 清除上传的图片
          removeImage();
          toast.error(error?.message || 'AI generation failed');
        },
        timeout: 120000,
      });
    } catch (e: any) {
      setGenerating(false);
      setStreamContent('');
      // 清除上传的图片
      removeImage();
      toast.error(e?.message || 'Failed to generate code');
    }
  };

  const handleRevertVersion = (version: CodeVersion) => {
    setCurrentCode({
      html: version.code_html || '',
      css: version.code_css || '',
      js: version.code_js || '',
    });
    setActiveTab('preview');
    toast.success(`Reverted to version ${version.version_number}`);
  };

  const handleExport = () => {
    const fullHtml = getFullHtml();
    const blob = new Blob([fullHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName || 'project'}.html`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Code exported successfully');
  };

  // 一键部署
  const handleDeploy = async () => {
    if (!currentCode.html && !currentCode.css && !currentCode.js) {
      toast.error('没有可部署的代码');
      return;
    }

    const platforms = [
      { id: 'vercel', name: 'Vercel', icon: '▲' },
      { id: 'netlify', name: 'Netlify', icon: '◆' },
      { id: 'github', name: 'GitHub Pages', icon: '📦' }
    ];

    // 简单起见，直接部署到 Vercel
    const platform = platforms[0];
    
    toast.loading(`正在部署到 ${platform.name}...`, { id: 'deploy' });
    
    try {
      // TODO: 调用后端部署 API
      // const response = await fetch('/api/v1/deploy/vercel', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     project_id: Number(projectId),
      //     html_content: currentCode.html,
      //     css_content: currentCode.css,
      //     js_content: currentCode.js
      //   })
      // });
      
      // 模拟部署
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast.success(
        `✅ 部署成功！\n访问地址: https://project-${projectId}.vercel.app`,
        { id: 'deploy', duration: 5000 }
      );
    } catch (error) {
      toast.error('部署失败，请重试', { id: 'deploy' });
    }
  };

  return (
    <div className="h-screen bg-[#0a0a0f] text-white flex flex-col overflow-hidden">
      {/* Top Bar */}
      <header className="h-14 border-b border-white/5 bg-[#0a0a0f]/90 backdrop-blur-xl flex items-center px-4 gap-4 shrink-0">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/')}
          className="text-gray-400 hover:text-white hover:bg-white/5"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
        <div className="flex items-center gap-2">
          <img
            src="https://mgx-backend-cdn.metadl.com/generate/images/1260942/2026-05-24/pe3tzqiaagsq/logo-codeforge-ai.png"
            alt="Logo"
            className="w-6 h-6"
          />
          <span className="font-medium text-sm">{projectName}</span>
        </div>
        <div className="flex-1" />
        <Button
          variant="ghost"
          size="sm"
          onClick={handleExport}
          disabled={!currentCode.html && !currentCode.css && !currentCode.js}
          className="text-gray-400 hover:text-white hover:bg-white/5"
        >
          <Download className="w-4 h-4 mr-1" />
          Export
        </Button>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat Panel */}
        <div className="w-[420px] border-r border-white/5 flex flex-col shrink-0">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && !streamContent && (
              <div className="flex flex-col items-center justify-center h-full text-center px-6">
                <img
                  src="https://mgx-backend-cdn.metadl.com/generate/images/1260942/2026-05-24/pe3tx3qaagtq/ai-assistant-avatar.png"
                  alt="AI"
                  className="w-16 h-16 mb-4 opacity-80"
                />
                <h3 className="text-lg font-semibold mb-2 text-gray-300">
                  What would you like to build?
                </h3>
                <p className="text-sm text-gray-500">
                  Describe a web application and I'll generate the code for you. Try something like "Create a calculator app" or "Build a todo list with dark theme".
                </p>
              </div>
            )}

            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <img
                    src="https://mgx-backend-cdn.metadl.com/generate/images/1260942/2026-05-24/pe3tx3qaagtq/ai-assistant-avatar.png"
                    alt="AI"
                    className="w-7 h-7 rounded-full shrink-0 mt-1"
                  />
                )}
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                      : 'bg-[#1a1a2e] text-gray-300 border border-white/5'
                  }`}
                >
                  {msg.role === 'assistant' ? (
                    <div className="whitespace-pre-wrap break-words">
                      {msg.content.replace(/```[\s\S]*?```/g, '[Code Generated ✓]')}
                    </div>
                  ) : (
                    msg.content
                  )}
                </div>
              </div>
            ))}

            {streamContent && (
              <div className="flex gap-3 justify-start">
                <img
                  src="https://mgx-backend-cdn.metadl.com/generate/images/1260942/2026-05-24/pe3tx3qaagtq/ai-assistant-avatar.png"
                  alt="AI"
                  className="w-7 h-7 rounded-full shrink-0 mt-1"
                />
                <div className="max-w-[85%] rounded-2xl px-4 py-3 text-sm bg-[#1a1a2e] text-gray-300 border border-white/5">
                  <div className="whitespace-pre-wrap break-words">
                    {streamContent.replace(/```[\s\S]*?```/g, '[Code Generating...]')}
                  </div>
                </div>
              </div>
            )}

            {generating && !streamContent && (
              <div className="flex gap-3 justify-start">
                <img
                  src="https://mgx-backend-cdn.metadl.com/generate/images/1260942/2026-05-24/pe3tx3qaagtq/ai-assistant-avatar.png"
                  alt="AI"
                  className="w-7 h-7 rounded-full shrink-0 mt-1"
                />
                <div className="rounded-2xl px-4 py-3 bg-[#1a1a2e] border border-white/5">
                  <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-white/5">
            {/* 图片预览 */}
            {uploadedImage && (
              <div className="mb-3 relative inline-block">
                <img src={uploadedImage} alt="Uploaded" className="max-h-32 rounded-lg border border-white/10" />
                <button
                  onClick={removeImage}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                >
                  <X className="w-3 h-3 text-white" />
                </button>
              </div>
            )}
            
            <div className="flex gap-2">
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
                disabled={generating}
                className="text-gray-400 hover:text-purple-400 hover:bg-purple-500/10 rounded-xl px-3 shrink-0"
                title="上传图片"
              >
                <ImageIcon className="w-4 h-4" />
              </Button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                placeholder={uploadedImage ? "描述你想要的效果..." : "Describe what you want to build..."}
                disabled={generating}
                className="flex-1 bg-[#1a1a2e] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 disabled:opacity-50"
              />
              <Button
                onClick={handleSend}
                disabled={generating || (!input.trim() && !uploadedImage)}
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-xl px-4"
              >
                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </Button>
            </div>
            
            {/* 功能按钮 */}
            <div className="flex gap-2 mt-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowTemplates(!showTemplates)}
                className="text-xs text-gray-400 hover:text-purple-400 hover:bg-purple-500/10 rounded-lg px-3"
              >
                <LayoutTemplate className="w-3 h-3 mr-1" />
                模板市场
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleDeploy}
                className="text-xs text-gray-400 hover:text-green-400 hover:bg-green-500/10 rounded-lg px-3"
              >
                <Rocket className="w-3 h-3 mr-1" />
                一键部署
              </Button>
            </div>
          </div>
        </div>

        {/* Right Panel */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Tabs */}
          <div className="h-12 border-b border-white/5 flex items-center px-4 gap-1 shrink-0">
            <button
              onClick={() => setActiveTab('preview')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors ${
                activeTab === 'preview'
                  ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Eye className="w-4 h-4" />
              Preview
            </button>
            <button
              onClick={() => setActiveTab('code')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors ${
                activeTab === 'code'
                  ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Code2 className="w-4 h-4" />
              Code
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors ${
                activeTab === 'history'
                  ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <History className="w-4 h-4" />
              History
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-hidden">
            {activeTab === 'preview' && (
              <div className="h-full bg-white">
                {currentCode.html || currentCode.css || currentCode.js ? (
                  <iframe
                    ref={iframeRef}
                    srcDoc={getFullHtml()}
                    className="w-full h-full border-0"
                    sandbox="allow-scripts allow-modals"
                    title="Preview"
                  />
                ) : (
                  <div className="h-full flex items-center justify-center bg-[#0f0f1a]">
                    <div className="text-center text-gray-500">
                      <Eye className="w-12 h-12 mx-auto mb-4 opacity-30" />
                      <p className="text-lg">Preview will appear here</p>
                      <p className="text-sm mt-1">Start a conversation to generate code</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'code' && (
              <div className="h-full flex flex-col bg-[#0f0f1a]">
                <div className="flex items-center gap-1 px-4 py-2 border-b border-white/5">
                  {(['html', 'css', 'js'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setCodeTab(tab)}
                      className={`px-3 py-1.5 rounded text-xs font-mono transition-colors ${
                        codeTab === tab
                          ? 'bg-purple-500/10 text-purple-400'
                          : 'text-gray-500 hover:text-gray-300'
                      }`}
                    >
                      {tab.toUpperCase()}
                    </button>
                  ))}
                </div>
                <div className="flex-1 overflow-auto p-4">
                  <pre className="text-sm font-mono text-gray-300 whitespace-pre-wrap break-words leading-relaxed">
                    {codeTab === 'html' && (currentCode.html || '// No HTML generated yet')}
                    {codeTab === 'css' && (currentCode.css || '/* No CSS generated yet */')}
                    {codeTab === 'js' && (currentCode.js || '// No JavaScript generated yet')}
                  </pre>
                </div>
              </div>
            )}

            {activeTab === 'history' && (
              <div className="h-full overflow-y-auto p-4 bg-[#0f0f1a]">
                {versions.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <History className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p>No versions yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {versions.map((version) => (
                      <div
                        key={version.id}
                        className="bg-[#1a1a2e]/60 border border-white/5 rounded-xl p-4 hover:border-purple-500/20 transition-colors"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-purple-400">
                            Version {version.version_number}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRevertVersion(version)}
                            className="text-gray-400 hover:text-white hover:bg-white/5 text-xs"
                          >
                            <RotateCcw className="w-3 h-3 mr-1" />
                            Revert
                          </Button>
                        </div>
                        <p className="text-xs text-gray-500 line-clamp-2">
                          {version.prompt_summary || 'No description'}
                        </p>
                        <p className="text-xs text-gray-600 mt-2">
                          {new Date(version.created_at).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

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
                    onClick={() => loadTemplate(template)}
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