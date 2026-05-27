import os
import sqlite3
import datetime
from typing import List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse

app = FastAPI(title="WhatsApp Forensic Viewer API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_CHAT = r"c:\Users\brand\Downloads\aula2605_pericia\resources\ChatStorage_anon.sqlite"
DB_CONTACTS = r"c:\Users\brand\Downloads\aula2605_pericia\resources\Contacts_anon.sqlite"
MEDIA_IMAGE_DIR = r"c:\Users\brand\Downloads\aula2605_pericia\resources\Media\files\Image"
MEDIA_AUDIO_DIR = r"c:\Users\brand\Downloads\aula2605_pericia\resources\Media\files\Audio"

def cocoa_to_unix(cocoa_date: Optional[float]) -> float:
    if cocoa_date is None:
        return 0.0
    # Recover anonymized/divided timestamps
    if cocoa_date < 1000000:
        cocoa_date = cocoa_date * 10000
    # Mac Cocoa Epoch starts 2001-01-01. Add 978307200 to convert to Unix Epoch (1970-01-01)
    return cocoa_date + 978307200.0

def format_timestamp(ts: float) -> str:
    if ts == 0.0:
        return ""
    try:
        dt = datetime.datetime.fromtimestamp(ts, datetime.timezone.utc)
        return dt.strftime("%Y-%m-%d %H:%M:%S")
    except Exception:
        return ""

def load_contacts_map():
    """Loads all contacts from Contacts_anon.sqlite into a memory map."""
    contacts_map = {}
    if not os.path.exists(DB_CONTACTS):
        return contacts_map
    
    try:
        conn = sqlite3.connect(DB_CONTACTS)
        cursor = conn.cursor()
        # Query contacts joined with their WhatsApp phone IDs
        cursor.execute("""
            SELECT p.ZWHATSAPPID, c.ZFIRSTNAME, c.ZFULLNAME, c.ZNICKNAME
            FROM ZWAPHONE p
            JOIN ZWACONTACT c ON p.ZCONTACT = c.Z_PK
            WHERE p.ZWHATSAPPID IS NOT NULL
        """)
        for whatsapp_id, firstname, fullname, nickname in cursor.fetchall():
            # Standardize whatsapp_id key (remove any ~ suffix)
            clean_id = whatsapp_id.split('~')[0] if whatsapp_id else ''
            contacts_map[clean_id] = {
                "firstname": firstname or "",
                "fullname": fullname or nickname or firstname or "",
                "nickname": nickname or ""
            }
        conn.close()
    except Exception as e:
        print(f"Error loading contacts map: {e}")
    return contacts_map

# Load contacts cache on start
CONTACTS_CACHE = load_contacts_map()

def get_db_connection(db_path):
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    return conn

@app.get("/api/chats")
def get_chats():
    if not os.path.exists(DB_CHAT):
        raise HTTPException(status_code=404, detail="ChatStorage sqlite database not found.")
        
    try:
        conn = get_db_connection(DB_CHAT)
        cursor = conn.cursor()
        
        # Query chat sessions
        cursor.execute("""
            SELECT Z_PK, ZCONTACTJID, ZPARTNERNAME, ZSESSIONTYPE, ZUNREADCOUNT, ZLASTMESSAGEDATE, ZLASTMESSAGETEXT
            FROM ZWACHATSESSION
            ORDER BY ZLASTMESSAGEDATE DESC
        """)
        rows = cursor.fetchall()
        
        chats = []
        for r in rows:
            jid = r["ZCONTACTJID"]
            partner_name = r["ZPARTNERNAME"]
            session_type = r["ZSESSIONTYPE"]
            
            # Identify display name
            display_name = partner_name
            contact_match = None
            if jid:
                # Extract number part
                num_part = jid.split('@')[0]
                num_part_clean = num_part.split('~')[0]
                contact_match = CONTACTS_CACHE.get(num_part_clean)
                
            if contact_match:
                display_name = contact_match["fullname"]
                
            # Date conversions
            last_msg_date_raw = r["ZLASTMESSAGEDATE"]
            last_msg_unix = cocoa_to_unix(last_msg_date_raw)
            last_msg_time_str = format_timestamp(last_msg_unix)
            
            chats.append({
                "id": r["Z_PK"],
                "jid": jid,
                "partnerName": partner_name,
                "displayName": display_name or jid or "Conversa sem Nome",
                "isGroup": session_type == 1,
                "unreadCount": r["ZUNREADCOUNT"] or 0,
                "lastMessageText": r["ZLASTMESSAGETEXT"] or "",
                "lastMessageDateRaw": last_msg_date_raw,
                "lastMessageDateUnix": last_msg_unix,
                "lastMessageDateStr": last_msg_time_str
            })
            
        # Fallback preview queries for the top 20 chats
        for i, chat in enumerate(chats[:20]):
            if not chat["lastMessageText"]:
                cursor.execute("""
                    SELECT ZTEXT, ZMESSAGETYPE, ZMESSAGEDATE
                    FROM ZWAMESSAGE
                    WHERE ZCHATSESSION = ?
                    ORDER BY Z_PK DESC
                    LIMIT 1
                """, (chat["id"],))
                last_msg = cursor.fetchone()
                if last_msg:
                    text = last_msg["ZTEXT"]
                    mtype = last_msg["ZMESSAGETYPE"]
                    
                    if not text:
                        type_labels = {
                            1: "[Imagem]",
                            2: "[Vídeo]",
                            3: "[Áudio/Nota de Voz]",
                            4: "[Contato vCard]",
                            5: "[Localização]",
                            6: "[Mensagem do Sistema]",
                            10: "[Chamada]"
                        }
                        text = type_labels.get(mtype, "[Mídia/Mensagem]")
                        
                    chat["lastMessageText"] = text
                    
                    if not chat["lastMessageDateRaw"] or chat["lastMessageDateRaw"] == 0:
                        raw_date = last_msg["ZMESSAGEDATE"]
                        chat["lastMessageDateRaw"] = raw_date
                        chat["lastMessageDateUnix"] = cocoa_to_unix(raw_date)
                        chat["lastMessageDateStr"] = format_timestamp(chat["lastMessageDateUnix"])
                        
        conn.close()
        return chats
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.get("/api/chats/{chat_id}/messages")
def get_messages(chat_id: int):
    if not os.path.exists(DB_CHAT):
        raise HTTPException(status_code=404, detail="ChatStorage sqlite database not found.")
        
    try:
        conn = get_db_connection(DB_CHAT)
        cursor = conn.cursor()
        
        # Verify session
        cursor.execute("SELECT ZCONTACTJID, ZPARTNERNAME, ZSESSIONTYPE FROM ZWACHATSESSION WHERE Z_PK = ?", (chat_id,))
        session = cursor.fetchone()
        if not session:
            raise HTTPException(status_code=404, detail="Chat session not found.")
            
        # Query messages with media join
        cursor.execute("""
            SELECT 
                m.Z_PK as msg_pk, 
                m.ZISFROMME as is_from_me, 
                m.ZMESSAGETYPE as message_type, 
                m.ZTEXT as text, 
                m.ZMESSAGEDATE as message_date, 
                m.ZFROMJID as from_jid, 
                m.ZPUSHNAME as push_name,
                m.ZGROUPEVENTTYPE as group_event_type,
                mi.Z_PK as media_pk,
                mi.ZMEDIALOCALPATH as media_local_path,
                mi.ZFILESIZE as media_file_size,
                mi.ZMOVIEDURATION as media_duration,
                mi.ZLATITUDE as latitude,
                mi.ZLONGITUDE as longitude,
                mi.ZVCARDNAME as vcard_name,
                mi.ZVCARDSTRING as vcard_string
            FROM ZWAMESSAGE m
            LEFT JOIN ZWAMEDIAITEM mi ON m.ZMEDIAITEM = mi.Z_PK
            WHERE m.ZCHATSESSION = ?
            ORDER BY m.Z_PK ASC
        """, (chat_id,))
        rows = cursor.fetchall()
        
        messages = []
        for r in rows:
            # Date handling
            msg_date_raw = r["message_date"]
            msg_unix = cocoa_to_unix(msg_date_raw)
            msg_time_str = format_timestamp(msg_unix)
            
            # Sender Display Name mapping
            from_jid = r["from_jid"]
            push_name = r["push_name"]
            is_from_me = r["is_from_me"]
            
            sender_name = "Você" if is_from_me == 1 else (push_name or "")
            if is_from_me == 0 and from_jid:
                # Resolve sender from Contacts cache
                sender_num = from_jid.split('@')[0]
                sender_num_clean = sender_num.split('~')[0]
                contact = CONTACTS_CACHE.get(sender_num_clean)
                if contact:
                    sender_name = contact["fullname"]
                elif not sender_name:
                    sender_name = from_jid.split('@')[0]
                    
            # Media resolution
            media_info = None
            media_local_path = r["media_local_path"]
            if media_local_path:
                basename = os.path.basename(media_local_path)
                
                # Check where the file is (Image or Audio directory)
                is_image = os.path.exists(os.path.join(MEDIA_IMAGE_DIR, basename))
                is_audio = os.path.exists(os.path.join(MEDIA_AUDIO_DIR, basename))
                
                if is_image:
                    media_status = "present"
                    media_url = f"/api/media/image/{basename}"
                    media_type = "image"
                elif is_audio:
                    media_status = "present"
                    media_url = f"/api/media/audio/{basename}"
                    media_type = "audio"
                else:
                    media_status = "missing"
                    media_url = None
                    # Fallback type based on extension
                    ext = os.path.splitext(basename)[1].lower()
                    if ext in ['.jpg', '.jpeg', '.png', '.gif', '.webp']:
                        media_type = "image"
                    elif ext in ['.opus', '.aac', '.wav', '.mp3', '.m4a']:
                        media_type = "audio"
                    elif ext in ['.mov', '.mp4', '.3gp']:
                        media_type = "video"
                    else:
                        media_type = "document"
                        
                media_info = {
                    "pk": r["media_pk"],
                    "localPath": media_local_path,
                    "filename": basename,
                    "status": media_status,
                    "url": media_url,
                    "type": media_type,
                    "fileSize": r["media_file_size"],
                    "duration": r["media_duration"]
                }
                
            # Build SQLite raw metadata for forensics panel
            raw_metadata = {
                "Z_PK": r["msg_pk"],
                "ZISFROMME": r["is_from_me"],
                "ZMESSAGETYPE": r["message_type"],
                "ZTEXT": r["text"],
                "ZMESSAGEDATE": msg_date_raw,
                "ZMESSAGEDATE_unix": msg_unix,
                "ZMESSAGEDATE_readable": msg_time_str,
                "ZFROMJID": r["from_jid"],
                "ZPUSHNAME": r["push_name"],
                "ZGROUPEVENTTYPE": r["group_event_type"],
                "ZMEDIAITEM": r["media_pk"]
            }
            if r["media_pk"]:
                raw_metadata.update({
                    "media_ZMEDIALOCALPATH": r["media_local_path"],
                    "media_ZFILESIZE": r["media_file_size"],
                    "media_ZLATITUDE": r["latitude"],
                    "media_ZLONGITUDE": r["longitude"],
                    "media_ZVCARDNAME": r["vcard_name"]
                })

            messages.append({
                "pk": r["msg_pk"],
                "isFromMe": is_from_me == 1,
                "messageType": r["message_type"],
                "text": r["text"] or "",
                "dateRaw": msg_date_raw,
                "dateUnix": msg_unix,
                "dateStr": msg_time_str,
                "fromJid": from_jid,
                "senderName": sender_name,
                "groupEventType": r["group_event_type"],
                "latitude": r["latitude"],
                "longitude": r["longitude"],
                "vcardName": r["vcard_name"],
                "vcardString": r["vcard_string"],
                "media": media_info,
                "rawMetadata": raw_metadata
            })
            
        conn.close()
        return messages
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.get("/api/chats/{chat_id}/members")
def get_chat_members(chat_id: int):
    if not os.path.exists(DB_CHAT):
        raise HTTPException(status_code=404, detail="Database not found.")
    try:
        conn = get_db_connection(DB_CHAT)
        cursor = conn.cursor()
        cursor.execute("""
            SELECT Z_PK, ZCONTACTNAME, ZFIRSTNAME, ZMEMBERJID, ZISADMIN, ZISACTIVE
            FROM ZWAGROUPMEMBER
            WHERE ZCHATSESSION = ?
        """, (chat_id,))
        rows = cursor.fetchall()
        
        members = []
        for r in rows:
            jid = r["ZMEMBERJID"]
            display_name = r["ZCONTACTNAME"] or r["ZFIRSTNAME"]
            
            if jid:
                clean_jid = jid.split('@')[0].split('~')[0]
                contact = CONTACTS_CACHE.get(clean_jid)
                if contact:
                    display_name = contact["fullname"]
                    
            members.append({
                "pk": r["Z_PK"],
                "displayName": display_name or jid or "Membro sem Nome",
                "jid": jid,
                "isAdmin": r["ZISADMIN"] == 1,
                "isActive": r["ZISACTIVE"] == 1
            })
        conn.close()
        return members
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.get("/api/media/{media_type}/{filename}")
def get_media_file(media_type: str, filename: str):
    if media_type == "image":
        file_path = os.path.join(MEDIA_IMAGE_DIR, filename)
    elif media_type == "audio":
        file_path = os.path.join(MEDIA_AUDIO_DIR, filename)
    else:
        raise HTTPException(status_code=400, detail="Invalid media type.")
        
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Media file not found on disk.")
        
    # Return file response (FastAPI will handle streaming and content-type automatically)
    return FileResponse(file_path)

@app.get("/api/contacts")
def get_contacts():
    if not os.path.exists(DB_CONTACTS):
        raise HTTPException(status_code=404, detail="Contacts sqlite database not found.")
        
    try:
        conn = get_db_connection(DB_CONTACTS)
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT c.Z_PK, c.ZFIRSTNAME, c.ZFULLNAME, c.ZNICKNAME, p.ZPHONE, p.ZWHATSAPPID
            FROM ZWACONTACT c
            LEFT JOIN ZWAPHONE p ON p.ZCONTACT = c.Z_PK
            ORDER BY c.ZFULLNAME ASC
        """)
        rows = cursor.fetchall()
        
        contacts = []
        for r in rows:
            contacts.append({
                "pk": r["Z_PK"],
                "firstname": r["ZFIRSTNAME"] or "",
                "fullname": r["ZFULLNAME"] or r["ZNICKNAME"] or r["ZFIRSTNAME"] or "Sem Nome",
                "nickname": r["ZNICKNAME"] or "",
                "phone": r["ZPHONE"] or "",
                "whatsappId": r["ZWHATSAPPID"] or ""
            })
            
        conn.close()
        return contacts
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.get("/api/search")
def search_messages(q: str):
    if not q:
        return []
    if not os.path.exists(DB_CHAT):
        raise HTTPException(status_code=404, detail="ChatStorage sqlite database not found.")
        
    try:
        conn = get_db_connection(DB_CHAT)
        cursor = conn.cursor()
        
        # Search messages containing the term
        cursor.execute("""
            SELECT 
                m.Z_PK as msg_pk, 
                m.ZISFROMME as is_from_me, 
                m.ZMESSAGETYPE as message_type, 
                m.ZTEXT as text, 
                m.ZMESSAGEDATE as message_date,
                m.ZCHATSESSION as chat_session_id,
                s.ZPARTNERNAME as partner_name,
                s.ZCONTACTJID as partner_jid
            FROM ZWAMESSAGE m
            JOIN ZWACHATSESSION s ON m.ZCHATSESSION = s.Z_PK
            WHERE m.ZTEXT LIKE ?
            ORDER BY m.ZMESSAGEDATE DESC
            LIMIT 200
        """, (f"%{q}%",))
        rows = cursor.fetchall()
        
        results = []
        for r in rows:
            msg_unix = cocoa_to_unix(r["message_date"])
            
            jid = r["partner_jid"]
            display_name = r["partner_name"]
            if jid:
                clean_jid = jid.split('@')[0].split('~')[0]
                contact = CONTACTS_CACHE.get(clean_jid)
                if contact:
                    display_name = contact["fullname"]
                    
            results.append({
                "msgPk": r["msg_pk"],
                "chatSessionId": r["chat_session_id"],
                "chatDisplayName": display_name or jid or "Conversa sem Nome",
                "text": r["text"],
                "isFromMe": r["is_from_me"] == 1,
                "messageType": r["message_type"],
                "dateUnix": msg_unix,
                "dateStr": format_timestamp(msg_unix)
            })
            
        conn.close()
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.get("/api/stats")
def get_stats():
    if not os.path.exists(DB_CHAT):
        raise HTTPException(status_code=404, detail="ChatStorage database not found.")
        
    try:
        conn = get_db_connection(DB_CHAT)
        cursor = conn.cursor()
        
        # Total chats
        cursor.execute("SELECT COUNT(*) FROM ZWACHATSESSION")
        total_chats = cursor.fetchone()[0]
        
        # Total messages
        cursor.execute("SELECT COUNT(*) FROM ZWAMESSAGE")
        total_messages = cursor.fetchone()[0]
        
        # Total media records in DB
        cursor.execute("SELECT COUNT(*) FROM ZWAMEDIAITEM")
        total_media_db = cursor.fetchone()[0]
        
        # Recover dates and compute hourly/daily activity
        # We process this in sqlite or python. Let's do python for datetime operations
        cursor.execute("SELECT ZMESSAGEDATE, ZMESSAGETYPE FROM ZWAMESSAGE")
        date_rows = cursor.fetchall()
        
        hourly_dist = [0] * 24
        weekday_dist = [0] * 7 # Monday = 0, Sunday = 6
        type_counts = {}
        
        type_labels = {
            0: "Texto",
            1: "Imagem",
            2: "Vídeo",
            3: "Áudio/Voz",
            4: "Contato (vCard)",
            5: "Localização",
            6: "Evento de Grupo",
            7: "Link/URL",
            10: "Chamada"
        }
        
        for r in date_rows:
            mtype = r["ZMESSAGETYPE"] or 0
            label = type_labels.get(mtype, f"Tipo {mtype}")
            type_counts[label] = type_counts.get(label, 0) + 1
            
            cocoa_date = r["ZMESSAGEDATE"]
            if cocoa_date:
                unix_ts = cocoa_to_unix(cocoa_date)
                try:
                    dt = datetime.datetime.fromtimestamp(unix_ts, datetime.timezone.utc)
                    hourly_dist[dt.hour] += 1
                    weekday_dist[dt.weekday()] += 1
                except Exception:
                    pass
                    
        # Active Chats: Top 10 chats by message count
        cursor.execute("""
            SELECT s.Z_PK, s.ZPARTNERNAME, s.ZCONTACTJID, COUNT(m.Z_PK) as msg_count
            FROM ZWACHATSESSION s
            JOIN ZWAMESSAGE m ON m.ZCHATSESSION = s.Z_PK
            GROUP BY s.Z_PK
            ORDER BY msg_count DESC
            LIMIT 10
        """)
        active_chats = []
        for r in cursor.fetchall():
            jid = r["ZCONTACTJID"]
            display_name = r["ZPARTNERNAME"]
            if jid:
                clean_jid = jid.split('@')[0].split('~')[0]
                contact = CONTACTS_CACHE.get(clean_jid)
                if contact:
                    display_name = contact["fullname"]
                    
            active_chats.append({
                "chatId": r["Z_PK"],
                "displayName": display_name or jid or "Conversa sem Nome",
                "messageCount": r["msg_count"]
            })
            
        # Media recovery stats (present vs missing on disk)
        cursor.execute("SELECT ZMEDIALOCALPATH FROM ZWAMEDIAITEM WHERE ZMEDIALOCALPATH IS NOT NULL")
        media_paths = [r[0] for r in cursor.fetchall()]
        
        media_present_count = 0
        media_missing_count = 0
        
        for path in media_paths:
            basename = os.path.basename(path)
            if os.path.exists(os.path.join(MEDIA_IMAGE_DIR, basename)) or os.path.exists(os.path.join(MEDIA_AUDIO_DIR, basename)):
                media_present_count += 1
            else:
                media_missing_count += 1
                
        conn.close()
        
        return {
            "summary": {
                "totalChats": total_chats,
                "totalMessages": total_messages,
                "totalContacts": len(CONTACTS_CACHE),
                "totalMediaRecords": total_media_db,
                "mediaPresentCount": media_present_count,
                "mediaMissingCount": media_missing_count,
                "mediaPresencePercentage": round((media_present_count / len(media_paths) * 100), 2) if media_paths else 0.0
            },
            "messageTypes": [{"type": k, "count": v} for k, v in type_counts.items()],
            "hourlyActivity": [{"hour": f"{h:02d}h", "count": hourly_dist[h]} for h in range(24)],
            "weekdayActivity": [
                {"day": "Seg", "count": weekday_dist[0]},
                {"day": "Ter", "count": weekday_dist[1]},
                {"day": "Qua", "count": weekday_dist[2]},
                {"day": "Qui", "count": weekday_dist[3]},
                {"day": "Sex", "count": weekday_dist[4]},
                {"day": "Sáb", "count": weekday_dist[5]},
                {"day": "Dom", "count": weekday_dist[6]}
            ],
            "activeChats": active_chats
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.get("/api/db-info")
def get_db_info():
    if not os.path.exists(DB_CHAT) or not os.path.exists(DB_CONTACTS):
        raise HTTPException(status_code=404, detail="Database files not found.")
    
    try:
        chat_size = os.path.getsize(DB_CHAT) if os.path.exists(DB_CHAT) else 0
        contacts_size = os.path.getsize(DB_CONTACTS) if os.path.exists(DB_CONTACTS) else 0
        
        def get_tables(path):
            conn = sqlite3.connect(path)
            cursor = conn.cursor()
            cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
            tables = [r[0] for r in cursor.fetchall()]
            info = []
            for t in tables:
                try:
                    cursor.execute(f"SELECT COUNT(*) FROM `{t}`")
                    c = cursor.fetchone()[0]
                    info.append({"name": t, "rows": c})
                except Exception:
                    pass
            conn.close()
            return sorted(info, key=lambda x: x["rows"], reverse=True)
            
        chat_tables = get_tables(DB_CHAT)
        contacts_tables = get_tables(DB_CONTACTS)
        
        return {
            "chatDb": {
                "filename": os.path.basename(DB_CHAT),
                "sizeBytes": chat_size,
                "tablesCount": len(chat_tables),
                "tables": chat_tables
            },
            "contactsDb": {
                "filename": os.path.basename(DB_CONTACTS),
                "sizeBytes": contacts_size,
                "tablesCount": len(contacts_tables),
                "tables": contacts_tables
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database info error: {str(e)}")
