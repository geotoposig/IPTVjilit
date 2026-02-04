
import React, { useState, useEffect, useMemo } from 'react';
import { Playlist, Channel } from './types';
import { fetchPlaylistFromUrl } from './services/playlistParser';
import { 
  PlayIcon, PlusIcon, HeartIcon, SearchIcon, MenuIcon, ArrowLeftIcon 
} from './components/Icons';
import VideoPlayer from './components/VideoPlayer';

const App: React.FC = () => {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [activeChannel, setActiveChannel] = useState<Channel | null>(null);
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPlaylistUrl, setNewPlaylistUrl] = useState('');
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [loading, setLoading] = useState(false);
  const [isPlayerFullscreen, setIsPlayerFullscreen] = useState(false);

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
    let base = activePlaylist?.channels || [];
    
    if (activeGroup === 'Favorites') {
      base = playlists.flatMap(p => p.channels).filter(c => favorites.includes(c.url));
    } else if (activeGroup && activeGroup !== 'AZ') {
      base = base.filter(c => (c.group || 'Général') === activeGroup);
    }

    return base.filter(c => 
      c.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [activePlaylist, searchQuery, activeGroup, favorites, playlists]);

  const handleAddPlaylist = async () => {
    if (!newPlaylistUrl) return;
    setLoading(true);
    try {
      const playlist = await fetchPlaylistFromUrl(newPlaylistUrl);
      if (newPlaylistName) playlist.name = newPlaylistName;
      setPlaylists(prev => [...prev, playlist]);
      setActivePlaylistId(playlist.id);
      setShowAddModal(false);
      setNewPlaylistUrl('');
      setNewPlaylistName('');
    } catch (err) {
      alert('Erreur lors du chargement de la liste.');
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

  return (
    <div className="flex h-screen w-full bg-[#f0f0f0] text-[#1a1a1a] overflow-hidden select-none">
      
      {/* COLONNE 1 : NAVIGATION GLOBALE (Bord gauche) */}
      <aside className="w-16 sidebar-main flex flex-col items-center py-6 gap-8 z-50">
        <div className="text-[#e91e63] p-2 hover:bg-gray-100 rounded-lg cursor-pointer">
          <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="15" rx="2" ry="2"></rect><polyline points="17 2 12 7 7 2"></polyline></svg>
          <span className="block text-[8px] font-bold text-center mt-1">TV</span>
        </div>
        <div className="text-gray-400 p-2 hover:bg-gray-100 rounded-lg cursor-pointer group">
          <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:text-gray-700"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect><rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect></svg>
          <span className="block text-[8px] font-bold text-center mt-1 uppercase">Séries</span>
        </div>
        <div className="text-gray-400 p-2 hover:bg-gray-100 rounded-lg cursor-pointer group">
          <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:text-gray-700"><rect x="4" y="2" width="16" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12" y2="18"></line></svg>
          <span className="block text-[8px] font-bold text-center mt-1 uppercase">Films</span>
        </div>
        <div className="text-gray-400 p-2 hover:bg-gray-100 rounded-lg cursor-pointer group" onClick={() => setShowAddModal(true)}>
          <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:text-gray-700"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
        </div>
        <div className="mt-auto text-gray-400 p-2 hover:bg-gray-100 rounded-lg cursor-pointer">
          <MenuIcon />
          <span className="block text-[8px] font-bold text-center mt-1 uppercase">Menu</span>
        </div>
      </aside>

      {/* COLONNE 2 : CATEGORIES (Bulles) */}
      <aside className="w-20 sidebar-categories flex flex-col items-center py-4 gap-3 overflow-y-auto no-scrollbar z-40">
        <div 
          onClick={() => setActiveGroup('AZ')}
          className={`cat-bubble ${activeGroup === 'AZ' ? 'active' : ''}`}
        >AZ</div>
        <div 
          onClick={() => setActiveGroup('Favorites')}
          className={`cat-bubble ${activeGroup === 'Favorites' ? 'active' : ''}`}
        >★</div>
        
        <div className="w-10 h-[1px] bg-gray-200 my-1"></div>

        {groups.map(group => (
          <div 
            key={group}
            onClick={() => setActiveGroup(group)}
            className={`cat-bubble uppercase ${activeGroup === group ? 'active' : ''}`}
            title={group}
          >
            {group.substring(0, 3).toUpperCase()}
          </div>
        ))}
      </aside>

      {/* COLONNE 3 : GRILLE DE CHAINES */}
      <main className="flex-1 channel-grid-container flex flex-col relative overflow-hidden">
        {/* Barre de recherche discrète */}
        <div className="h-16 px-8 flex items-center bg-transparent border-b border-gray-200/50">
          <div className="flex items-center gap-3 w-full max-w-md bg-white/50 px-4 py-2 rounded-lg border border-gray-200">
            <SearchIcon />
            <input 
              type="text" 
              placeholder="Rechercher une chaîne..."
              className="bg-transparent border-none outline-none w-full text-sm font-medium"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Liste des chaînes (Style Screenshot) */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2">
          {filteredChannels.length > 0 ? filteredChannels.map(channel => (
            <div 
              key={channel.id}
              onClick={() => setActiveChannel(channel)}
              className={`channel-row flex items-center p-3 gap-4 ${activeChannel?.url === channel.url ? 'active' : ''}`}
            >
              <div className="w-16 h-12 bg-gray-300 rounded flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
                {channel.logo ? (
                  <img src={channel.logo} alt="" className="w-full h-full object-contain" onError={(e) => (e.currentTarget.src = '')}/>
                ) : (
                  <div className="text-xs font-bold text-gray-500 uppercase">{channel.name.substring(0, 2)}</div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold text-gray-800 truncate uppercase leading-tight">{channel.name}</h4>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">RAW / HD</span>
                </div>
              </div>
              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={(e) => toggleFavorite(channel, e)}
                  className={`p-1.5 transition-colors ${favorites.includes(channel.url) ? 'text-yellow-500' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  <HeartIcon filled={favorites.includes(channel.url)} />
                </button>
                <div className="text-gray-400 hover:text-gray-600 p-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1"></circle><circle cx="12" cy="5" r="1"></circle><circle cx="12" cy="19" r="1"></circle></svg>
                </div>
              </div>
            </div>
          )) : (
            <div className="col-span-full flex flex-col items-center justify-center py-32 text-gray-400">
               <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mb-4 opacity-20"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
               <p className="font-bold">Aucune chaîne trouvée</p>
            </div>
          )}
        </div>
      </main>

      {/* MINI PLAYER (Anchor-style) */}
      {activeChannel && !isPlayerFullscreen && (
        <div className="mini-player-container animate-in slide-in-from-right-10 duration-500 group">
          <div className="absolute inset-0 bg-black">
            <VideoPlayer channel={activeChannel} />
          </div>
          {/* Controls Overlay */}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col">
            <div className="p-3 flex justify-between items-start">
              <p className="text-white text-[10px] font-bold uppercase truncate pr-8">{activeChannel.name}</p>
              <button 
                onClick={() => setIsPlayerFullscreen(true)}
                className="bg-white/20 hover:bg-white/40 p-1.5 rounded-lg text-white"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>
              </button>
            </div>
            <div className="mt-auto p-2 flex justify-end">
               <button onClick={() => setActiveChannel(null)} className="text-white bg-red-600/80 p-1.5 rounded-lg">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
               </button>
            </div>
          </div>
        </div>
      )}

      {/* FULLSCREEN PLAYER */}
      {activeChannel && isPlayerFullscreen && (
        <div className="fixed inset-0 bg-black z-[100] animate-in fade-in duration-300">
          <VideoPlayer channel={activeChannel} />
          <div className="absolute top-8 left-8 flex items-center gap-4">
             <button 
              onClick={() => setIsPlayerFullscreen(false)}
              className="bg-white/10 backdrop-blur-xl border border-white/20 text-white p-4 rounded-full hover:bg-white/20"
             >
               <ArrowLeftIcon />
             </button>
             <div>
                <h2 className="text-white text-2xl font-black uppercase tracking-tight">{activeChannel.name}</h2>
                <p className="text-white/50 text-xs font-bold uppercase tracking-widest">{activeChannel.group || 'En Direct'}</p>
             </div>
          </div>
        </div>
      )}

      {/* MODAL AJOUT (Inspiré par le design épuré) */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="p-8">
              <h3 className="text-2xl font-black mb-6 text-gray-900">Ajouter une liste</h3>
              <div className="space-y-4">
                <input 
                  type="text" 
                  placeholder="Nom de la source"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl py-4 px-6 focus:ring-2 focus:ring-[#e91e63]/20 outline-none transition-all font-bold"
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                />
                <input 
                  type="text" 
                  placeholder="URL M3U (ex: http://server.com/list.m3u)"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl py-4 px-6 focus:ring-2 focus:ring-[#e91e63]/20 outline-none transition-all font-mono text-sm"
                  value={newPlaylistUrl}
                  onChange={(e) => setNewPlaylistUrl(e.target.value)}
                />
              </div>
              <div className="mt-8 flex gap-3">
                <button onClick={() => setShowAddModal(false)} className="flex-1 bg-gray-100 text-gray-600 font-bold py-4 rounded-xl hover:bg-gray-200">Annuler</button>
                <button 
                  disabled={loading || !newPlaylistUrl}
                  onClick={handleAddPlaylist}
                  className="flex-2 bg-[#e91e63] text-white font-bold py-4 rounded-xl shadow-lg shadow-pink-500/30 disabled:opacity-50"
                >
                  {loading ? 'Chargement...' : 'Ajouter maintenant'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default App;
