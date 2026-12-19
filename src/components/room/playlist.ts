export interface RoomMusicTrack {
  id: string;
  youtubeId: string;
  title: string;
  artist: string;
  thumbnail: string;
  tags: string;
}

export const ROOM_PLAYLIST: RoomMusicTrack[] = [
  {
    id: "face-down",
    youtubeId: "6Ux6SlOE9Qk",
    title: "Face Down",
    artist: "The Red Jumpsuit Apparatus",
    thumbnail: "https://i.ytimg.com/vi/6Ux6SlOE9Qk/mqdefault.jpg",
    tags: "face down red jumpsuit apparatus rock emo classic",
  },
  {
    id: "golden-brown",
    youtubeId: "d7R7qktqrSM",
    title: "Golden Brown",
    artist: "The Stranglers",
    thumbnail: "https://i.ytimg.com/vi/d7R7qktqrSM/mqdefault.jpg",
    tags: "golden brown the stranglers classic vintage chill",
  },
  {
    id: "karena-wanita",
    youtubeId: "9kw4GTJ8znk",
    title: "Karena Wanita (Ingin Dimengerti)",
    artist: "ADA Band",
    thumbnail: "https://i.ytimg.com/vi/9kw4GTJ8znk/mqdefault.jpg",
    tags: "karena wanita ingin dimengerti ada band indo pop nostalgia",
  },
  {
    id: "hope-to-see-you-again",
    youtubeId: "fI5nZZ96D-w",
    title: "hope to see you again",
    artist: "Antent",
    thumbnail: "https://i.ytimg.com/vi/fI5nZZ96D-w/mqdefault.jpg",
    tags: "hope to see you again antent ambient emotional chill lofi",
  },
  {
    id: "lofi-girl",
    youtubeId: "jfKfPfyJRdk",
    title: "Lofi Girl — Beats to Relax/Study to",
    artist: "Lofi Girl",
    thumbnail: "https://i.ytimg.com/vi/jfKfPfyJRdk/mqdefault.jpg",
    tags: "lofi chill study code musik santai belajar",
  },
  {
    id: "synthwave-radio",
    youtubeId: "4xDzrJKXOOY",
    title: "Synthwave Radio — Chill Coding Beats",
    artist: "Lofi Girl",
    thumbnail: "https://i.ytimg.com/vi/4xDzrJKXOOY/mqdefault.jpg",
    tags: "synthwave coding night neon gaming",
  },
];
