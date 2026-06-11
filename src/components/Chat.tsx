import { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Bot, User, Trash2 } from 'lucide-react';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Message } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const MODELS = [
  { id: 'gemini-3.5-flash', name: 'Gemini 3.5 Flash (General Fast)' },
  { id: 'gemini-3.1-pro-preview', name: 'Gemini 3.1 Pro (Complex/Reasoning)' },
  { id: 'gemini-3.1-flash-lite', name: 'Gemini 3.1 Flash Lite (Ultra Fast)' },
];

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: "Hi! Need help coming up with a creative theme for the coloring book? I'm here to assist!" }
  ]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isGenerating) return;

    const userMsg: Message = { role: 'user', text: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsGenerating(true);

    const newMessages = [...messages, userMsg];
    
    // Add placeholder for model response
    setMessages((prev) => [...prev, { role: 'model', text: '' }]);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map(m => ({
            role: m.role,
            parts: [{ text: m.text }]
          })),
          model: selectedModel,
          systemInstruction: 'You are a fun, creative assistant helping a user brainstorm themes and ideas for a children\'s coloring book.'
        })
      });

      if (!response.ok) {
        throw new Error('Failed to fetch response');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let done = false;
      
      while (reader && !done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        const chunkValue = decoder.decode(value, { stream: true });
        const lines = chunkValue.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.replace('data: ', '').trim();
            if (dataStr === '[DONE]') break;
            if (!dataStr) continue;
            
            try {
              const data = JSON.parse(dataStr);
              if (data.error) {
                console.error(data.error);
                continue;
              }
              if (data.text) {
                setMessages((prev) => {
                  const updated = [...prev];
                  const lastMsg = updated[updated.length - 1];
                  lastMsg.text += data.text;
                  return updated;
                });
              }
            } catch (err) {
              // Parse error on incomplete chunks, safe to ignore for simple streams if they don't break JSON
            }
          }
        }
      }
    } catch (error) {
      console.error(error);
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1].text = "Sorry, I ran into an error. Please try again.";
        return updated;
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const clearChat = () => {
    setMessages([{ role: 'model', text: "Chat cleared. How can I help you brainstorm?" }]);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 border-l border-slate-200">
      <div className="p-4 bg-white border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center z-10 gap-2">
        <div className="flex items-center space-x-2">
          <Bot className="w-5 h-5 text-indigo-600" />
          <h2 className="font-semibold text-slate-800">Idea Assistant</h2>
        </div>
        <div className="flex items-center space-x-2">
          <select 
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="text-xs bg-slate-100 border border-slate-200 rounded px-2 py-1 text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {MODELS.map(m => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          <button 
            onClick={clearChat}
            className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded transition-colors"
            title="Clear Chat"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={cn("flex space-x-3 max-w-[85%]", msg.role === 'user' ? "ml-auto flex-row-reverse space-x-reverse" : "")}>
            <div className={cn("flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center", msg.role === 'user' ? "bg-indigo-100 text-indigo-600" : "bg-white border border-slate-200 text-slate-600 shadow-sm")}>
              {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>
            <div className={cn("p-3 rounded-lg text-sm", msg.role === 'user' ? "bg-indigo-600 text-white" : "bg-white border border-slate-200 text-slate-800 shadow-sm")}>
               <div className="markdown-body prose prose-sm max-w-none prose-p:leading-relaxed" style={{ color: 'inherit' }}>
                 <Markdown>{msg.text || (isGenerating && i === messages.length - 1 ? '...' : '')}</Markdown>
               </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-white border-t border-slate-200">
        <form onSubmit={handleSubmit} className="relative">
          <input 
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Need coloring book ideas?"
            disabled={isGenerating}
            className="w-full pl-4 pr-12 py-3 bg-slate-100 border-transparent focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 rounded-lg text-sm transition-all outline-none"
          />
          <button 
            type="submit"
            disabled={!input.trim() || isGenerating}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-indigo-600 text-white rounded-md disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
          >
            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}
