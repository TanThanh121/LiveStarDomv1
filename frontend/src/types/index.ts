export interface Stream {
  id: string;
  title: string;
  thumbnail: string;
  category: string;
  viewers: number;
  playbackUrl?: string;
  channel?: { name?: string; customURL?: string };
  tags?: string[];
}

export interface Message {
  id: string;
  text: string;
  user: {
    username: string;
    avatar: string;
  };
}
