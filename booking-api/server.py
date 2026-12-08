"""Run with python booking-api/server.py. Database is outside the public site."""
import json
import os
import re
import sqlite3
import sys
from contextlib import closing
from datetime import date, datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

SERVICES = {"Tuns clasic":30, "Tuns modern":45, "Tuns și barbă":60, "Barbă și contur":30, "Tuns copii":30, "Vopsit barbă":30, "Vopsit capilar":30}
DB = Path(os.environ.get("BOOKING_DB", Path.home() / ".nevo-bookings" / "appointments.sqlite3"))
# EU summer time starts and ends at 01:00 UTC on the last Sunday.
def local_now():
    utc = datetime.now(timezone.utc)
    def change(month):
        end = datetime(utc.year, month, 31, 1, tzinfo=timezone.utc)
        return end - timedelta(days=(end.weekday()+1)%7)
    return (utc + timedelta(hours=3 if change(3)<=utc<change(10) else 2)).replace(tzinfo=None)

def slots(db, day, service):
    d = date.fromisoformat(day)
    now = local_now()
    if not now.date() <= d <= now.date()+timedelta(days=90) or d.weekday()==6:
        return []
    busy = db.execute("SELECT start, duration FROM bookings WHERE day=?", (day,)).fetchall()
    hours = range(600 if d.weekday()<3 else 540, (1020 if d.weekday()==5 else 1140)-SERVICES[service]+1, 15)
    return [f"{t//60:02}:{t%60:02}" for t in hours if (d>now.date() or t>now.hour*60+now.minute) and all(t+SERVICES[service]<=s or t>=s+n for s,n in busy)]

class API(BaseHTTPRequestHandler):
    def reply(self, status, value):
        self.send_response(status)
        origin=self.headers.get("Origin","")
        if origin in ORIGINS:
            self.send_header("Access-Control-Allow-Origin",origin)
        self.send_header("Vary","Origin")
        self.send_header("Access-Control-Allow-Methods","GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers","Content-Type")
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Type","application/json; charset=utf-8")
        self.end_headers()
        self.wfile.write(json.dumps(value).encode())
    def do_OPTIONS(self):
        self.reply(200,{})
    def do_GET(self):
        if urlsplit(self.path).path!="/slots": return self.reply(404,{})
        try:
            q=parse_qs(urlsplit(self.path).query)
            with closing(sqlite3.connect(DB)) as db:
                self.reply(200,slots(db,q["day"][0],q["service"][0]))
        except (ValueError, KeyError): self.reply(400,{})
    def do_POST(self):
        if self.path!="/bookings": return self.reply(404,{})
        if self.headers.get("Origin") not in ORIGINS: return self.reply(403,{})
        try:
            size=int(self.headers.get("Content-Length","0"))
            if not 0<size<=2048: return self.reply(400,{})
            data=json.loads(self.rfile.read(size))
            day,service,hour,name,phone=[data[k].strip() for k in ("day","service","hour","name","phone")]
            if not 1<=len(name)<=80 or not re.fullmatch(r"[+0-9 ()-]{7,24}",phone) or len(re.sub(r"\D","",phone))<7: return self.reply(400,{})
            with closing(sqlite3.connect(DB)) as db:
                db.execute("BEGIN IMMEDIATE")
                if hour not in slots(db,day,service): return self.reply(409,{})
                h,m=map(int,hour.split(":"))
                row=db.execute("INSERT INTO bookings(day,start,duration,service,name,phone) VALUES(?,?,?,?,?,?)",(day,h*60+m,SERVICES[service],service,name,phone))
                db.commit()
                self.reply(201,{"reference":row.lastrowid})
        except (AttributeError,TypeError,KeyError,ValueError): self.reply(400,{})

if __name__=="__main__":
    DB.parent.mkdir(parents=True,exist_ok=True)
    with closing(sqlite3.connect(DB)) as db:
        db.execute("CREATE TABLE IF NOT EXISTS bookings(id INTEGER PRIMARY KEY,day TEXT,start INTEGER,duration INTEGER,service TEXT,name TEXT,phone TEXT)")
    if "--agenda" in sys.argv:
        with closing(sqlite3.connect(DB)) as db:
            for ref, day, start, service, name, phone in db.execute("SELECT id,day,start,service,name,phone FROM bookings ORDER BY day,start"):
                print(f"#{ref} {day} {start//60:02}:{start%60:02} | {service} | {name} | {phone}")
        sys.exit(0)
    ORIGINS=set(os.getenv("BOOKING_ORIGINS","http://127.0.0.1:8173,http://localhost:8173").split(","))
    ThreadingHTTPServer((os.getenv("BOOKING_HOST","127.0.0.1"),int(os.getenv("PORT","8174"))),API).serve_forever()
