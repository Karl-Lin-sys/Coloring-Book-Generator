export interface Message {
  role: 'user' | 'model';
  text: string;
}

export type ImageSize = '1K' | '2K' | '4K';

export interface PageData {
  id: string;
  isCover: boolean;
  prompt: string;
  base64Image?: string;
  status: 'pending' | 'generating' | 'completed' | 'error';
  error?: string;
}
