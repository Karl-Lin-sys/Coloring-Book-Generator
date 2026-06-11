import { useState } from 'react';
import { PageData, ImageSize } from '../types';
import { Download, Loader2, Sparkles, Image as ImageIcon } from 'lucide-react';
import jsPDF from 'jspdf';
import { cn } from './Chat';

export default function Generator() {
  const [theme, setTheme] = useState('');
  const [childName, setChildName] = useState('');
  const [size, setSize] = useState<ImageSize>('1K');
  const [pages, setPages] = useState<PageData[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const startGeneration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!theme.trim() || !childName.trim() || isGenerating) return;

    setIsGenerating(true);

    // Initialize the 6 pages (Cover + 5 inner pages)
    const initialPages: PageData[] = [
      { id: 'cover', isCover: true, prompt: `Cover page featuring the theme: ${theme}`, status: 'pending' },
      { id: 'page1', isCover: false, prompt: `A cute and simple scene about ${theme}`, status: 'pending' },
      { id: 'page2', isCover: false, prompt: `A fun character enjoying ${theme}`, status: 'pending' },
      { id: 'page3', isCover: false, prompt: `A beautiful landscape or background related to ${theme}`, status: 'pending' },
      { id: 'page4', isCover: false, prompt: `Action shot featuring ${theme}`, status: 'pending' },
      { id: 'page5', isCover: false, prompt: `A detailed pattern or group of items related to ${theme}`, status: 'pending' },
    ];
    setPages(initialPages);

    // Generate sequentially to avoid rate limits
    const updatedPages = [...initialPages];
    
    for (let i = 0; i < updatedPages.length; i++) {
        updatedPages[i].status = 'generating';
        setPages([...updatedPages]);

        try {
            const response = await fetch('/api/generate-image', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prompt: updatedPages[i].prompt,
                    size,
                    isCover: updatedPages[i].isCover,
                    childName
                })
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || 'Failed to generate');
            }

            const data = await response.json();
            updatedPages[i].base64Image = data.image;
            updatedPages[i].status = 'completed';
        } catch (err: any) {
            console.error(err);
            updatedPages[i].status = 'error';
            updatedPages[i].error = err.message;
        }
        setPages([...updatedPages]);
    }
    
    setIsGenerating(false);
  };

  const downloadPDF = () => {
    if (pages.length === 0 || pages.some(p => p.status !== 'completed')) return;

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'in',
      format: 'letter' // 8.5 x 11 inches
    });

    pages.forEach((page, index) => {
      if (index > 0) {
         doc.addPage();
      }
      
      if (page.base64Image) {
        // Add image to page (Image fits standard letter page leaving some margin)
        // 8.5 x 11 inch page, standard 3:4 aspect ratio image
        // Width: 7.5, Height: 10
        doc.addImage(page.base64Image, 'PNG', 0.5, 0.5, 7.5, 10);
      }
    });

    doc.save(`${childName.replace(/ /g, '_')}_Coloring_Book.pdf`);
  };

  const allCompleted = pages.length > 0 && pages.every(p => p.status === 'completed');

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-white p-6 sm:p-10">
      <div className="max-w-4xl mx-auto w-full space-y-8">
        
        <div className="text-center space-y-2">
            <h1 className="text-4xl font-bold text-slate-900 tracking-tight flex items-center justify-center gap-2">
                <Sparkles className="w-8 h-8 text-indigo-500" />
                Coloring Book Studio
            </h1>
            <p className="text-slate-500">Create personalized, high-quality coloring books in minutes.</p>
        </div>

        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-sm">
            <form onSubmit={startGeneration} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Child's Name</label>
                    <input 
                        type="text" 
                        value={childName}
                        onChange={(e) => setChildName(e.target.value)}
                        placeholder="e.g. Leo"
                        disabled={isGenerating}
                        className="w-full px-4 py-2 bg-white border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 rounded-lg outline-none transition-all disabled:bg-slate-100"
                    />
                </div>
                
                <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Theme</label>
                    <input 
                        type="text" 
                        value={theme}
                        onChange={(e) => setTheme(e.target.value)}
                        placeholder="e.g. Space Dinosaurs"
                        disabled={isGenerating}
                        className="w-full px-4 py-2 bg-white border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 rounded-lg outline-none transition-all disabled:bg-slate-100"
                    />
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Image Quality</label>
                    <select 
                        value={size}
                        onChange={(e) => setSize(e.target.value as ImageSize)}
                        disabled={isGenerating}
                        className="w-full px-4 py-2 bg-white border border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 rounded-lg outline-none transition-all disabled:bg-slate-100 uppercase"
                    >
                        <option value="1K">1K (Fastest)</option>
                        <option value="2K">2K (High Quality)</option>
                        <option value="4K">4K (Maximum Print Quality)</option>
                    </select>
                </div>

                <div className="md:col-span-3">
                    <button 
                        type="submit"
                        disabled={!theme.trim() || !childName.trim() || isGenerating}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-medium py-3 rounded-lg shadow-sm transition-all focus:ring-4 focus:ring-indigo-100 flex items-center justify-center gap-2"
                    >
                        {isGenerating ? (
                            <><Loader2 className="w-5 h-5 animate-spin" /> Generating Pages...</>
                        ) : (
                            <><ImageIcon className="w-5 h-5" /> Generate Coloring Book</>
                        )}
                    </button>
                </div>
            </form>
        </div>

        {pages.length > 0 && (
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-semibold text-slate-800">Preview</h2>
                    <button
                        onClick={downloadPDF}
                        disabled={!allCompleted}
                        className={cn(
                            "flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-all shadow-sm",
                            allCompleted 
                                ? "bg-slate-900 hover:bg-slate-800 text-white" 
                                : "bg-slate-200 text-slate-400 cursor-not-allowed"
                        )}
                    >
                        <Download className="w-4 h-4" />
                        Download PDF
                    </button>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-3 gap-6">
                    {pages.map((page, index) => (
                        <div key={page.id} className="group relative aspect-[3/4] bg-slate-50 border-2 border-slate-200 border-dashed rounded-xl overflow-hidden flex flex-col items-center justify-center text-center p-4">
                            {page.status === 'pending' && (
                                <span className="text-slate-400 font-medium">Waiting...</span>
                            )}
                            
                            {page.status === 'generating' && (
                                <div className="space-y-4 flex flex-col items-center">
                                    <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                                    <span className="text-indigo-600 font-medium animate-pulse text-sm">Drawing {page.isCover ? 'Cover' : `Page ${index}`}...</span>
                                </div>
                            )}

                            {page.status === 'error' && (
                                <div className="space-y-2 text-red-500">
                                    <span className="font-semibold text-sm">Failed</span>
                                    <p className="text-xs px-2 break-words">{page.error}</p>
                                </div>
                            )}

                            {page.status === 'completed' && page.base64Image && (
                                <img 
                                    src={page.base64Image} 
                                    alt={`Generated ${page.id}`} 
                                    className="absolute inset-0 w-full h-full object-cover rounded-xl" 
                                    referrerPolicy="no-referrer"
                                />
                            )}
                            
                            {page.status === 'completed' && (
                                <div className="absolute top-2 right-2 bg-indigo-500 text-white text-xs font-bold px-2 py-1 rounded shadow">
                                    {page.isCover ? 'Cover' : `Page ${index}`}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        )}
      </div>
    </div>
  );
}
