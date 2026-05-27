export interface Chat {
  id: number;
  jid: string;
  partnerName: string;
  displayName: string;
  isGroup: boolean;
  unreadCount: number;
  lastMessageText: string;
  lastMessageDateRaw: number;
  lastMessageDateUnix: number;
  lastMessageDateStr: string;
}

export interface MediaInfo {
  pk: number;
  localPath: string;
  filename: string;
  status: 'present' | 'missing';
  url: string | null;
  type: 'image' | 'audio' | 'video' | 'document';
  fileSize: number;
  duration: number;
}

export interface RawMetadata {
  Z_PK: number;
  ZISFROMME: number;
  ZMESSAGETYPE: number;
  ZTEXT: string | null;
  ZMESSAGEDATE: number;
  ZMESSAGEDATE_unix: number;
  ZMESSAGEDATE_readable: string;
  ZFROMJID: string | null;
  ZPUSHNAME: string | null;
  ZGROUPEVENTTYPE: number | null;
  ZMEDIAITEM: number | null;
  media_ZMEDIALOCALPATH?: string;
  media_ZFILESIZE?: number;
  media_ZLATITUDE?: number;
  media_ZLONGITUDE?: number;
  media_ZVCARDNAME?: string;
}

export interface Message {
  pk: number;
  isFromMe: boolean;
  messageType: number;
  text: string;
  dateRaw: number;
  dateUnix: number;
  dateStr: string;
  fromJid: string | null;
  senderName: string;
  groupEventType: number | null;
  latitude: number | null;
  longitude: number | null;
  vcardName: string | null;
  vcardString: string | null;
  media: MediaInfo | null;
  rawMetadata: RawMetadata;
}

export interface Contact {
  pk: number;
  firstname: string;
  fullname: string;
  nickname: string;
  phone: string;
  whatsappId: string;
}

export interface SearchResult {
  msgPk: number;
  chatSessionId: number;
  chatDisplayName: string;
  text: string;
  isFromMe: boolean;
  messageType: number;
  dateUnix: number;
  dateStr: string;
}

export interface InvestigatorNote {
  messagePk: number;
  chatId: number;
  noteText: string;
  category: 'evidencia' | 'suspeito' | 'importante' | 'outros';
  createdAt: string;
  investigatorName: string;
}

export interface StatsData {
  summary: {
    totalChats: number;
    totalMessages: number;
    totalContacts: number;
    totalMediaRecords: number;
    mediaPresentCount: number;
    mediaMissingCount: number;
    mediaPresencePercentage: number;
  };
  messageTypes: { type: string; count: number }[];
  hourlyActivity: { hour: string; count: number }[];
  weekdayActivity: { day: string; count: number }[];
  activeChats: { chatId: number; displayName: string; messageCount: number }[];
}

export interface TableInfo {
  name: string;
  rows: number;
}

export interface DbFileInfo {
  filename: string;
  sizeBytes: number;
  tablesCount: number;
  tables: TableInfo[];
}

export interface DbInfo {
  chatDb: DbFileInfo;
  contactsDb: DbFileInfo;
}

