#!/usr/bin/env python3
"""Desk 108 graphical manager for Linux; standard-library Tk, no network."""
import pathlib, subprocess, sys, tkinter as tk
from tkinter import messagebox

BASE = pathlib.Path(__file__).resolve().parent
CORE = BASE / "common" / "desk108-core.sh"
NAVY = "#10283d"; INK = "#16334a"; MUTE = "#536d79"; BG = "#f2f6f7"; GREEN = "#087d59"; WHITE = "#ffffff"
PLANNED = [("MailMind AI", "Email assistant · Web application", "Web app"),
           ("DocMind AI", "Documents and writing", "Planned"),
           ("SlideMind AI", "Presentations", "Planned"),
           ("CRMMind AI", "Customer management", "Planned"),
           ("ERPMind AI", "Business operations", "Planned")]

def command(action):
    result = subprocess.run([str(CORE), action], capture_output=True, text=True, timeout=20)
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or result.stdout.strip() or "Application operation failed.")
    return result.stdout.strip()

class Manager:
    def __init__(self, root):
        self.root = root
        root.title("Desk 108 — Application Manager")
        root.geometry("960x660")
        root.minsize(800, 600)
        root.configure(bg=BG)
        self.status = tk.StringVar(value="Local catalog ready.")
        self.view = "apps"
        self.images = {
            "desk": tk.PhotoImage(file=str(BASE / "common" / "Desk108.png")).subsample(5,5),
            "sheet": tk.PhotoImage(file=str(BASE / "common" / "SheetMind.png")).subsample(2,2),
        }
        try: root.iconphoto(True, self.images["desk"])
        except tk.TclError: pass
        nav=tk.Frame(root,bg=NAVY,width=200); nav.pack(side="left",fill="y");nav.pack_propagate(False)
        brand=tk.Frame(nav,bg=NAVY);brand.pack(fill="x",padx=16,pady=(24,30))
        tk.Label(brand,image=self.images["desk"],bg=NAVY).pack(side="left")
        tk.Label(brand,text="Desk 108",font=("Sans",17,"bold"),fg=WHITE,bg=NAVY).pack(side="left",padx=8)
        for text, view in [("All applications","apps"),("Installed","installed"),("Local package","updates"),("Settings","settings")]:
            self.button(nav,text,lambda v=view:self.show(v),bg="#234459",fg=WHITE).pack(fill="x",padx=12,pady=4)
        tk.Label(nav,text="OFFLINE PREVIEW\nv0.1.0",fg="#96c9c3",bg=NAVY,justify="left",font=("Sans",10)).pack(side="bottom",anchor="w",padx=18,pady=18)
        self.body=tk.Frame(root,bg=BG);self.body.pack(fill="both",expand=True,padx=24,pady=(22,10))
        tk.Label(root,textvariable=self.status,bg=BG,fg=MUTE,anchor="w",wraplength=710,justify="left").pack(fill="x",padx=24,pady=(4,14))
        self.show("apps")
    def button(self,parent,text,fn,bg=GREEN,fg=WHITE):
        return tk.Button(parent,text=text,command=fn,bg=bg,fg=fg,activebackground="#135b51",activeforeground=WHITE,relief="flat",borderwidth=0,padx=14,pady=9,font=("Sans",10,"bold"),cursor="hand2")
    def current(self):
        try: return command("status")
        except Exception as e: self.status.set(str(e));return "ERROR"
    def act(self,action):
        if action=="uninstall" and not messagebox.askyesno("Uninstall SheetMind AI","Remove the installed application only? Exported workbook files, backups and browser storage will not be deleted. Close the SheetMind browser window first."): return
        if action=="repair" and not messagebox.askyesno("Repair SheetMind AI","Back up the existing app file, then replace it with the bundled 0.2 build? Close SheetMind first."):return
        if action=="install" and not messagebox.askyesno("Install SheetMind AI","Install the bundled SheetMind AI 0.2 for this account? No network connection is required."):return
        try: self.status.set(command(action))
        except Exception as e: messagebox.showerror("Desk 108",str(e)); self.status.set(str(e))
        self.show(self.view)
    def title(self,title,subtitle):
        row=tk.Frame(self.body,bg=BG);row.pack(fill="x")
        tk.Label(row,text=title,bg=BG,fg=INK,font=("Sans",24,"bold"),anchor="w").pack(side="left")
        self.button(row,"Refresh",lambda:self.show(self.view),bg="#dbe8eb",fg=INK).pack(side="right")
        tk.Label(self.body,text=subtitle,bg=BG,fg=MUTE,anchor="w",font=("Sans",10)).pack(fill="x",pady=(5,16))
    def card(self,parent,name,desc,status,state=None):
        f=tk.Frame(parent,bg=WHITE,highlightbackground="#dce7e9",highlightthickness=1,padx=15,pady=12)
        row=tk.Frame(f,bg=WHITE);row.pack(fill="x")
        if state is not None: tk.Label(row,image=self.images["sheet"],bg=WHITE).pack(side="left",padx=(0,9))
        col=tk.Frame(row,bg=WHITE);col.pack(side="left",fill="x",expand=True)
        tk.Label(col,text=name,bg=WHITE,fg=INK,font=("Sans",13,"bold"),anchor="w").pack(fill="x")
        tk.Label(col,text=desc,bg=WHITE,fg=MUTE,font=("Sans",9),anchor="w",wraplength=245,justify="left").pack(fill="x")
        bottom=tk.Frame(f,bg=WHITE);bottom.pack(fill="x",pady=(11,0))
        if state is not None and state!="ERROR":
            action={"AVAILABLE":"install","INSTALLED":"open","DIFFERENT":"repair"}[state]
            self.button(bottom,action.title(),lambda:self.act(action)).pack(side="left")
            if state!="AVAILABLE": self.button(bottom,"Uninstall",lambda:self.act("uninstall"),bg="#e8eff0",fg=INK).pack(side="left",padx=6)
        else: tk.Label(bottom,text=status,bg="#eaf1f2",fg=MUTE,font=("Sans",9,"bold"),padx=10,pady=7).pack(side="left")
        return f
    def show(self,view):
        self.view=view
        for child in self.body.winfo_children():child.destroy()
        state=self.current()
        self.title({"apps":"All applications","installed":"Installed applications","updates":"Local package","settings":"Settings"}[view],
            {"apps":"Find, install and manage your Mind applications.","installed":"Applications detected on this account.","updates":"Check the included package without going online.","settings":"Manage your local workspace and preview licence."}[view])
        if view in ("apps","installed"):
            tk.Label(self.body,text=("SheetMind AI · "+state+"  |  Other applications not yet installable"),bg="#dff4ea",fg=GREEN,anchor="w",padx=12,pady=9).pack(fill="x",pady=(0,12))
            grid=tk.Frame(self.body,bg=BG);grid.pack(fill="both",expand=True)
            for c in (0,1):grid.grid_columnconfigure(c,weight=1,uniform="cards")
            for r in (0,1,2):grid.grid_rowconfigure(r,weight=1)
            if view=="installed" and state=="AVAILABLE":
                tk.Label(grid,text="No applications installed.\nChoose All applications to install SheetMind AI.",bg=WHITE,fg=MUTE,padx=20,pady=25,justify="left").grid(row=0,column=0,columnspan=2,sticky="nsew")
                return
            entries=[("SheetMind AI","Spreadsheets · offline package 0.2.0",state,state)]
            if view=="apps":entries.extend((a,b,c,None) for a,b,c in PLANNED)
            for i,entry in enumerate(entries):self.card(grid,*entry).grid(row=i//2,column=i%2,sticky="nsew",padx=5,pady=5)
        else:
            box=tk.Frame(self.body,bg=WHITE,highlightbackground="#dce7e9",highlightthickness=1,padx=20,pady=20);box.pack(fill="x")
            if view=="updates":
                tk.Label(box,text="SheetMind AI 0.2.0 — "+state,bg=WHITE,fg=INK,font=("Sans",16,"bold")).pack(anchor="w")
                tk.Label(box,text="The locally bundled package is verified by SHA-256. This preview has no online update service.",bg=WHITE,fg=MUTE,wraplength=520,justify="left").pack(anchor="w",pady=10)
                self.button(box,"Verify package",lambda:self.act("verify")).pack(anchor="w")
            else:
                tk.Label(box,text="Development preview",bg=WHITE,fg=INK,font=("Sans",16,"bold")).pack(anchor="w")
                tk.Label(box,text="No subscription sign-in or licence enforcement. SheetMind uses your installed browser; its calculations and supported commands run locally. Export your workbook files explicitly before removing the app or clearing browser data.",bg=WHITE,fg=MUTE,wraplength=550,justify="left").pack(anchor="w",pady=10)
                self.button(box,"Open workbook folder",lambda:self.act("open-data")).pack(anchor="w")

if __name__=="__main__":
    root=tk.Tk()
    Manager(root)
    root.mainloop()
