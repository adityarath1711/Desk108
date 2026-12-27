/* Executes our compiled PE machine code in a Linux mmap with mocked Win32 API
 * functions using the Microsoft ABI. It is a workflow/ABI test, not Windows GUI testing. */
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <assert.h>
#include <sys/mman.h>
#include <setjmp.h>
#include "api_indices.h"
#define MS __attribute__((ms_abi))
typedef uint16_t W;typedef uint32_t D;typedef uint64_t U;typedef int64_t LL;typedef void* P;
typedef struct{int left,top,right,bottom;} R;
typedef LL(MS *Proc)(P,D,U,LL);
typedef struct{D size,style;Proc proc;int c,e;P inst,ico,cursor,brush;const W*menu,*cls;P small;} WC;
typedef struct{D type,id,item,action,state;P hwnd,dc;R rect;U data;} DI;
typedef struct{P dc;int erase;R rect;int restore,incupdate;unsigned char reserved[32];} PAINT;
typedef struct{char name[4096];unsigned char*bytes;size_t size,pos;int exists,dir;} VF;
static VF files[100];static int nf,mode,exitcode,errval,regwrites,links,spawns,regdeletes,dialognext,shellopens,gui_done;
static char last_exe[4096],last_command[16000],trace[65536];static int tracepos;
static jmp_buf exitjmp;static Proc proc;static P mainhwnd=(P)0x1111;
static int vis[10];static char labels[10][128];static int bx[10],by[10],bw[10],bh[10];
static const char *loc="C:\\Users\\Test User\\AppData\\Local",*md="C:\\Users\\Test User\\AppData\\Local\\Programs\\Desk 108\\",*sd="C:\\Users\\Test User\\AppData\\Local\\Programs\\SheetMind AI\\";
static unsigned char *source[6];static size_t sizes[6];static const char*paths_src[6]={"build/Desk108.exe","assets/SheetMind.ico","../sheetmind-win/build/SheetMindAI.exe","../sheetmind-win/assets/SheetMind.html","../sheetmind-win/assets/SheetMind.ico","../SheetMind-AI-Setup-0.2-x64.exe"};
static const char* appfiles[4]={"SheetMindAI.exe","SheetMind.html","SheetMind.ico","Uninstall.exe"};
static void ascii(const W*w,char*s,size_t cap){size_t i=0;while(w&&w[i]&&i<cap-1){s[i]=w[i]<128?(char)w[i]:'?';i++;}s[i]=0;}
static void wide(const char*s,W*w,size_t cap){size_t i=0;while(s[i]&&i<cap-1){w[i]=(unsigned char)s[i];i++;}w[i]=0;}
static int has(const W*w,const char*s){char b[16384];ascii(w,b,sizeof b);return strstr(b,s)!=NULL;}
static unsigned char*readall(const char*name,size_t*n){FILE*f=fopen(name,"rb");assert(f);fseek(f,0,SEEK_END);*n=ftell(f);rewind(f);unsigned char*b=malloc(*n);assert(fread(b,1,*n,f)==*n);fclose(f);return b;}
static VF*find(const char*name,int make){for(int i=0;i<nf;i++)if(!strcmp(files[i].name,name))return &files[i];if(!make)return NULL;assert(nf<100);VF*v=&files[nf++];strcpy(v->name,name);return v;}
static VF*wf(const W*name,int make){char b[4096];ascii(name,b,sizeof b);return find(b,make);}
static VF*named(const char*base,const char*name){char p[4096];snprintf(p,sizeof p,"%s%s",base,name);return find(p,0);}
static void setfile(VF*v,const void*data,size_t n){free(v->bytes);v->bytes=malloc(n?n:1);memcpy(v->bytes,data,n);v->exists=1;v->dir=0;v->size=n;v->pos=0;}
static void assertfile(const char*base,const char*name,int ix){VF*v=named(base,name);assert(v&&v->exists&&v->size==sizes[ix]&&!memcmp(v->bytes,source[ix],sizes[ix]));}
static void absent(const char*base,const char*name){VF*v=named(base,name);assert(!v||!v->exists);}
static D MS getmodule(P a,W*out,D n){const char*s=mode==1?"C:\\Users\\Test User\\AppData\\Local\\Programs\\Desk 108\\Desk108.exe":mode==2?"C:\\Users\\Test User\\AppData\\Local\\Temp\\Desk108-Uninstall-42.exe":"C:\\Downloads\\Desk108_Setup.exe";wide(s,out,n);return strlen(s);}
static D MS attrs(const W*s){VF*v=wf(s,0);return v&&v->exists?(v->dir?16:0x80):0xffffffffu;}
static int MS mkdirw(const W*s,P p){VF*v=wf(s,1);if(v->exists){errval=183;return 0;}v->exists=v->dir=1;errval=0;return 1;}
static P MS createfile(const W*s,D access,D share,P sec,D disp,D attr,P templ){VF*v=wf(s,disp==2);if(!v||(!v->exists&&disp!=2))return(P)(intptr_t)-1;if(disp==2){free(v->bytes);v->bytes=NULL;v->size=0;v->exists=1;v->dir=0;}v->pos=0;return v;}
static int MS writef(P h,const void*b,D n,D*out,P ov){VF*v=h;v->bytes=realloc(v->bytes,v->pos+n);assert(v->bytes);memcpy(v->bytes+v->pos,b,n);v->pos+=n;if(v->size<v->pos)v->size=v->pos;*out=n;return 1;}
static int MS readf(P h,void*b,D n,D*out,P ov){VF*v=h;size_t k=v->size-v->pos;if(k>n)k=n;memcpy(b,v->bytes+v->pos,k);v->pos+=k;*out=k;return 1;}
static int MS filesize(P h,LL*out){*out=((VF*)h)->size;return 1;}
static int MS closeh(P h){return 1;}
static D MS lasterr(void){return errval;}
static int MS deletef(const W*s){VF*v=wf(s,0);if(v)v->exists=0;return 1;}
static int MS rmdirw(const W*s){VF*v=wf(s,0);if(v)v->exists=0;return 1;}
static int MS copyf(const W*src,const W*dst,int f){VF*a=wf(src,0);if(!a||!a->exists)return 0;VF*b=wf(dst,1);if(f&&b->exists)return 0;setfile(b,a->bytes,a->size);return 1;}
static W line[256];static W* MS getlinew(void){wide(mode==2?"\"C:\\Temp\\Desk108-Uninstall-42.exe\" --remove":"\"C:\\Downloads\\Desk108_Setup.exe\"",line,256);return line;}
static void MS exitp(D n){exitcode=n;longjmp(exitjmp,1);}
static void MS sleepw(D n){}
static D MS temppath(D n,W*out){const char*s="C:\\Users\\Test User\\AppData\\Local\\Temp\\";wide(s,out,n);return strlen(s);}
static D MS pid(void){return 42;}
static int MS spawn(const W*exe,W*cmd,P a,P b,int inherit,D flags,P c,const W*cwd,P si,P pi){spawns++;ascii(exe,last_exe,sizeof last_exe);ascii(cmd,last_command,sizeof last_command);assert(*(D*)si==104);return 1;}
static int MS movef(const W*a,const W*b,D flags){if(!b)return 1;VF*v=wf(a,0);assert(v&&v->exists);VF*t=wf(b,1);setfile(t,v->bytes,v->size);v->exists=0;return 1;}
static P MS getmod(const W*s){return(P)0x201;}
static P MS mutex(P p,int own,const W*s){errval=0;return(P)0x202;}
static int MS relmutex(P p){return 1;}
static int MS message(P hwnd,const W*t,const W*title,D flags){if(dialognext){int r=dialognext;dialognext=0;return r;}return 6;}
static uint16_t MS register_class(const WC*w){assert(w->size==80);proc=w->proc;return 1;}
static int idfrom(P p){return (int)(uintptr_t)p-0x1000;}
static P MS createwindow(D ex,const W*cls,const W*title,D style,int x,int y,int w,int h,P parent,P menu,P inst,P param){if(parent){int id=(int)(uintptr_t)menu;assert(id>=100&&id<=109);return(P)(uintptr_t)(0x1000+id);}assert(proc);proc(mainhwnd,1,0,0);return mainhwnd;}
static LL MS defproc(P w,D m,U a,LL b){return 0;}
static int MS showw(P w,int s){int i=idfrom(w)-100;if(i>=0&&i<10)vis[i]=s!=0;return 1;}
static void draw(void){tracepos=0;trace[0]=0;proc(mainhwnd,0x000f,0,0);for(int i=0;i<10;i++)if(vis[i]){DI d={0};d.id=i+100;d.hwnd=(P)(uintptr_t)(0x1000+d.id);d.dc=(P)0x302;d.rect.right=bw[i];d.rect.bottom=bh[i];proc(mainhwnd,0x002b,0,(LL)&d);}}
static int MS updatew(P w){if(w==mainhwnd&&proc)draw();return 1;}
static void sendid(int id){proc(mainhwnd,0x0111,id,0);draw();}
static void all_installed(){for(int i=0;i<4;i++)assertfile(sd,appfiles[i],i+2);}
static void workflow(){
 draw();assert(strstr(trace,"Desk 108")&&strstr(trace,"SheetMind AI")&&strstr(trace,"MailMind AI")&&strstr(trace,"ERPMind AI"));assert(vis[5]&&!strcmp(labels[5],"Install")&&!vis[6]);assert(strstr(trace,"AVAILABLE"));
 dialognext=7;sendid(105);absent(sd,appfiles[0]);assert(!strcmp(labels[5],"Install"));assert(strstr(trace,"Installation canceled"));
 sendid(105);all_installed();assert(vis[5]&&!strcmp(labels[5],"Open")&&vis[6]);assert(strstr(trace,"INSTALLED"));
 sendid(105);assert(strstr(last_exe,"SheetMindAI.exe"));sendid(101);assert(strstr(trace,"SheetMind AI")&&!strstr(trace,"MailMind AI"));
 sendid(102);assert(strstr(trace,"match the embedded package")&&!vis[5]);
 // Simulate external loss of one installed file and ensure Repair appears.
 named(sd,appfiles[1])->exists=0;proc(mainhwnd,0x0113,1,0);draw();assert(vis[5]&&!strcmp(labels[5],"Repair package"));sendid(105);all_installed();assert(!vis[5]);
 // A different build must be detected and must not be automatically downgraded.
 named(sd,appfiles[1])->bytes[0]^=1;proc(mainhwnd,0x0113,1,0);draw();assert(strstr(trace,"different local build")&&!vis[5]);named(sd,appfiles[1])->bytes[0]^=1;
 sendid(103);assert(strstr(trace,"Commercial subscriptions")&&vis[7]&&vis[8]);sendid(107);assert(shellopens==1);
 sendid(100);assert(vis[6]);sendid(106);for(int i=0;i<4;i++)absent(sd,appfiles[i]);assert(!strcmp(labels[5],"Install")&&!vis[6]);assert(strstr(trace,"Workbook data preserved"));sendid(101);assert(vis[9]&&strstr(trace,"No applications installed"));sendid(109);assert(vis[5]);
 // Install again so manager removal can be tested separately.
 sendid(105);all_installed();
 printf("PASS native manager workflow: catalog, cancel, install, detect exact package, open, filter, local update status, repair, different-build protection, settings, uninstall and reinstall.\n");
 FILE*f=fopen("build/ui-trace.txt","w");if(f){fputs(trace,f);fclose(f);}
}
static int MS getmessage(P m,P w,D a,D b){if(!gui_done){gui_done=1;workflow();proc(mainhwnd,2,0,0);}return 0;}
static int MS trans(P m){return 1;}static LL MS dispatch(P m){return 0;}static void MS postquit(int n){}
static P MS begin(P w,PAINT*p){memset(p,0,sizeof(*p));p->dc=(P)0x301;return p->dc;}
static int MS endp(P w,const PAINT*p){return 1;}
static int MS getrect(P w,R*r){r->left=r->top=0;r->right=1124;r->bottom=708;return 1;}
static int MS fill(P dc,const R*r,P b){assert(r->right>=r->left&&r->bottom>=r->top);return 1;}
static int MS drawtext(P dc,const W*s,int n,R*r,D flags){char b[4096];ascii(s,b,sizeof b);assert(r->right>=r->left&&r->bottom>=r->top);int k=snprintf(trace+tracepos,sizeof(trace)-tracepos,"%d,%d,%d,%d %s\n",r->left,r->top,r->right,r->bottom,b);if(k>0&&tracepos+k<(int)sizeof trace)tracepos+=k;return 14;}
static int MS invalidate(P w,const R*r,int erase){return 1;}
static int MS movew(P w,int x,int y,int a,int b,int paint){int i=idfrom(w)-100;assert(i>=0&&i<10);bx[i]=x;by[i]=y;bw[i]=a;bh[i]=b;assert(a>0&&b>0);return 1;}
static int MS settext(P w,const W*s){int i=idfrom(w)-100;assert(i>=0&&i<10);ascii(s,labels[i],sizeof labels[i]);return 1;}
static int MS enable(P w,int b){return 1;}static P MS loadicon(P p,const W*s){return(P)0x303;}
static P MS loadcursor(P p,const W*s){return(P)0x304;}
static int MS metrics(int n){return n==0?1366:768;}
static U MS settimer(P w,U id,D t,P fn){return id;}static int MS killtimer(P w,U id){return 1;}
static U MS sendmsg(P w,D m,U a,LL b){return 0;}
static int MS drawicon(P dc,int x,int y,P i,int w,int h,D st,P brush,D flags){return 1;}
static P MS loadimage(P inst,const W*s,D t,int a,int b,D flags){return(P)0x305;}
static P MS focus(P p){return p;}static int MS isdlg(P p,P m){return 0;}static int MS destroy(P p){return 1;}static int MS foreground(P p){return 1;}static P MS findwin(const W*a,const W*b){return NULL;}
static P MS brush(D c){return(P)0x401;}static int MS delobj(P p){return 1;}static P MS selectobj(P dc,P p){return(P)0x402;}
static P MS font(int a,int b,int c,int d,int e,D f,D g,D h,D i,D j,D k,D l,D m,const W*n){return(P)0x403;}
static D MS color(P dc,D c){return c;}static int MS bkmode(P dc,int v){return v;}static P MS pen(int a,int b,D c){return(P)0x404;}
static int MS roundrect(P dc,int a,int b,int c,int d,int e,int f){assert(c>=a&&d>=b);return 1;}static P MS stock(int i){return(P)0x405;}static int MS rectangle(P dc,int a,int b,int c,int d){return 1;}
static int MS shellfolder(P w,int id,P token,D flags,W*out){const char*s=id==2?"C:\\Users\\Test User\\AppData\\Roaming\\Microsoft\\Windows\\Start Menu\\Programs":id==16?"C:\\Users\\Test User\\Desktop":loc;wide(s,out,4096);return 0;}
static P MS shellexec(P w,const W*v,const W*f,const W*a,const W*d,int show){shellopens++;return(P)33;}
static P lv[21],pv[8],*lo=lv,*po=pv;static int MS qi(P obj,const void*id,P*out){*out=&po;return 0;}static D MS release(P o){return 0;}static int MS linkset(P o,const W*s){return 0;}static int MS iconset(P o,const W*s,int i){return 0;}
static int MS linksave(P o,const W*s,int r){links++;return 0;}static int MS coinit(P p,D f){return 0;}static int MS create(P a,P b,D c,P d,P*out){*out=&lo;return 0;}static void MS couninit(void){}
static int MS regcreate(P b,const W*n,D r,W*cl,D o,D access,P sec,P*out,D*disp){*out=(P)1;return 0;}static int MS regset(P a,const W*n,D r,D t,const unsigned char*v,D bytes){regwrites++;return 0;}static int MS regclose(P h){return 0;}static int MS regdelete(P h,const W*n){regdeletes++;return 0;}
static void*api[IMPORT_COUNT];
#define SET(n,f) api[I_##n]=(void*)f
static void setup_api(){
SET(GetModuleFileNameW,getmodule);SET(GetFileAttributesW,attrs);SET(CreateDirectoryW,mkdirw);SET(CreateFileW,createfile);SET(WriteFile,writef);SET(ReadFile,readf);SET(GetFileSizeEx,filesize);SET(CloseHandle,closeh);SET(GetLastError,lasterr);SET(DeleteFileW,deletef);SET(RemoveDirectoryW,rmdirw);SET(CopyFileW,copyf);SET(GetCommandLineW,getlinew);SET(ExitProcess,exitp);SET(Sleep,sleepw);SET(GetTempPathW,temppath);SET(GetCurrentProcessId,pid);SET(CreateProcessW,spawn);SET(MoveFileExW,movef);SET(GetModuleHandleW,getmod);SET(CreateMutexW,mutex);SET(ReleaseMutex,relmutex);
SET(MessageBoxW,message);SET(RegisterClassExW,register_class);SET(CreateWindowExW,createwindow);SET(DefWindowProcW,defproc);SET(ShowWindow,showw);SET(UpdateWindow,updatew);SET(GetMessageW,getmessage);SET(TranslateMessage,trans);SET(DispatchMessageW,dispatch);SET(PostQuitMessage,postquit);SET(BeginPaint,begin);SET(EndPaint,endp);SET(GetClientRect,getrect);SET(FillRect,fill);SET(DrawTextW,drawtext);SET(InvalidateRect,invalidate);SET(MoveWindow,movew);SET(SetWindowTextW,settext);SET(EnableWindow,enable);SET(LoadIconW,loadicon);SET(LoadCursorW,loadcursor);SET(GetSystemMetrics,metrics);SET(SetTimer,settimer);SET(KillTimer,killtimer);SET(SendMessageW,sendmsg);SET(DrawIconEx,drawicon);SET(LoadImageW,loadimage);SET(SetFocus,focus);SET(IsDialogMessageW,isdlg);SET(DestroyWindow,destroy);SET(SetForegroundWindow,foreground);SET(FindWindowW,findwin);
SET(CreateSolidBrush,brush);SET(DeleteObject,delobj);SET(SelectObject,selectobj);SET(CreateFontW,font);SET(SetTextColor,color);SET(SetBkMode,bkmode);SET(CreatePen,pen);SET(RoundRect,roundrect);SET(GetStockObject,stock);SET(Rectangle,rectangle);
SET(SHGetFolderPathW,shellfolder);SET(ShellExecuteW,shellexec);SET(CoInitializeEx,coinit);SET(CoCreateInstance,create);SET(CoUninitialize,couninit);SET(RegCreateKeyExW,regcreate);SET(RegSetValueExW,regset);SET(RegCloseKey,regclose);SET(RegDeleteKeyW,regdelete);
lv[0]=qi;lv[2]=release;lv[7]=lv[9]=lv[10]=lv[20]=linkset;lv[17]=iconset;pv[2]=release;pv[6]=linksave;}
static D r32(unsigned char*p){D d;memcpy(&d,p,4);return d;}static uint16_t r16(unsigned char*p){uint16_t d;memcpy(&d,p,2);return d;}
static void runpe(const char*name,int m){mode=m;exitcode=-1;proc=NULL;gui_done=0;size_t n;unsigned char*f=readall(name,&n);D pe=r32(f+0x3c);assert(!memcmp(f+pe,"PE\0\0",4));unsigned char*op=f+pe+24;D size=r32(op+56),ep=r32(op+16),iarva=r32(op+112+12*8);unsigned char*image=mmap(NULL,size,PROT_READ|PROT_WRITE|PROT_EXEC,MAP_PRIVATE|MAP_ANONYMOUS,-1,0);assert(image!=MAP_FAILED);unsigned char*sh=op+r16(f+pe+20);for(int i=0;i<r16(f+pe+6);i++,sh+=40){D v=r32(sh+12),s=r32(sh+16),off=r32(sh+20);assert(v+s<=size&&off+s<=n);if(s)memcpy(image+v,f+off,s);}memcpy(image+iarva,api,sizeof api);if(!setjmp(exitjmp)){((void(MS*)(void))(image+ep))();assert(!"entry returned");}assert(exitcode==0);munmap(image,size);free(f);}
int main(){setup_api();for(int i=0;i<6;i++)source[i]=readall(paths_src[i],&sizes[i]);size_t n;unsigned char*s=readall("../Desk108_Setup.exe",&n);setfile(find("C:\\Downloads\\Desk108_Setup.exe",1),s,n);
 setfile(find("C:\\Users\\Test User\\AppData\\Local\\SheetMindAI\\saved-workbook.sheetmind",1),"workbook",8);
 runpe("../Desk108_Setup.exe",0);assertfile(md,"Desk108.exe",0);assertfile(md,"SheetMind.ico",1);absent(sd,"SheetMindAI.exe");assert(links==2&&regwrites==8&&spawns==1);puts("PASS setup: exact manager and icon files, manager shortcuts and uninstall registration; SheetMind stays optional.");
 runpe("build/Desk108.exe",1);assert(named(loc,"\\SheetMindAI\\saved-workbook.sheetmind")->exists);
 runpe("../Desk108_Setup.exe",2);absent(md,"Desk108.exe");all_installed();assert(named(loc,"\\SheetMindAI\\saved-workbook.sheetmind")->exists);puts("PASS manager removal: leaves installed SheetMind and saved workbook intact.");
 return 0;}
