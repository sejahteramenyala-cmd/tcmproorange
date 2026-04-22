
import React, { useState, useMemo } from 'react';
import { Search, Info, MapPin, Zap, Sparkles, ChevronRight, Activity, Database, ExternalLink, Filter } from 'lucide-react';
import { TCM_DB } from '../constants';
import { getAcupunctureRecommendation, RecommendationResult } from '../services/pointRecommender';
import { motion, AnimatePresence } from 'motion/react';

const AcupuncturePointRecommender: React.FC = () => {
  const [selectedSyndromeId, setSelectedSyndromeId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');

  const syndromes = useMemo(() => {
    const list = [
      ...TCM_DB.syndromes.FILLED_FROM_PDF,
      ...TCM_DB.syndromes.TODO_FROM_PDF
    ];
    return list.sort((a, b) => a.name_en.localeCompare(b.name_en));
  }, []);

  const filteredSyndromes = useMemo(() => {
    return syndromes.filter(s => 
      s.name_en.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.primary_organs.some(o => o.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [searchTerm, syndromes]);

  const recommendation = useMemo(() => {
    if (!selectedSyndromeId) return null;
    return getAcupunctureRecommendation(selectedSyndromeId);
  }, [selectedSyndromeId]);

  return (
    <div className="min-h-screen bg-black text-amber-50 font-sans selection:bg-amber-500 selection:text-black">
      {/* Structural Header */}
      <div className="border-b border-amber-900/30 p-8 flex flex-col md:flex-row md:items-end justify-between gap-6 bg-zinc-950">
        <div>
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-none mb-2 text-amber-500 italic">
            Point <span className="font-serif italic font-light lowercase text-amber-600/60">Recommender</span>
          </h1>
          <div className="flex items-center gap-4 text-[10px] uppercase tracking-[0.3em] font-black text-amber-700">
            <span className="flex items-center gap-1"><Database className="w-3 h-3" /> TCM_WUXING_V4.0</span>
            <span className="opacity-30">•</span>
            <span className="flex items-center gap-1"><Activity className="w-3 h-3" /> Professional Clinical Support</span>
          </div>
        </div>

        <div className="w-full md:w-96">
          <p className="text-[10px] font-black uppercase tracking-widest mb-2 text-amber-600/50">Select Clinical Diagnosis</p>
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-600 opacity-40 group-focus-within:opacity-100 transition-opacity" />
            <select
              value={selectedSyndromeId}
              onChange={(e) => setSelectedSyndromeId(e.target.value)}
              className="w-full bg-zinc-900 border-2 border-amber-900/40 rounded-xl py-3.5 pl-12 pr-4 text-sm font-black uppercase tracking-tight focus:outline-none focus:border-amber-500 focus:bg-black transition-all appearance-none cursor-pointer text-amber-200"
            >
              <option value="">-- Choose Syndrome --</option>
              {filteredSyndromes.map(s => (
                <option key={s.id} value={s.id}>{s.name_en}</option>
              ))}
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-amber-600">
              <ChevronRight className="w-4 h-4 rotate-90" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row flex-1">
        {/* Left Rail: Syndrome Info */}
        <div className="lg:w-1/3 border-r border-amber-900/20 p-8 space-y-10 bg-zinc-950/30">
          <AnimatePresence mode="wait">
            {recommendation ? (
              <motion.div
                key={recommendation.syndrome.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div>
                  <div className="inline-block px-3 py-1 bg-amber-600 text-black text-[9px] font-black uppercase tracking-widest mb-4 rounded-full">
                    Active Profile
                  </div>
                  <h2 className="text-3xl font-black uppercase tracking-tighter leading-tight mb-2 text-amber-500">
                    {recommendation.syndrome.name_en}
                  </h2>
                  <p className="text-amber-100/60 leading-snug text-sm font-medium">
                    {recommendation.syndrome.diagnostic_tip || recommendation.syndrome.clinical_manifestations.slice(0,3).join(', ')}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-zinc-900/50 border border-amber-900/20 p-4 rounded-2xl shadow-inner">
                    <p className="text-[9px] font-black uppercase tracking-widest text-amber-600/50 mb-1">Elemental Affinity</p>
                    <p className="text-sm font-black uppercase text-amber-200">{recommendation.syndrome.wuxing_element}</p>
                  </div>
                  <div className="bg-zinc-900/50 border border-amber-900/20 p-4 rounded-2xl shadow-inner">
                    <p className="text-[9px] font-black uppercase tracking-widest text-amber-600/50 mb-1">Primary Organs</p>
                    <p className="text-sm font-black uppercase text-amber-200">{recommendation.syndrome.primary_organs.join(', ')}</p>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-amber-500 mb-4 flex items-center gap-2">
                    <Filter className="w-3 h-3" /> Therapeutic Focus
                  </p>
                  <ul className="space-y-2.5">
                    {recommendation.syndrome.treatment_principle.map((tp, idx) => (
                      <li key={idx} className="flex items-start gap-3 group">
                        <div className="w-1.5 h-1.5 bg-amber-600 rounded-full mt-1.5 shadow-[0_0_8px_rgba(212,175,55,0.5)]" />
                        <span className="text-xs font-bold uppercase tracking-tight text-amber-100 group-hover:text-amber-400 transition-colors">{tp}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-6 bg-black border border-amber-900/30 rounded-2xl shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-2 opacity-5 text-amber-500 group-hover:scale-110 transition-transform">
                    <Sparkles className="w-12 h-12" />
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-amber-600 mb-2">Protocol Logic</p>
                  <p className="text-sm font-medium leading-relaxed italic text-amber-100/90 relative z-10">
                    "{recommendation.summary}"
                  </p>
                </div>
              </motion.div>
            ) : (
              <div className="h-full flex flex-col justify-center opacity-20 italic">
                <p className="text-xl font-serif">Awaiting Clinical Profile Selection...</p>
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Content: Points Data Grid */}
        <div className="flex-1 p-8 bg-black">
          <div className="mb-8 flex items-center justify-between">
            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] flex items-center gap-2 text-amber-500">
              <Database className="w-4 h-4" /> Point Prescription Matrix
            </h3>
            {recommendation && (
               <div className="text-[10px] font-mono font-black text-amber-800 uppercase tracking-widest bg-amber-950/20 px-3 py-1 rounded-full">
                 {recommendation.points.length} Recommended Sites
               </div>
            )}
          </div>

          <div className="space-y-px border-t border-l border-r border-amber-900/30 rounded-t-2xl overflow-hidden shadow-2xl">
            {/* Header Row */}
            <div className="grid grid-cols-[100px_1fr_1.5fr] bg-zinc-900 text-amber-600 p-5 text-[10px] font-black uppercase tracking-widest border-b border-amber-900/20">
              <div>Point Code</div>
              <div>Meridians / Clinical Effect</div>
              <div>Selection Rationale</div>
            </div>

            <AnimatePresence mode="popLayout">
              {recommendation ? recommendation.points.map((point, idx) => (
                <motion.div
                  key={point.name}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="grid grid-cols-[100px_1fr_1.5fr] group border-b border-amber-900/10 hover:bg-amber-950/10 hover:border-amber-900/40 transition-all cursor-default"
                >
                  <div className="p-5 border-r border-amber-900/10 group-hover:text-amber-500 font-mono text-lg font-black transition-colors">
                    {point.name.split(' ')[0]}
                  </div>
                  <div className="p-5 border-r border-amber-900/10 flex flex-col justify-center">
                    <p className="text-[9px] font-black uppercase tracking-widest mb-1 text-amber-700/60 group-hover:text-amber-600">{point.meridian || 'Local Node'}</p>
                    <p className="text-xs font-black leading-tight text-amber-100 group-hover:text-white uppercase tracking-tight">{point.indication}</p>
                  </div>
                  <div className="p-5 relative">
                    <p className="text-[11px] font-medium leading-relaxed italic text-amber-200/40 group-hover:text-amber-200/80 pr-8 transition-colors">
                      {point.rationale}
                    </p>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="p-1.5 bg-amber-950/40 border border-amber-900/40 rounded-lg text-amber-500">
                        <ExternalLink className="w-3 h-3" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )) : (
                Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="grid grid-cols-[100px_1fr_1.5fr] border-b border-amber-900/5 opacity-5">
                    <div className="p-8 border-r border-amber-900/10"></div>
                    <div className="p-8 border-r border-amber-900/10"></div>
                    <div className="p-8"></div>
                  </div>
                ))
              )}
            </AnimatePresence>
          </div>

          {recommendation && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-12 p-8 border-2 border-dashed border-[#141414]/30 flex gap-6"
            >
              <div className="w-12 h-12 bg-[#141414] text-[#E4E3E0] flex items-center justify-center shrink-0">
                <Info className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-[11px] font-black uppercase tracking-widest mb-2">Technical Commentary</h4>
                <p className="text-xs font-medium leading-relaxed opacity-70">
                  This system utilizes a weighted mapping algorithm between Maciocia's clinical patterns and the master acupuncture point database. Points are filtered by their element affinity and primary meridian involvement. For clinical application, always verify local anatomical constraints and needle depth specifications.
                </p>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AcupuncturePointRecommender;
