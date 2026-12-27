#include "common.h"
#include "catalog.h"
/* Native Windows desktop application manager. All packages in this build are embedded. */
extern const unsigned char sheet_app_start[],sheet_app_end[],sheet_html_start[],sheet_html_end[],sheet_ico_start[],sheet_ico_end[],sheet_setup_start[],sheet_setup_end[];
typedef struct{int left,top,right,bottom;} RECT;
typedef struct{int x,y;} POINT;
typedef struct{P hwnd;D message;U wparam;LL lparam;D time;POINT pt;D priv;} MSG;
typedef struct{D size,style;LL(*proc)(P,D,U,LL);int cls_extra,wnd_extra;P instance,icon,cursor,brush;const W*menu,*class_name;P sm_icon;} WCLASS;
typedef struct{P dc;B erase;RECT rect;B restore,incupdate;unsigned char reserved[32];} PAINT;
typedef struct{D type,id,item,action,state;P hwnd,dc;RECT rect;U data;} DRAWITEM;
typedef struct{POINT reserved,max_size,max_pos,mintrack,maxtrack;} MINMAX;
#define RGB(r,g,b) ((D)((r)|((g)<<8)|((b)<<16)))
#define INK RGB(19,40,61)
#define MUTED RGB(100,118,133)
#define LIGHT RGB(244,247,250)
#define WHITE RGB(255,255,255)
#define NAV RGB(16,40,61)
#define NAVACTIVE RGB(34,66,84)
#define ACCENT RGB(8,125,89)
#define MINT RGB(221,247,237)
#define BORDER RGB(218,226,234)
#define ORANGE RGB(157,95,33)
#define PAGE_APPS 0
#define PAGE_INSTALLED 1
#define PAGE_UPDATES 2
#define PAGE_ACCOUNT 3
#define B_APPS 100
#define B_INSTALLED 101
#define B_UPDATES 102
#define B_ACCOUNT 103
#define B_REFRESH 104
#define B_PRIMARY 105
#define B_UNINSTALL 106
#define B_FOLDER 107
#define B_DATA 108
#define B_ALL 109
#define B_COUNT 10
static P hwnd_main,inst,manager_icon,sheet_icon,buttons[B_COUNT],fontmain,fontsmall,fontname,fonttitle,fontlarge,fontbutton,fontmark,mutex;
static int page=PAGE_APPS,sheetstate=0,busy=0,cw=1080,ch=695;
static int content_x=244,content_w=780,card_w=376,card_y=170,card_h=139,card_gap=14;
static W footer[256]=L"Local catalog ready.";
static void setstatus(const W*s){copy(footer,s,256);}
static int detect_sheet(){
 int a=present(sheetexe),b=present(sheethtml),c=present(sheetico),d=present(sheetun);
 if(!a&&!b&&!c&&!d)return 0;if(!(a&&b&&c&&d))return 3;
 return matchfile(sheetexe,sheet_app_start,sheet_app_end-sheet_app_start)&&matchfile(sheethtml,sheet_html_start,sheet_html_end-sheet_html_start)&&matchfile(sheetico,sheet_ico_start,sheet_ico_end-sheet_ico_start)&&matchfile(sheetun,sheet_setup_start,sheet_setup_end-sheet_setup_start)?1:2;
}
static const W *state_name(){switch(sheetstate){case 1:return L"INSTALLED · 0.2.0";case 2:return L"INSTALLED · LOCAL BUILD";case 3:return L"REPAIR REQUIRED";default:return L"AVAILABLE · 0.2.0";}}
static int count_installed(){return sheetstate==1||sheetstate==2;}
static int install_sheet(){
 if(sheetstate==1||sheetstate==2){box(hwnd_main,L"SheetMind is already installed. Use Open or Uninstall.",0x40);return 0;}
 if(box(hwnd_main,sheetstate==3?L"Repair the incomplete SheetMind installation with the bundled 0.2 package? Existing workbook data is preserved. Close any running SheetMind windows.":L"Install SheetMind AI 0.2 on this computer? Its package is already included with Desk 108, so no download or internet connection is needed.",0x24)!=6){setstatus(L"Installation canceled.");return 0;}
 busy=1;setstatus(L"Installing SheetMind AI…");CALL(InvalidateRect,B,P,const RECT*,B)(hwnd_main,NULL,0);CALL(UpdateWindow,B,P)(hwnd_main);
 int ok=mkdirw(programroot)&&mkdirw(sheetdir);
 if(ok)ok=stagefile(sheetexe,sheet_app_start,sheet_app_end-sheet_app_start)&&stagefile(sheethtml,sheet_html_start,sheet_html_end-sheet_html_start)&&stagefile(sheetico,sheet_ico_start,sheet_ico_end-sheet_ico_start)&&stagefile(sheetun,sheet_setup_start,sheet_setup_end-sheet_setup_start);
 if(!ok){setstatus(L"Installation incomplete. Choose Repair to retry.");box(hwnd_main,L"SheetMind could not be fully installed. Close running SheetMind windows and choose Repair. Your workbooks were not deleted.",0x30);busy=0;return 0;}
 int sc=shortcuts(L"SheetMind AI.lnk",sheetexe,sheetdir,L"SheetMind AI — offline spreadsheet");
 int reg=register_uninstall(SHEET_REG,L"SheetMind AI",L"0.2.0",sheetdir,sheetexe,sheetun);
 setstatus(L"SheetMind AI is installed and ready.");
 if(!sc||!reg)box(hwnd_main,L"SheetMind is installed, but a shortcut or Windows uninstall entry could not be created. Manage it from Desk 108.",0x30);
 busy=0;return 1;
}
static int uninstall_sheet(){
 if(!sheetstate)return 0;
 if(box(hwnd_main,L"Uninstall SheetMind AI from this computer?\r\n\r\nOnly its installed application files and shortcuts will be removed. Your workbook files and local workspace data are kept. Close all SheetMind windows first.",0x24)!=6){setstatus(L"Uninstall canceled.");return 0;}
 busy=1;setstatus(L"Uninstalling SheetMind AI…");CALL(InvalidateRect,B,P,const RECT*,B)(hwnd_main,NULL,0);CALL(UpdateWindow,B,P)(hwnd_main);
 int ok=delete_known(sheetexe)&delete_known(sheethtml)&delete_known(sheetico)&delete_known(sheetun);
 if(ok){delete_shortcuts(L"SheetMind AI.lnk");CALL(RegDeleteKeyW,int,P,const W*)(HKCU,SHEET_REG);CALL(RemoveDirectoryW,B,const W*)(sheetdir);setstatus(L"SheetMind AI uninstalled. Workbook data preserved.");}
 else{setstatus(L"Some application files remain. Close SheetMind and retry.");box(hwnd_main,L"Some SheetMind files could not be removed. Close any SheetMind windows, then try Uninstall again. Your workbooks remain untouched.",0x30);}
 busy=0;return ok;
}
static void open_sheet(){if(!count_installed()){setstatus(L"Install or repair SheetMind first.");return;}if(launch(sheetexe,sheetdir,L""))setstatus(L"SheetMind AI launch requested.");else{box(hwnd_main,L"Could not start SheetMind. Use the repair option if its files are incomplete.",0x30);setstatus(L"Could not launch SheetMind.");}}
static P mkfont(int height,int weight){return CALL(CreateFontW,P,int,int,int,int,int,D,D,D,D,D,D,D,D,const W*)(-height,0,0,0,weight,0,0,0,1,0,0,5,0,L"Segoe UI");}
static RECT rect(int x,int y,int w,int h){RECT r={x,y,x+w,y+h};return r;}
static void fill(P dc,int x,int y,int w,int h,D color){if(w<=0||h<=0)return;RECT r=rect(x,y,w,h);P br=CALL(CreateSolidBrush,P,D)(color);if(br){CALL(FillRect,int,P,const RECT*,P)(dc,&r,br);CALL(DeleteObject,B,P)(br);}}
static void roundbox(P dc,int x,int y,int w,int h,D color,D edge,int radius){if(w<=0||h<=0)return;P br=CALL(CreateSolidBrush,P,D)(color),pen=CALL(CreatePen,P,int,int,D)(0,1,edge);P oldb=CALL(SelectObject,P,P,P)(dc,br),oldp=CALL(SelectObject,P,P,P)(dc,pen);CALL(RoundRect,B,P,int,int,int,int,int,int)(dc,x,y,x+w,y+h,radius,radius);CALL(SelectObject,P,P,P)(dc,oldb);CALL(SelectObject,P,P,P)(dc,oldp);CALL(DeleteObject,B,P)(br);CALL(DeleteObject,B,P)(pen);}
static void text(P dc,const W*s,int x,int y,int w,int h,P f,D color,int center){if(w<=0||h<=0)return;RECT r=rect(x,y,w,h);P old=CALL(SelectObject,P,P,P)(dc,f);CALL(SetBkMode,int,P,int)(dc,1);CALL(SetTextColor,D,P,D)(dc,color);CALL(DrawTextW,int,P,const W*,int,RECT*,D)(dc,s,-1,&r,0x20|0x4|0x800|0x8000|(center?1:0));CALL(SelectObject,P,P,P)(dc,old);}
static void textwrap(P dc,const W*s,int x,int y,int w,int h,P f,D color){RECT r=rect(x,y,w,h);P old=CALL(SelectObject,P,P,P)(dc,f);CALL(SetBkMode,int,P,int)(dc,1);CALL(SetTextColor,D,P,D)(dc,color);CALL(DrawTextW,int,P,const W*,int,RECT*,D)(dc,s,-1,&r,0x10|0x800);CALL(SelectObject,P,P,P)(dc,old);}
static void drawicon(P dc,P icon,int x,int y,int size){if(icon)CALL(DrawIconEx,B,P,int,int,P,int,int,D,P,D)(dc,x,y,icon,size,size,0,NULL,3);}
static void count_text(W*out,int n,const W*s){out[0]=0;add_decimal(out,n,64);append(out,s,64);}
static void hidecontent(){for(int i=B_REFRESH;i<=B_ALL;i++)if(buttons[i-B_APPS])CALL(ShowWindow,B,P,int)(buttons[i-B_APPS],0);}
static void place(int id,const W*label,int x,int y,int w,int h){P b=buttons[id-B_APPS];CALL(SetWindowTextW,B,P,const W*)(b,label);CALL(MoveWindow,B,P,int,int,int,int,B)(b,x,y,w,h,1);CALL(EnableWindow,B,P,B)(b,!busy);CALL(ShowWindow,B,P,int)(b,5);}
static void layout(){
 RECT r;CALL(GetClientRect,B,P,RECT*)(hwnd_main,&r);cw=r.right;ch=r.bottom;content_x=235;content_w=cw-content_x-28;card_w=(content_w-14)/2;card_y=153;card_h=(ch-card_y-45-2*card_gap)/3;if(card_h<132)card_h=132;if(card_h>157)card_h=157;
 for(int i=0;i<4;i++)place(B_APPS+i,i==0?L"All applications":i==1?L"Installed":i==2?L"Updates":L"License & settings",14,137+46*i,184,40);
 hidecontent();
 if(page==PAGE_APPS||page==PAGE_INSTALLED){place(B_REFRESH,L"Refresh",cw-135,29,106,34);if(page==PAGE_APPS||sheetstate){int x=content_x+17,y=card_y+card_h-41;place(B_PRIMARY,count_installed()?L"Open":sheetstate==3?L"Repair":L"Install",x,y,98,29);if(sheetstate)place(B_UNINSTALL,L"Uninstall",x+108,y,94,29);}else place(B_ALL,L"Browse applications",content_x+26,card_y+133,156,34);}
 else if(page==PAGE_UPDATES){place(B_REFRESH,L"Refresh local status",cw-207,29,178,34);if(sheetstate==3)place(B_PRIMARY,L"Repair package",content_x+25,card_y+129,145,34);else if(!sheetstate)place(B_PRIMARY,L"Install package",content_x+25,card_y+129,145,34);}
 else if(page==PAGE_ACCOUNT){place(B_FOLDER,L"Open manager folder",content_x+22,card_y+238,166,34);place(B_DATA,L"Open SheetMind data",content_x+200,card_y+238,165,34);}
 CALL(InvalidateRect,B,P,const RECT*,B)(hwnd_main,NULL,1);
}
static void refresh(int force){int next=detect_sheet();if(next!=sheetstate||force){sheetstate=next;layout();}}
static void paint_card(P dc,int index,int x,int y,int w,int h){
 const CatalogApp*a=&catalog[index];roundbox(dc,x,y,w,h,WHITE,BORDER,14);
 int ico_x=x+17,ico_y=y+17;roundbox(dc,ico_x,ico_y,48,48,index==0?RGB(236,248,243):a->color,index==0?RGB(209,236,224):a->color,12);
 if(index==0&&sheet_icon)drawicon(dc,sheet_icon,ico_x+2,ico_y+2,44);else text(dc,a->letter,ico_x,ico_y,48,48,fontmark,index==0?ACCENT:WHITE,1);
 text(dc,a->name,x+80,y+13,w-92,26,fontname,INK,0);text(dc,a->category,x+80,y+39,w-92,17,fontsmall,MUTED,0);
 text(dc,a->desc,x+17,y+69,w-34,19,fontmain,INK,0);
 if(index==0){D c=sheetstate==3?ORANGE:ACCENT;int status_x=x+w-151;if(status_x<x+208)status_x=x+208;int status_w=x+w-13-status_x;text(dc,state_name(),status_x,y+h-39,status_w,28,fontsmall,c,1);}
 else {const W*status=a->status;int ww=w-34;roundbox(dc,x+17,y+h-40,ww,28,RGB(245,247,250),RGB(232,237,241),10);text(dc,status,x+27,y+h-40,ww-20,28,fontsmall,MUTED,0);}
}
static void paint(P dc){
 fill(dc,0,0,cw,ch,LIGHT);fill(dc,0,0,212,ch,NAV);
 drawicon(dc,manager_icon,22,22,46);text(dc,L"Desk 108",80,23,116,29,fontname,WHITE,0);text(dc,L"AI Workspace",80,50,116,19,fontsmall,RGB(177,205,215),0);
 text(dc,L"WORKSPACE",20,107,170,20,fontsmall,RGB(143,177,193),0);
 fill(dc,18,ch-112,176,1,RGB(56,78,96));
 text(dc,L"Local catalog",22,ch-101,160,22,fontmain,WHITE,0);
 text(dc,L"Offline preview  ·  v0.1.0",22,ch-73,170,24,fontsmall,RGB(158,191,204),0);
 fill(dc,212,0,cw-212,85,WHITE);
 text(dc,page==PAGE_APPS?L"All applications":page==PAGE_INSTALLED?L"Installed applications":page==PAGE_UPDATES?L"Local package updates":L"License & settings",content_x,15,content_w-180,36,fontlarge,INK,0);
 text(dc,page==PAGE_APPS?L"Find, install and manage your Mind applications.":page==PAGE_INSTALLED?L"Applications detected on this Windows account.":page==PAGE_UPDATES?L"Inspect the version bundled with this offline manager.":L"Manage your local workspace and preview entitlement.",content_x,53,content_w-180,22,fontmain,MUTED,0);
 fill(dc,212,85,cw-212,1,BORDER);
 if(page==PAGE_APPS||page==PAGE_INSTALLED){
   roundbox(dc,content_x,100,content_w,41,MINT,RGB(201,232,220),10);
   W count[64];count_text(count,count_installed(),L" installed");text(dc,L"OFFLINE CATALOG",content_x+14,100,160,41,fontsmall,ACCENT,0);
   text(dc,L"1 bundled package",content_x+185,100,152,41,fontmain,INK,0);text(dc,count,content_x+348,100,117,41,fontmain,INK,0);
   text(dc,L"5 not yet available",content_x+475,100,content_w-488,41,fontsmall,MUTED,0);
   if(page==PAGE_APPS){for(int i=0;i<APP_COUNT;i++){int x=content_x+(i%2)*(card_w+card_gap),y=card_y+(i/2)*(card_h+card_gap);paint_card(dc,i,x,y,card_w,card_h);}}
   else if(sheetstate)paint_card(dc,0,content_x,card_y,card_w,card_h);
   else {roundbox(dc,content_x,card_y,content_w,192,WHITE,BORDER,14);text(dc,L"No applications installed",content_x+26,card_y+25,content_w-52,36,fonttitle,INK,0);text(dc,L"SheetMind AI is available in your offline catalog.",content_x+26,card_y+68,content_w-52,30,fontmain,MUTED,0);}
 }
 else if(page==PAGE_UPDATES){
   roundbox(dc,content_x,100,content_w,41,MINT,RGB(201,232,220),10);text(dc,L"No online update service connected",content_x+14,100,content_w-28,41,fontmain,ACCENT,0);
   roundbox(dc,content_x,card_y,content_w,192,WHITE,BORDER,14);drawicon(dc,sheet_icon,content_x+22,card_y+19,45);text(dc,L"SheetMind AI",content_x+82,card_y+18,content_w-104,30,fontname,INK,0);text(dc,L"Bundled version 0.2.0",content_x+82,card_y+48,content_w-104,22,fontmain,MUTED,0);
   text(dc,state_name(),content_x+25,card_y+88,content_w-50,30,fontmain,sheetstate==3?ORANGE:ACCENT,0);
   if(count_installed())text(dc,sheetstate==1?L"The installed files match the embedded package.":L"A different local build was detected. No automatic downgrade will be attempted.",content_x+25,card_y+124,content_w-50,26,fontmain,MUTED,0);
   textwrap(dc,L"Future signed packages can be delivered through the central manager. This preview only installs the package embedded in its installer.",content_x+12,card_y+216,content_w-24,64,fontmain,MUTED);
 }
 else{
   roundbox(dc,content_x,100,content_w,41,MINT,RGB(201,232,220),10);text(dc,L"Development preview · no subscription or account required",content_x+14,100,content_w-28,41,fontmain,ACCENT,0);
   roundbox(dc,content_x,card_y,content_w,305,WHITE,BORDER,14);
   text(dc,L"Desk 108 local preview",content_x+22,card_y+20,content_w-44,32,fonttitle,INK,0);
   textwrap(dc,L"Use the bundled app offline. Commercial subscriptions, billing and signed license activation are not connected in this build.",content_x+22,card_y+58,content_w-44,52,fontmain,MUTED);
   fill(dc,content_x+22,card_y+115,content_w-44,1,BORDER);
   text(dc,L"Installation location",content_x+22,card_y+130,content_w-44,22,fontbutton,INK,0);text(dc,mmdir,content_x+22,card_y+157,content_w-44,23,fontsmall,MUTED,0);
   text(dc,L"Spreadsheet workspace data",content_x+22,card_y+187,content_w-44,22,fontbutton,INK,0);text(dc,L"Your workbooks and application data are preserved when uninstalling.",content_x+22,card_y+211,content_w-44,20,fontsmall,MUTED,0);
   textwrap(dc,L"Pricing target: 65% less than comparable Microsoft plans. Final plans and entitlement enforcement will be introduced before commercial release.",content_x+12,card_y+326,content_w-24,64,fontmain,MUTED);
 }
 fill(dc,212,ch-36,cw-212,36,WHITE);fill(dc,212,ch-36,cw-212,1,BORDER);text(dc,footer,content_x,ch-35,content_w-95,35,fontsmall,MUTED,0);text(dc,L"LOCAL",cw-94,ch-35,65,35,fontsmall,ACCENT,1);
}
static int draw_button(DRAWITEM*d){int id=(int)d->id,count=d->rect.right-d->rect.left,h=d->rect.bottom-d->rect.top;D bg=WHITE,fg=INK,edge=BORDER;int selected=(d->state&1)!=0,disabled=(d->state&4)!=0,focused=(d->state&16)!=0;const W*name=L"";
 if(id>=B_APPS&&id<=B_ACCOUNT){int ix=id-B_APPS;name=ix==0?L"All applications":ix==1?L"Installed":ix==2?L"Updates":L"License & settings";bg=page==ix?NAVACTIVE:NAV;fg=page==ix?WHITE:RGB(188,211,221);edge=focused?RGB(98,193,171):bg;if(selected)bg=RGB(45,83,99);}
 else if(id==B_PRIMARY){name=page==PAGE_UPDATES?(sheetstate==3?L"Repair package":L"Install package"):(count_installed()?L"Open":sheetstate==3?L"Repair":L"Install");bg=selected?RGB(5,99,70):ACCENT;edge=focused?INK:bg;fg=WHITE;}
 else {name=id==B_REFRESH?(page==PAGE_UPDATES?L"Refresh local status":L"Refresh"):id==B_UNINSTALL?L"Uninstall":id==B_FOLDER?L"Open manager folder":id==B_DATA?L"Open SheetMind data":L"Browse applications";bg=selected?RGB(230,238,241):WHITE;edge=focused?ACCENT:BORDER;fg=id==B_UNINSTALL?RGB(157,63,61):INK;}
 if(disabled){bg=RGB(226,231,235);fg=MUTED;edge=BORDER;}
 fill(d->dc,0,0,count,h,id>=B_APPS&&id<=B_ACCOUNT?NAV:WHITE);roundbox(d->dc,0,0,count,h,bg,edge,9);text(d->dc,name,id>=B_APPS&&id<=B_ACCOUNT?13:4,0,count-(id>=B_APPS&&id<=B_ACCOUNT?20:8),h,fontbutton,fg,id>=B_APPS&&id<=B_ACCOUNT?0:1);return 1;
}
static LL wndproc(P hwnd,D m,U w,LL l){
 switch(m){
 case 0x0001:{hwnd_main=hwnd;fontmain=mkfont(15,400);fontsmall=mkfont(12,500);fontname=mkfont(20,700);fonttitle=mkfont(24,700);fontlarge=mkfont(27,700);fontbutton=mkfont(14,600);fontmark=mkfont(25,700);manager_icon=CALL(LoadIconW,P,P,const W*)(inst,(const W*)1);sheet_icon=CALL(LoadImageW,P,P,const W*,D,int,int,D)(NULL,mmicon,1,48,48,0x10);for(int i=0;i<B_COUNT;i++){buttons[i]=CALL(CreateWindowExW,P,D,const W*,const W*,D,int,int,int,int,P,P,P,P)(0,L"BUTTON",L"",0x4001000B,0,0,80,32,hwnd,(P)(U)(B_APPS+i),inst,NULL);}
 sheetstate=detect_sheet();layout();CALL(SetTimer,U,P,U,D,P)(hwnd,1,3500,NULL);return 0;}
 case 0x0005:if(hwnd_main&&w!=1)layout();return 0;
 case 0x0024:{MINMAX*mmi=(MINMAX*)l;mmi->mintrack.x=970;mmi->mintrack.y=670;return 0;}
 case 0x0014:return 1;
 case 0x000F:{PAINT ps;P dc=CALL(BeginPaint,P,P,PAINT*)(hwnd,&ps);if(dc)paint(dc);CALL(EndPaint,B,P,const PAINT*)(hwnd,&ps);return 0;}
 case 0x002B:return draw_button((DRAWITEM*)l);
 case 0x0113:if(!busy)refresh(0);return 0;
 case 0x0111:{int id=(int)(w&0xffff);if(busy)return 0;
    if(id>=B_APPS&&id<=B_ACCOUNT){page=id-B_APPS;layout();}
    else if(id==B_REFRESH){setstatus(L"Local application status refreshed.");refresh(1);}
    else if(id==B_PRIMARY){if(count_installed())open_sheet();else install_sheet();refresh(1);}
    else if(id==B_UNINSTALL){uninstall_sheet();refresh(1);}
    else if(id==B_FOLDER)openfolder(hwnd,mmdir);
    else if(id==B_DATA)openfolder(hwnd,sheetdata);
    else if(id==B_ALL){page=PAGE_APPS;layout();}return 0;}
 case 0x0006:if((w&0xffff)!=0&&!busy&&hwnd_main)refresh(0);return 0;
 case 0x0002:CALL(KillTimer,B,P,U)(hwnd,1);if(mutex){CALL(ReleaseMutex,B,P)(mutex);CALL(CloseHandle,B,P)(mutex);}CALL(PostQuitMessage,void,int)(0);return 0;
 }
 return CALL(DefWindowProcW,LL,P,D,U,LL)(hwnd,m,w,l);
}
void entry(void){
 paths();modulepath();mutex=CALL(CreateMutexW,P,P,B,const W*)(NULL,1,L"Local\\Desk108DesktopManager-v01");if(mutex&&CALL(GetLastError,D,void)()==183){P old=CALL(FindWindowW,P,const W*,const W*)(L"Desk108ManagerWindow",NULL);if(old){CALL(ShowWindow,B,P,int)(old,9);CALL(SetForegroundWindow,B,P)(old);}CALL(CloseHandle,B,P)(mutex);CALL(ExitProcess,void,D)(0);}
 inst=CALL(GetModuleHandleW,P,const W*)(NULL);P icon=CALL(LoadIconW,P,P,const W*)(inst,(const W*)1);WCLASS wc;zero(&wc,sizeof(wc));wc.size=sizeof(wc);wc.style=3;wc.proc=wndproc;wc.instance=inst;wc.icon=icon;wc.sm_icon=icon;wc.cursor=CALL(LoadCursorW,P,P,const W*)(NULL,(const W*)32512);wc.class_name=L"Desk108ManagerWindow";
 if(!CALL(RegisterClassExW,US,const WCLASS*)(&wc))die(L"Could not register the Desk 108 desktop window.");
 int sw=CALL(GetSystemMetrics,int,int)(0),sh=CALL(GetSystemMetrics,int,int)(1);int width=sw<1140?sw-24:1140,height=sh<748?sh-52:748;if(width<970)width=970;if(height<670)height=670;
 P hwnd=CALL(CreateWindowExW,P,D,const W*,const W*,D,int,int,int,int,P,P,P,P)(0x00010000,L"Desk108ManagerWindow",L"Desk 108 — Application Manager",0x02CF0000,(sw-width)/2,(sh-height)/2,width,height,NULL,NULL,inst,NULL);
 if(!hwnd)die(L"Could not create the Desk 108 desktop window.");CALL(ShowWindow,B,P,int)(hwnd,5);CALL(UpdateWindow,B,P)(hwnd);
 MSG message;while(CALL(GetMessageW,int,MSG*,P,D,D)(&message,NULL,0,0)>0){if(!CALL(IsDialogMessageW,B,P,MSG*)(hwnd,&message)){CALL(TranslateMessage,B,const MSG*)(&message);CALL(DispatchMessageW,LL,const MSG*)(&message);}}
 CALL(ExitProcess,void,D)(0);
}
