
import React, { useState, useEffect, useMemo } from 'react';
import { Playlist, Channel } from './types';
import { fetchPlaylistFromUrl } from './services/playlistParser';
import { 
  PlayIcon, PlusIcon, HeartIcon, SearchIcon, MenuIcon, ArrowLeftIcon, BotIcon 
} from './components/Icons';
import VideoPlayer from './components/VideoPlayer';

const App: React.FC = () => {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [activeChannel, setActiveChannel] = useState<Channel | null>(null);
  const [viewMode, setViewMode] = useState<'dashboard' | 'explorer' | 'favorites'>('dashboard');
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPlaylistUrl, setNewPlaylistUrl] = useState('');
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('iptv_playlists');
    if (saved) {
      const parsed = JSON.parse(saved);
      setPlaylists(parsed);
      if (parsed.length > 0) setActivePlaylistId(parsed[0].id);
    }
    const favs = localStorage.getItem('iptv_favorites');
    if (favs) setFavorites(JSON.parse(favs));
  }, []);

  useEffect(() => {
    localStorage.setItem('iptv_playlists', JSON.stringify(playlists));
  }, [playlists]);

  useEffect(() => {
    localStorage.setItem('iptv_favorites', JSON.stringify(favorites));
  }, [favorites]);

  const activePlaylist = useMemo(() => 
    playlists.find(p => p.id === activePlaylistId), 
    [playlists, activePlaylistId]
  );

  const groups = useMemo(() => {
    if (!activePlaylist) return [];
    const uniqueGroups = Array.from(new Set(activePlaylist.channels.map(c => c.group || 'Général')));
    return uniqueGroups.sort();
  }, [activePlaylist]);

  const filteredChannels = useMemo(() => {
    let base = viewMode === 'favorites' 
      ? playlists.flatMap(p => p.channels).filter(c => favorites.includes(c.url))
      : (activePlaylist?.channels || []);
    
    if (activeGroup && viewMode === 'explorer') {
      base = base.filter(c => (c.group || 'Général') === activeGroup);
    }

    return base.filter(c => 
      c.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [activePlaylist, searchQuery, activeGroup, viewMode, favorites, playlists]);

  const handleAddPlaylist = async () => {
    if (!newPlaylistUrl) return;
    setLoading(true);
    try {
      const playlist = await fetchPlaylistFromUrl(newPlaylistUrl);
      if (newPlaylistName) playlist.name = newPlaylistName;
      setPlaylists(prev => [...prev, playlist]);
      setActivePlaylistId(playlist.id);
      setViewMode('dashboard');
      setShowAddModal(false);
      setNewPlaylistUrl('');
      setNewPlaylistName('');
    } catch (err) {
      alert('Erreur de connexion. Veuillez vérifier l\'URL M3U.');
    } finally {
      setLoading(false);
    }
  };

  const toggleFavorite = (channel: Channel, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites(prev => 
      prev.includes(channel.url) 
        ? prev.filter(url => url !== channel.url)
        : [...prev, channel.url]
    );
  };

  const FolderIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-400">
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
    </svg>
  );

  return (
    <div className="flex h-screen bg-[#050507] text-slate-100 overflow-hidden" dir="ltr">
      {/* Sidebar Iconique */}
      <aside className="w-24 bg-[#08080a] border-r border-white/5 flex flex-col items-center py-10 shrink-0 z-40">
        <div className="w-14 h-14 bg-royal-gradient rounded-3xl flex items-center justify-center shadow-2xl shadow-indigo-500/40 mb-12">
          <PlayIcon />
        </div>
        
        <nav className="flex flex-col gap-8">
          <button onClick={() => setViewMode('dashboard')} className={`p-4 rounded-2xl transition-all ${viewMode === 'dashboard' ? 'bg-indigo-600/20 text-indigo-400 ring-1 ring-indigo-500/50' : 'text-zinc-600 hover:text-indigo-400'}`} title="Dashboard">
            <MenuIcon />
          </button>
          <button onClick={() => { setViewMode('explorer'); setActiveGroup(null); }} className={`p-4 rounded-2xl transition-all ${viewMode === 'explorer' ? 'bg-indigo-600/20 text-indigo-400 ring-1 ring-indigo-500/50' : 'text-zinc-600 hover:text-indigo-400'}`} title="Explorateur">
            <PlayIcon />
          </button>
          <button onClick={() => setViewMode('favorites')} className={`p-4 rounded-2xl transition-all ${viewMode === 'favorites' ? 'bg-indigo-600/20 text-indigo-400 ring-1 ring-indigo-500/50' : 'text-zinc-600 hover:text-indigo-400'}`} title="Favoris">
            <HeartIcon filled={viewMode === 'favorites'} />
          </button>
        </nav>

        <button onClick={() => setShowAddModal(true)} className="mt-auto p-4 rounded-2xl text-zinc-600 hover:text-indigo-400 border border-dashed border-zinc-800" title="Ajouter une playlist">
          <PlusIcon />
        </button>
      </aside>

      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Header Professionnel */}
        <header className="h-24 px-12 flex items-center justify-between border-b border-white/5 bg-black/20 backdrop-blur-2xl z-20">
          <div className="flex items-center gap-6 w-full max-w-2xl">
            <SearchIcon />
            <input 
              type="text" 
              placeholder="Rechercher une chaîne ou un film..."
              className="bg-transparent border-none outline-none w-full text-xl font-semibold placeholder:text-zinc-700"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          {activeChannel && (
            <button onClick={() => setActiveChannel(null)} className="px-6 py-2 bg-zinc-900 rounded-full text-sm font-bold text-zinc-400 hover:bg-zinc-800 transition-all flex items-center gap-2">
              Quitter le lecteur <ArrowLeftIcon />
            </button>
          )}
        </header>

        <div className="flex-1 overflow-y-auto p-12 custom-scrollbar">
          {/* Lecteur Vidéo */}
          {activeChannel && (
            <div className="mb-12 w-full aspect-video bg-black rounded-[3rem] overflow-hidden border border-white/10 shadow-2xl relative group">
              <VideoPlayer channel={activeChannel} />
              <div className="absolute top-8 right-8 flex gap-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={(e) => toggleFavorite(activeChannel, e)} className={`p-5 rounded-3xl border backdrop-blur-xl transition-all ${favorites.includes(activeChannel.url) ? 'bg-rose-600 border-rose-500' : 'bg-black/60 border-white/10 text-white'}`}>
                  <HeartIcon filled={favorites.includes(activeChannel.url)} />
                </button>
              </div>
            </div>
          )}

          {viewMode === 'dashboard' && (
            <div className="animate-in fade-in slide-in-from-bottom-5 duration-700">
              <h1 className="text-6xl font-black mb-4 text-royal-gradient italic tracking-tight">Bibliothèque Intelligente</h1>
              <p className="text-zinc-500 text-lg mb-12">Bienvenue sur IPTVjilit Pro. Votre contenu, parfaitement organisé.</p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
                 {[
                   { label: 'Chaînes en direct', value: activePlaylist?.channels.length || 0, color: 'indigo' },
                   { label: 'Favoris', value: favorites.length, color: 'rose' },
                   { label: 'Catégories', value: groups.length, color: 'violet' },
                   { label: 'Playlists', value: playlists.length, color: 'emerald' },
                 ].map((stat, i) => (
                   <div key={i} className="bg-zinc-900/40 p-10 rounded-[2.5rem] border border-white/5 relative overflow-hidden group">
                      <div className={`absolute -top-10 -right-10 w-32 h-32 bg-${stat.color}-500 opacity-5 blur-3xl group-hover:opacity-10 transition-opacity`}></div>
                      <p className="text-zinc-500 text-xs font-black uppercase tracking-widest mb-2">{stat.label}</p>
                      <p className="text-5xl font-black">{stat.value}</p>
                   </div>
                 ))}
              </div>

              {/* Dossiers de Catégories */}
              <h2 className="text-3xl font-black mb-8">Explorer par Catégorie</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6">
                <div onClick={() => {setViewMode('explorer'); setActiveGroup(null);}} className="folder-card p-8 rounded-[2rem] flex flex-col items-center text-center cursor-pointer">
                  <FolderIcon />
                  <span className="mt-4 font-bold text-lg">Toutes</span>
                  <span className="text-xs text-zinc-600 mt-1 uppercase">Dossier Principal</span>
                </div>
                {groups.slice(0, 11).map(group => (
                  <div key={group} onClick={() => {setActiveGroup(group); setViewMode('explorer');}} className="folder-card p-8 rounded-[2rem] flex flex-col items-center text-center cursor-pointer">
                    <FolderIcon />
                    <span className="mt-4 font-bold text-lg truncate w-full px-2">{group}</span>
                    <span className="text-[10px] text-zinc-600 mt-1 uppercase tracking-tighter">Contenu Dédié</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(viewMode === 'explorer' || viewMode === 'favorites') && (
            <div className="animate-in fade-in duration-500">
               <div className="flex items-center justify-between mb-12">
                  <h2 className="text-4xl font-black">{activeGroup || (viewMode === 'favorites' ? 'Mes Favoris' : 'Toutes les chaînes')}</h2>
                  <div className="bg-zinc-900 px-6 py-2 rounded-full text-zinc-500 font-bold text-sm">
                    {filteredChannels.length} éléments
                  </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-8">
                  {filteredChannels.map(channel => (
                    <div 
                      key={channel.id}
                      onClick={() => setActiveChannel(channel)}
                      className={`group relative bg-zinc-900/30 border rounded-[3rem] p-8 transition-all cursor-pointer hover:shadow-2xl hover:shadow-indigo-500/10 ${activeChannel?.url === channel.url ? 'border-indigo-600 bg-indigo-600/10' : 'border-white/5 hover:border-indigo-500/30'}`}
                    >
                      <div className="flex items-center gap-6">
                        <div className="w-28 h-28 bg-zinc-900 rounded-[2rem] flex items-center justify-center p-4 shrink-0 border border-white/5 shadow-inner group-hover:scale-105 transition-transform">
                          {channel.logo ? (
                            <img src={channel.logo} alt="" className="w-full h-full object-contain" onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/150?text=TV')}/>
                          ) : (
                            <span className="text-4xl font-black text-zinc-700">{channel.name[0]}</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-2xl font-black text-white truncate leading-tight group-hover:text-indigo-400 transition-colors">{channel.name}</h4>
                          <p className="text-xs text-zinc-500 font-bold uppercase truncate mt-2">{channel.group || 'Sans groupe'}</p>
                          <div className="mt-5 flex items-center gap-2">
                             <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></div>
                             <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">En Direct • HD</span>
                          </div>
                        </div>
                      </div>
                      <button 
                        onClick={(e) => toggleFavorite(channel, e)}
                        className={`absolute top-8 left-8 p-3 rounded-2xl transition-all ${favorites.includes(channel.url) ? 'text-rose-500 bg-rose-500/10' : 'text-zinc-700 opacity-0 group-hover:opacity-100'}`}
                      >
                        <HeartIcon filled={favorites.includes(channel.url)} />
                      </button>
                    </div>
                  ))}
               </div>
            </div>
          )}
        </div>
      </main>

      {/* Modal d'ajout de Playlist */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/95 backdrop-blur-2xl z-[100] flex items-center justify-center p-6">
          <div className="bg-[#0c0c0f] w-full max-w-2xl rounded-[4rem] border border-white/10 shadow-3xl p-12 animate-in zoom-in duration-300">
            <h3 className="text-5xl font-black mb-8 italic text-royal-gradient leading-tight">Nouvelle <br/> Source de Contenu</h3>
            <div className="space-y-8">
              <div>
                <label className="text-xs font-black text-zinc-600 uppercase block mb-3 ml-2">Nom de la Playlist</label>
                <input 
                  type="text" 
                  placeholder="Ex: Mon Abonnement Premium"
                  className="w-full bg-zinc-900 border border-white/5 rounded-3xl py-6 px-8 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold text-xl"
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs font-black text-zinc-600 uppercase block mb-3 ml-2">URL M3U / M3U8</label>
                <input 
                  type="text" 
                  placeholder="https://serveur.com/playlist.m3u"
                  className="w-full bg-zinc-900 border border-white/5 rounded-3xl py-6 px-8 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-mono text-indigo-400"
                  value={newPlaylistUrl}
                  onChange={(e) => setNewPlaylistUrl(e.target.value)}
                />
              </div>
            </div>
            <div className="mt-12 flex gap-6">
              <button onClick={() => setShowAddModal(false)} className="flex-1 bg-zinc-800 text-white font-black py-6 rounded-[2rem]">Annuler</button>
              <button 
                disabled={loading || !newPlaylistUrl}
                onClick={handleAddPlaylist}
                className="flex-2 bg-royal-gradient text-white font-black py-6 rounded-[2rem] shadow-2xl shadow-indigo-500/30 disabled:opacity-50"
              >
                {loading ? 'Connexion...' : 'Confirmer la Connexion'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
