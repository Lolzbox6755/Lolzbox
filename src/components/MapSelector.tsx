import { ArrowLeft, Play } from 'lucide-react';
import { MAPS } from '../game/mapsData';
import type { MapId } from '../game/types';

interface Props {
  selectedMap: MapId;
  onSelectMap: (id: MapId) => void;
  onDeploy: (id: MapId) => void;
  onBack: () => void;
}

export function MapSelector({ selectedMap, onSelectMap, onDeploy, onBack }: Props) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#0b0d10]/94 animate-panel-in">
      <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 -ml-2 rounded-md text-[#9ca3af] hover:text-white hover:bg-white/6 transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-none">
              Select Map
            </h2>
            <p className="text-xs text-[#8b949e] mt-1">
              Choose an environment to deploy with your packed bag
            </p>
          </div>
        </div>
        <button
          onClick={() => onDeploy(selectedMap)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#e85d04] hover:bg-[#f97316] text-white text-sm font-semibold transition-colors whitespace-nowrap"
        >
          <Play className="w-4 h-4 fill-current" />
          Deploy
        </button>
      </div>

      <div className="flex-1 overflow-y-auto scroll-sleek px-6 py-6">
        <div className="max-w-[1320px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {MAPS.map((m) => {
            const active = m.id === selectedMap;
            return (
              <div
                key={m.id}
                onClick={() => onSelectMap(m.id)}
                className={`group flex flex-col rounded-lg overflow-hidden border transition-colors cursor-pointer bg-[#12151b] ${
                  active ? 'border-[#e85d04]' : 'border-white/10 hover:border-white/30'
                }`}
              >
                <div className="relative aspect-video bg-[#191d25] overflow-hidden">
                  <img
                    src={m.previewImage}
                    alt={m.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                    <div>
                      <div className="text-xs text-[#d1d5db]">{m.location}</div>
                      <h3 className="font-display text-2xl font-bold text-white leading-none mt-0.5">
                        {m.name}
                      </h3>
                    </div>
                  </div>
                </div>

                <div className="flex-1 flex flex-col justify-between p-4 gap-4">
                  <p className="text-xs text-[#9ca3af] leading-relaxed">
                    {m.description}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/8">
                    <div className="text-xs text-[#8b949e] font-mono-num">
                      {m.dummyCount} dummies · {m.lightingLabel}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectMap(m.id);
                        onDeploy(m.id);
                      }}
                      className="px-3.5 py-1.5 rounded bg-[#e85d04] hover:bg-[#f97316] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Spawn Here
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
