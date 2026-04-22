import React, { useState, useMemo } from 'react';
import { MapPin, Info, Zap, Search, Layers, Activity } from 'lucide-react';
import { AcupunctureSystem, Point } from '../types/acupuncture';
import { tcmPoints } from '../data/tcmPoints';
import { masterTungPoints } from '../data/masterTungPoints';

const AcupuncturePointsPanel: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSystem, setActiveSystem] = useState<AcupunctureSystem | 'ALL'>('ALL');

  const allPoints = useMemo(() => {
    return [...tcmPoints, ...masterTungPoints];
  }, []);

  const filteredPoints = useMemo(() => {
    return allPoints.filter(p => 
      (activeSystem === 'ALL' || p.system === activeSystem) && (
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.indication.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.element.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.reactionArea && p.reactionArea.toLowerCase().includes(searchTerm.toLowerCase()))
      )
    );
  }, [searchTerm, activeSystem, allPoints]);

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <div className="bg-black rounded-3xl border border-amber-900/30 shadow-2xl overflow-hidden">
        <div className="bg-zinc-950 p-8 border-b border-amber-900/10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="flex items-center gap-4">
              <div className="bg-amber-500/10 p-3 rounded-2xl border border-amber-500/20 shadow-inner">
                <Layers className="w-7 h-7 text-amber-500" />
              </div>
              <div>
                <h2 className="text-2xl font-black uppercase tracking-tighter italic text-amber-500">Clinical Reference Atlas</h2>
                <p className="text-[10px] font-black text-amber-700 uppercase tracking-[0.4em] mt-0.5">Master Point Repository</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="flex bg-black p-1.5 rounded-2xl border border-amber-900/30 shadow-inner">
                <button
                  onClick={() => setActiveSystem('ALL')}
                  className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                    activeSystem === 'ALL' 
                      ? 'bg-amber-600 text-black shadow-lg shadow-amber-900/40' 
                      : 'text-amber-700 hover:text-amber-500'
                  }`}
                >
                  Universal
                </button>
                <button
                  onClick={() => setActiveSystem(AcupunctureSystem.TCM)}
                  className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                    activeSystem === AcupunctureSystem.TCM 
                      ? 'bg-amber-600 text-black shadow-lg shadow-amber-900/40' 
                      : 'text-amber-700 hover:text-amber-500'
                  }`}
                >
                  Standard
                </button>
                <button
                  onClick={() => setActiveSystem(AcupunctureSystem.MASTER_TUNG)}
                  className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                    activeSystem === AcupunctureSystem.MASTER_TUNG 
                      ? 'bg-amber-600 text-black shadow-lg shadow-amber-900/40' 
                      : 'text-amber-700 hover:text-amber-500'
                  }`}
                >
                  Lineage
                </button>
              </div>
              
              <div className="relative w-full sm:w-auto overflow-hidden">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-600/50" />
                <input 
                  type="text"
                  placeholder="POINT SEARCH..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-zinc-900 border border-amber-900/30 rounded-2xl py-3 pl-12 pr-6 text-[10px] font-black uppercase text-amber-200 placeholder-amber-900/40 outline-none focus:border-amber-500/50 transition-all w-full sm:w-72"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="p-8 bg-[radial-gradient(circle_at_top_right,rgba(212,175,55,0.03),transparent)]">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredPoints.length > 0 ? filteredPoints.map((point, idx) => (
              <div key={idx} className="group bg-zinc-950 hover:bg-black border border-amber-900/20 hover:border-amber-500/40 rounded-[2.5rem] transition-all hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] hover:-translate-y-1.5 overflow-hidden flex flex-col shadow-xl">
                <div className="h-44 overflow-hidden relative">
                  <img 
                    src={point.imageUrl} 
                    alt={point.name} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 grayscale-[0.5] group-hover:grayscale-0 contrast-125"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-60"></div>
                  <div className="absolute top-4 right-4 flex gap-2">
                    <span className={`text-[9px] font-black px-2.5 py-1 rounded-lg uppercase tracking-widest border border-white/10 backdrop-blur-md shadow-2xl ${
                      point.element === 'Wood' ? 'bg-emerald-600/80 text-white' :
                      point.element === 'Fire' ? 'bg-rose-600/80 text-white' :
                      point.element === 'Earth' ? 'bg-amber-500/80 text-black font-black' :
                      point.element === 'Metal' ? 'bg-zinc-400/80 text-black font-black' :
                      'bg-blue-600/80 text-white'
                    }`}>
                      {point.element}
                    </span>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col relative">
                  <div className="absolute top-0 right-6 -translate-y-1/2">
                    <span className={`text-[8px] font-black px-3 py-1 rounded-full uppercase tracking-widest shadow-2xl border ${
                      point.system === AcupunctureSystem.MASTER_TUNG 
                        ? 'bg-amber-600 text-black border-amber-400' 
                        : 'bg-zinc-900 text-amber-500 border-amber-900/30'
                    }`}>
                      {point.system === AcupunctureSystem.MASTER_TUNG ? 'Tung Lineage' : 'Clinical Standard'}
                    </span>
                  </div>

                  <div className="mb-5 mt-2">
                    <h3 className="text-lg font-black text-amber-500 uppercase tracking-tighter leading-tight italic group-hover:text-amber-400 transition-colors">{point.name}</h3>
                  </div>
                  
                  <div className="space-y-4 flex-1">
                    <div className="flex gap-3">
                      <MapPin className="w-4 h-4 text-amber-700 shrink-0 mt-0.5 opacity-50" />
                      <div>
                        <p className="text-[9px] font-black text-amber-700 uppercase tracking-[0.2em] mb-1">Point Location</p>
                        <p className="text-[11px] text-amber-100/60 leading-relaxed group-hover:text-amber-100 transition-colors">{point.location}</p>
                      </div>
                    </div>

                    {point.reactionArea && (
                      <div className="flex gap-3">
                        <Layers className="w-4 h-4 text-amber-600/40 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-[9px] font-black text-amber-600 uppercase tracking-[0.2em] mb-1">Reaction Zone</p>
                          <p className="text-[11px] font-black text-amber-500 uppercase tracking-tight">{point.reactionArea}</p>
                        </div>
                      </div>
                    )}
                    
                    <div className="flex gap-3">
                      <Info className="w-4 h-4 text-zinc-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.2em] mb-1">Clinical Indication</p>
                        <p className="text-[11px] font-black text-amber-100/80 line-clamp-2 italic uppercase tracking-tight leading-tight">{point.indication}</p>
                      </div>
                    </div>

                    <div className="flex gap-3 bg-white/5 p-3 rounded-2xl border border-white/5 mt-auto group-hover:bg-white/10 transition-colors shadow-inner">
                      <Zap className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 opacity-70" />
                      <div>
                        <p className="text-[9px] font-black text-amber-700 uppercase tracking-[0.2em] mb-1">Stimulation Protocol</p>
                        <p className="text-[10px] italic text-amber-200/50 font-bold uppercase tracking-tight leading-tight">{point.technique}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )) : (
              <div className="col-span-full py-20 text-center border-2 border-dashed border-zinc-900 rounded-[3rem] bg-black/20">
                <p className="text-[10px] font-black uppercase tracking-[0.5em] text-zinc-600">No matching points in clinical database.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-zinc-950 border border-amber-900/10 p-8 rounded-[3rem] shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-4 opacity-5 text-amber-500 group-hover:scale-110 transition-transform">
          <Activity className="w-24 h-24" />
        </div>
        <h3 className="text-[10px] font-black text-amber-600 uppercase tracking-[0.4em] mb-4 flex items-center gap-2 italic">
          <Info className="w-4 h-4" /> Professional Clinical Guideline
        </h3>
        <p className="text-[11px] text-amber-100/40 leading-relaxed font-black uppercase tracking-tight max-w-4xl relative z-10 italic">
          {activeSystem === 'ALL' 
            ? "Unified clinical database integrating standard meridian flow with distal lineage points. This synthesis provides a comprehensive platform for complex pathological cases requiring multifaceted therapeutic interventions."
            : activeSystem === AcupunctureSystem.TCM 
            ? "Primary meridian points optimized for organ-based diagnostic patterns. Focus on internal-external relationships and five-element transport points (Shu). Professional sterilization protocol mandatory."
            : "Secret family lineage points optimized for immediate distal efficacy. Diagnostic approach utilizes specific Reaction Zones for rapid clinical verification and high-potency therapeutic response."}
        </p>
      </div>
    </div>
  );
};

export default AcupuncturePointsPanel;
