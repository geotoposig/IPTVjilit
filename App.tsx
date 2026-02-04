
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
    ).sort((a, b) => a.name.localeCompare(b.name));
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
      alert('Erreur lors du chargement. Vérifiez votre lien M3U.');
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
    <div className="flex h-screen w-full bg-[#f3f4f6] text-[#1a1a1a] overflow-hidden select-none">
      
      {/* 1. BARRE GLOBALE (Bord Gauche) */}
      <aside className="w-16 sidebar-global flex flex-col items-center py-8 gap-10 z-50">
        <div className="text-[#e91e63] p-2 bg-pink-50 rounded-xl cursor-pointer">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="15" rx="2" ry="2"></rect><polyline points="17 2 12 7 7 2"></polyline></svg>
        </div>
        <div className="text-gray-400 p-2 hover:bg-gray-100 rounded-xl cursor-pointer">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19.82 2H4.18C2.97 2 2 2.97 2 4.18V19.82C2 21.03 2.97 22 4.18 22H19.82C21.03 22 22 21.03 22 19.82V4.18C22 2.97 21.03 2 19.82 2Z"/><path d="M7 2V22"/><path d="M17 2V22"/><path d="M2 12H22"/><path d="M2 7H7"/><path d="M2 17H7"/><path d="M17 17H22"/><path d="M17 7H22"/></svg>
        </div>
        <div className="text-gray-400 p-2 hover:bg-gray-100 rounded-xl cursor-pointer" onClick={() => setShowAddModal(true)}>
          <PlusIcon />
        </div>
        <div className="mt-auto text-gray-400 p-2 hover:bg-gray-100 rounded-xl cursor-pointer">
          <MenuIcon />
        </div>
      </aside>

      {/* 2. GROUPES / CATÉGORIES (Vertical) */}
      <aside className="w-16 sidebar-groups flex flex-col items-center py-6 gap-3 overflow-y-auto no-scrollbar z-40">
        <div 
          onClick={() => setActiveGroup('AZ')}
          className={`cat-bubble ${activeGroup === 'AZ' || !activeGroup ? 'active' : ''}`}
        >AZ</div>
        <div 
          onClick={() => setActiveGroup('Favorites')}
          className={`cat-bubble ${activeGroup === 'Favorites' ? 'active' : ''}`}
        >★</div>
        
        <div className="w-8 h-[1px] bg-gray-200 my-2"></div>

        {groups.map(group => (
          <div 
            key={group}
            onClick={() => setActiveGroup(group)}
            className={`cat-bubble uppercase ${activeGroup === group ? 'active' : ''}`}
            title={group}
          >
            {group.substring(0, 2).toUpperCase()}
          </div>
        ))}
      </aside>

      {/* 3. LISTE DES CHAINES (Panneau Central) */}
      <section className="channel-list-panel flex flex-col z-30 shadow-lg">
        {/* Recherche */}
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center gap-3 bg-gray-100 px-4 py-2 rounded-lg">
            <SearchIcon />
            <input 
              type="text" 
              placeholder="Trouver une chaîne..."
              className="bg-transparent border-none outline-none w-full text-xs font-bold"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Liste */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {filteredChannels.length > 0 ? filteredChannels.map(channel => (
            <div 
              key={channel.id}
              onClick={() => setActiveChannel(channel)}
              className={`channel-item ${activeChannel?.url === channel.url ? 'active' : ''}`}
            >
              <div className="channel-logo-container">
                {channel.logo ? (
                  <img src={channel.logo} alt="" className="w-full h-full object-contain" onError={(e) => (e.currentTarget.src = '')}/>
                ) : (
                  <span className="text-[10px] font-black text-gray-400">{channel.name.substring(0, 2).toUpperCase()}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-[13px] font-bold text-gray-800 truncate uppercase tracking-tight">{channel.name}</h4>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[9px] font-bold text-gray-400 uppercase">DIRECT • HD</span>
                </div>
              </div>
              <button 
                onClick={(e) => toggleFavorite(channel, e)}
                className={`p-1.5 transition-colors ${favorites.includes(channel.url) ? 'text-red-500' : 'text-gray-300 hover:text-gray-500'}`}
              >
                <HeartIcon filled={favorites.includes(channel.url)} />
              </button>
            </div>
          )) : (
            <div className="flex flex-col items-center justify-center py-20 text-gray-300 opacity-50 px-10 text-center">
               <PlayIcon />
               <p className="mt-4 text-xs font-bold">Aucune chaîne dans cette catégorie</p>
            </div>
          )}
        </div>
      </section>

      {/* 4. LECTEUR PRINCIPAL (Côté Droit) */}
      <main className="player-main-panel">
        {activeChannel ? (
          <>
            <VideoPlayer channel={activeChannel} />
            <div className="player-overlay absolute inset-0 z-10"></div>
            
            {/* Info Overlay */}
            <div className="absolute top-10 left-10 z-20 flex flex-col gap-1">
               <div className="flex items-center gap-3">
                  <span className="bg-[#e91e63] text-white text-[10px] font-black px-2 py-0.5 rounded tracking-widest uppercase">Live</span>
                  <h2 className="text-white text-3xl font-black uppercase tracking-tight drop-shadow-lg">{activeChannel.name}</h2>
               </div>
               <p className="text-gray-400 text-sm font-bold uppercase tracking-widest drop-shadow-md">{activeChannel.group || 'Général'}</p>
            </div>
          </>
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center text-center p-20">
             <div className="w-32 h-32 bg-gray-900 rounded-full flex items-center justify-center mb-8 border border-gray-800 shadow-2xl">
                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#e91e63" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
             </div>
             <h2 className="text-white text-4xl font-black mb-4 uppercase italic tracking-tighter">IPTVjilit Pro</h2>
             <p className="text-gray-500 text-lg font-medium max-w-md">Sélectionnez une chaîne dans la liste à gauche pour commencer le visionnage instantanément.</p>
          </div>
        )}
      </main>

      {/* Modal d'ajout */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-6">
          <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="p-10">
              <h3 className="text-3xl font-black mb-8 text-gray-900 tracking-tighter">Nouveau flux TV</h3>
              <div className="space-y-5">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase ml-2">Titre du service</label>
                  <input 
                    type="text" 
                    placeholder="Ex: Abonnement Platinum"
                    className="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-6 focus:ring-4 focus:ring-[#e91e63]/10 outline-none transition-all font-bold"
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase ml-2">Lien de la Playlist (M3U)</label>
                  <input 
                    type="text" 
                    placeholder="https://server.com/list.m3u"
                    className="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-6 focus:ring-4 focus:ring-[#e91e63]/10 outline-none transition-all font-mono text-sm"
                    value={newPlaylistUrl}
                    onChange={(e) => setNewPlaylistUrl(e.target.value)}
                  />
                </div>
              </div>
              <div className="mt-10 flex gap-4">
                <button onClick={() => setShowAddModal(false)} className="flex-1 bg-gray-100 text-gray-500 font-bold py-5 rounded-2xl hover:bg-gray-200 transition-colors">Annuler</button>
                <button 
                  disabled={loading || !newPlaylistUrl}
                  onClick={handleAddPlaylist}
                  className="flex-[2] bg-[#e91e63] text-white font-bold py-5 rounded-2xl shadow-xl shadow-pink-500/30 disabled:opacity-50 transition-transform active:scale-95"
                >
                  {loading ? 'Connexion en cours...' : 'Connecter le flux'}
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
