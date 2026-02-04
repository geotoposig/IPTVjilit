
import { Channel, Playlist } from '../types';

export const parseM3U = (content: string, name: string): Playlist => {
  const lines = content.split('\n');
  const channels: Channel[] = [];
  let currentChannel: Partial<Channel> = {};

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (line.startsWith('#EXTINF:')) {
      const nameMatch = line.match(/,(.*)$/);
      const logoMatch = line.match(/tvg-logo="([^"]*)"/);
      const groupMatch = line.match(/group-title="([^"]*)"/);
      const tvgIdMatch = line.match(/tvg-id="([^"]*)"/);

      currentChannel = {
        name: nameMatch ? nameMatch[1].trim() : 'Chaîne inconnue',
        logo: logoMatch ? logoMatch[1] : undefined,
        group: groupMatch ? groupMatch[1] : 'Général',
        tvgId: tvgIdMatch ? tvgIdMatch[1] : undefined,
        id: Math.random().toString(36).substr(2, 9)
      };
    } else if (line.startsWith('http') || line.includes('://')) {
      if (currentChannel.name) {
        currentChannel.url = line;
        channels.push(currentChannel as Channel);
        currentChannel = {};
      }
    }
  }

  return {
    id: Math.random().toString(36).substr(2, 9),
    name: name || 'Playlist sans titre',
    channels,
    addedAt: Date.now()
  };
};

export const fetchPlaylistFromUrl = async (url: string): Promise<Playlist> => {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Échec du chargement');
    const text = await response.text();
    const name = url.split('/').pop()?.replace('.m3u', '') || 'Nouvel Abonnement';
    const playlist = parseM3U(text, name);
    playlist.url = url;
    return playlist;
  } catch (err) {
    console.warn("Direct fetch failed, trying proxy...");
    const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
    const response = await fetch(proxyUrl);
    const data = await response.json();
    const playlist = parseM3U(data.contents, "Abonnement (via Proxy)");
    playlist.url = url;
    return playlist;
  }
};
