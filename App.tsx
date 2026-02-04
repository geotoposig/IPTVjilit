
import React, { useState, useEffect, useMemo } from 'react';
import { Playlist, Channel, ViewMode } from './types';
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
    const uniqueGroups = Array.from(new Set(activePlaylist.channels.map(c => c.group || 'عام')));
    return uniqueGroups.sort();
  }, [activePlaylist]);

  const filteredChannels = useMemo(() => {
    let baseChannels = viewMode === 'favorites' 
      ? playlists.flatMap(p => p.channels).filter(c => favorites.includes(c.url))
      : (activePlaylist?.channels || []);
    
    if (activeGroup && viewMode === 'explorer') {
      baseChannels = baseChannels.filter(c => (c.group || 'عام') === activeGroup);
    }

    return baseChannels.filter(c => 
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
      alert('حدث خطأ أثناء تحميل القائمة. تأكد من صحة الرابط أو سياسة CORS.');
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
    <div className="flex h-screen bg-[#050507] text-slate-100 overflow-hidden" dir="rtl">
      {/* القائمة الجانبية 1: الأيقونات الرئيسية */}
      <aside className="w-20 bg-[#0a0a0c] border-l border-white/5 flex flex-col items-center py-8 shrink-0 z-40">
        <div className="w-12 h-12 bg-royal-gradient rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/30 mb-10">
          <PlayIcon />
        </div>
        
        <nav className="flex flex-col gap-6">
          <button 
            onClick={() => setViewMode('dashboard')}
            className={`p-4 rounded-2xl transition-all ${viewMode === 'dashboard' ? 'bg-indigo-600 text-white shadow-indigo-500/20' : 'text-zinc-600 hover:text-indigo-400'}`}
          >
            <MenuIcon />
          </button>
          <button 
            onClick={() => { setViewMode('explorer'); setActiveGroup(null); }}
            className={`p-4 rounded-2xl transition-all ${viewMode === 'explorer' ? 'bg-indigo-600 text-white shadow-indigo-500/20' : 'text-zinc-600 hover:text-indigo-400'}`}
          >
            <PlayIcon />
          </button>
          <button 
            onClick={() => setViewMode('favorites')}
            className={`p-4 rounded-2xl transition-all ${viewMode === 'favorites' ? 'bg-indigo-600 text-white shadow-indigo-500/20' : 'text-zinc-600 hover:text-indigo-400'}`}
          >
            <HeartIcon filled={viewMode === 'favorites'} />
          </button>
        </nav>

        <button 
          onClick={() => setShowAddModal(true)}
          className="mt-auto p-4 rounded-2xl text-zinc-600 hover:text-indigo-400 border border-dashed border-zinc-800"
        >
          <PlusIcon />
        </button>
      </aside>

      {/* القائمة الجانبية 2: التصنيفات (تظهر في وضع المستكشف) */}
      {viewMode === 'explorer' && (
        <aside className="w-64 bg-[#0c0c0f] border-l border-white/5 flex flex-col shrink-0 z-30 animate-in slide-in-from-right duration-300">
          <div className="p-6 border-b border-white/5">
            <h2 className="text-lg font-bold text-indigo-400">التصنيفات</h2>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
            <button 
              onClick={() => setActiveGroup(null)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${!activeGroup ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20' : 'text-zinc-500 hover:bg-white/5'}`}
            >
              <span className="font-semibold">الكل</span>
              <span className="text-[10px] bg-zinc-800 px-2 py-0.5 rounded-full">{activePlaylist?.channels.length || 0}</span>
            </button>
            {groups.map(group => (
              <button 
                key={group}
                onClick={() => setActiveGroup(group)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${activeGroup === group ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20' : 'text-zinc-500 hover:bg-white/5'}`}
              >
                <span className="font-semibold truncate ml-2">{group}</span>
                <div className={`w-1.5 h-1.5 rounded-full ${activeGroup === group ? 'bg-indigo-500 shadow-[0_0_8px_indigo]' : 'bg-zinc-800'}`}></div>
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* المحتوى الرئيسي */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* شريط البحث العلوي */}
        <header className="h-20 px-10 flex items-center justify-between glass-panel z-20">
          <div className="flex items-center gap-4 w-full max-w-xl">
            <SearchIcon />
            <input 
              type="text" 
              placeholder="بحث في القنوات..."
              className="bg-transparent border-none outline-none w-full text-lg font-medium placeholder:text-zinc-600"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          {activeChannel && (
            <button 
              onClick={() => setActiveChannel(null)}
              className="text-sm font-bold text-zinc-500 hover:text-white flex items-center gap-2"
            >
              إغلاق المشغل <ArrowLeftIcon />
            </button>
          )}
        </header>

        <div className="flex-1 overflow-y-auto p-10 custom-scrollbar">
          {/* مشغل الفيديو العائم أو المثبت */}
          {activeChannel && (
            <div className="mb-10 w-full aspect-video bg-black rounded-[2.5rem] overflow-hidden border border-white/10 shadow-2xl relative group">
              <VideoPlayer channel={activeChannel} />
              <div className="absolute top-6 left-6 flex gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={(e) => toggleFavorite(activeChannel, e)}
                  className={`p-4 rounded-2xl border backdrop-blur-md transition-all ${favorites.includes(activeChannel.url) ? 'bg-rose-600 border-rose-500' : 'bg-black/60 border-white/10'}`}
                >
                  <HeartIcon filled={favorites.includes(activeChannel.url)} />
                </button>
              </div>
            </div>
          )}

          {viewMode === 'dashboard' && (
            <div className="animate-in fade-in duration-700">
              <h1 className="text-5xl font-black mb-10 text-royal-gradient">استكشف المحتوى</h1>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 <div className="p-8 rounded-[2rem] bg-indigo-600/5 border border-indigo-500/10">
                    <p className="text-zinc-500 text-xs font-bold uppercase mb-2">إجمالي القنوات</p>
                    <p className="text-4xl font-black">{activePlaylist?.channels.length || 0}</p>
                 </div>
                 <div className="p-8 rounded-[2rem] bg-violet-600/5 border border-violet-500/10">
                    <p className="text-zinc-500 text-xs font-bold uppercase mb-2">المفضلة</p>
                    <p className="text-4xl font-black">{favorites.length}</p>
                 </div>
                 <div className="p-8 rounded-[2rem] bg-zinc-800/20 border border-white/5 cursor-pointer hover:border-indigo-500/30 transition-all" onClick={() => setShowAddModal(true)}>
                    <p className="text-zinc-500 text-xs font-bold uppercase mb-2">قائمة جديدة</p>
                    <p className="text-4xl font-black">+</p>
                 </div>
              </div>
            </div>
          )}

          {(viewMode === 'explorer' || viewMode === 'favorites') && (
            <div className="animate-in slide-in-from-bottom-5 duration-500">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-3xl font-black">{activeGroup || (viewMode === 'favorites' ? 'المفضلة' : 'كل القنوات')}</h2>
                <p className="text-zinc-500 font-bold">{filteredChannels.length} قناة</p>
              </div>

              {/* شبكة القنوات: تكبير الأسماء والشعارات */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
                {filteredChannels.map(channel => (
                  <div 
                    key={channel.id}
                    onClick={() => setActiveChannel(channel)}
                    className={`group relative bg-[#0c0c0f] border rounded-[2.5rem] p-6 transition-all cursor-pointer hover:translate-y-[-8px] hover:shadow-2xl hover:shadow-indigo-500/20 ${activeChannel?.url === channel.url ? 'border-indigo-600 bg-indigo-600/10 shadow-lg shadow-indigo-500/10' : 'border-white/5 hover:border-indigo-500/40'}`}
                  >
                    <div className="flex items-center gap-6">
                      <div className="w-24 h-24 bg-zinc-900 rounded-3xl flex items-center justify-center p-3 shrink-0 border border-white/5 overflow-hidden group-hover:scale-105 transition-transform shadow-inner">
                        {channel.logo ? (
                          <img src={channel.logo} alt="" className="w-full h-full object-contain" onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/150?text=TV')}/>
                        ) : (
                          <span className="text-3xl font-black text-zinc-700">{channel.name[0]}</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-2xl font-black text-white truncate leading-tight group-hover:text-indigo-400 transition-colors">{channel.name}</h4>
                        <p className="text-xs text-zinc-500 font-bold uppercase truncate mt-1">{channel.group || 'عام'}</p>
                        <div className="mt-4 flex items-center gap-2">
                           <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                           <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">بث مباشر</span>
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={(e) => toggleFavorite(channel, e)}
                      className={`absolute top-6 left-6 p-2 rounded-xl transition-all ${favorites.includes(channel.url) ? 'text-rose-500 opacity-100' : 'text-zinc-700 opacity-0 group-hover:opacity-100 hover:text-white'}`}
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

      {/* مودال الإضافة */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[100] flex items-center justify-center p-4">
          <div className="bg-[#0c0c0f] w-full max-w-xl rounded-[3rem] border border-white/10 shadow-2xl overflow-hidden animate-in zoom-in duration-300">
            <div className="p-10">
              <h3 className="text-3xl font-black mb-6 italic">إضافة قائمة جديدة</h3>
              <div className="space-y-6">
                <div>
                  <label className="text-xs font-bold text-zinc-600 uppercase block mb-2">اسم القائمة</label>
                  <input 
                    type="text" 
                    placeholder="مثال: الباقة الرياضية"
                    className="w-full bg-zinc-900 border border-white/5 rounded-2xl py-4 px-6 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold"
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-zinc-600 uppercase block mb-2">رابط M3U</label>
                  <input 
                    type="text" 
                    placeholder="https://server.com/playlist.m3u"
                    className="w-full bg-zinc-900 border border-white/5 rounded-2xl py-4 px-6 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-mono text-sm"
                    value={newPlaylistUrl}
                    onChange={(e) => setNewPlaylistUrl(e.target.value)}
                  />
                </div>
              </div>
              <div className="mt-10 flex gap-4">
                <button 
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 bg-zinc-800 text-white font-bold py-5 rounded-2xl"
                >إلغاء</button>
                <button 
                  disabled={loading || !newPlaylistUrl}
                  onClick={handleAddPlaylist}
                  className="flex-1 bg-royal-gradient text-white font-bold py-5 rounded-2xl shadow-xl shadow-indigo-500/20 disabled:opacity-50"
                >{loading ? 'جاري التحميل...' : 'اتصال الآن'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
