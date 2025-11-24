export interface Stream {
  id: string;
  title: string;
  thumbnail: string;
  category: string;
  viewerCount: number;
}

export interface Message {
  id: string;
  text: string;
  user: {
    username: string;
    avatar: string;
  };
}
