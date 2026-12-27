/* Test actual PE machine code on x86-64 Linux by mapping its sections and mocking
 * Windows API calls with the Microsoft x64 calling convention.
 * This is explicitly not a Windows kernel/GUI/runtime test. */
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
typedef uint16_t W;typedef uint32_t D;typedef void* P;typedef uint64_t U;
static jmp_buf exitjmp;
static int mode,exitcode,writes,copies,spawns,links,regwrites,deletes,dialogs,regdeletes;
static unsigned char removed[8];static char started_exe[4096],started_command[15000];
static const char *filenames[3]={"build/SheetMindAI.exe","assets/SheetMind.html","assets/SheetMind.ico"};
static unsigned char *contents[3];static size_t sizes[3],seen[3];
static char *ascii(const W *w,char *s,size_t cap){size_t i=0;while(w&&w[i]&&i<cap-1){s[i]=(char)(w[i]&255);i++;}s[i]=0;return s;}
static void wide(const char*s,W *w,size_t cap){size_t i=0;while(s[i]&&i<cap-1){w[i]=(unsigned char)s[i];i++;}w[i]=0;}
static int contains(const W *w,const char*s){char a[16384];ascii(w,a,sizeof(a));return strstr(a,s)!=NULL;}
static unsigned char *readall(const char*name,size_t*n){FILE*f=fopen(name,"rb");assert(f);fseek(f,0,SEEK_END);*n=ftell(f);rewind(f);unsigned char*b=malloc(*n);assert(fread(b,1,*n,f)==*n);fclose(f);return b;}
static D MS getmodule(P x,W*out,D n){wide(mode==1?"C:\\Users\\Test User\\AppData\\Local\\Programs\\SheetMind AI\\SheetMindAI.exe":mode==3?"C:\\Users\\Test User\\AppData\\Local\\Temp\\SheetMind-Uninstall-42.exe":"C:\\Downloads\\SheetMind-AI-Setup.exe",out,n);return strlen(mode==1?"C:\\Users\\Test User\\AppData\\Local\\Programs\\SheetMind AI\\SheetMindAI.exe":mode==3?"C:\\Users\\Test User\\AppData\\Local\\Temp\\SheetMind-Uninstall-42.exe":"C:\\Downloads\\SheetMind-AI-Setup.exe");}
static D MS getenvw(const W *key,W*out,D n){const char*s="C:\\Program Files (x86)";wide(s,out,n);return strlen(s);}
static int fileidx(const W*s){if(contains(s,"SheetMindAI.exe"))return 0;if(contains(s,"SheetMind.html"))return 1;if(contains(s,"SheetMind.ico"))return 2;if(contains(s,"Uninstall.exe"))return 3;return 4;}
static D MS attrs(const W*s){if(mode==3&&removed[fileidx(s)])return 0xffffffffu;return 0x80;}
static int MS mkdirw(const W*s,P p){assert(contains(s,"SheetMind")||contains(s,"Programs"));return 1;}
static P MS createfile(const W*path,D access,D share,P sec,D disp,D attr,P templ){int i=fileidx(path);assert(mode==0&&i<3);writes++;return(P)(uintptr_t)(i+1);}
static int MS writefile(P h,const void*data,D n,D*out,P ov){int i=(int)(uintptr_t)h-1;assert(i>=0&&i<3);assert(seen[i]+n<=sizes[i]);assert(memcmp(contents[i]+seen[i],data,n)==0);seen[i]+=n;*out=n;return 1;}
static int MS closeh(P p){return 1;}
static D MS lasterror(void){return 183;}
static int MS del(const W*s){int i=fileidx(s);removed[i]=1;deletes++;return 1;}
static int MS rmdirw(const W*s){assert(contains(s,"Programs\\SheetMind AI"));return 1;}
static int MS copyf(const W*src,const W*dst,int fail){copies++;if(mode==2)assert(contains(dst,"Temp\\SheetMind-Uninstall-42.exe"));else assert(contains(dst,"Programs\\SheetMind AI\\Uninstall.exe"));return 1;}
static W line[256];
static W* MS getlinew(void){wide(mode==2?"\"C:\\fake\\Uninstall.exe\" --uninstall":mode==3?"\"C:\\temp\\SheetMind-Uninstall-42.exe\" --remove":"\"C:\\Downloads\\Setup.exe\"",line,256);return line;}
static void MS exitp(D n){exitcode=n;longjmp(exitjmp,1);}
static void MS sleepw(D n){}
static D MS temppath(D n,W*out){const char*s="C:\\Users\\Test User\\AppData\\Local\\Temp\\";wide(s,out,n);return strlen(s);}
static D MS pid(void){return 42;}
static int MS wide2utf(D page,D flags,const W*in,int count,char*out,int cap,P a,P b){ascii(in,out,cap);return strlen(out)+1;}
static int MS spawn(const W*exe,W*cmd,P a,P b,int inherit,D flags,P c,const W*cwd,P si,P pi){spawns++;ascii(exe,started_exe,sizeof(started_exe));ascii(cmd,started_command,sizeof(started_command));assert(*(D*)si==104);return 1;}
static int MS movef(const W*a,const W*b,D flags){return 1;}
static int MS message(P w,const W*t,const W*title,D flags){dialogs++;return 6;}
static int MS shellfolder(P w,int id,P token,D flags,W*out){const char*s=id==2?"C:\\Users\\Test User\\AppData\\Roaming\\Microsoft\\Windows\\Start Menu\\Programs":id==16?"C:\\Users\\Test User\\Desktop":"C:\\Users\\Test User\\AppData\\Local";wide(s,out,4096);return 0;}
static P MS shellexec(P w,const W*verb,const W*file,const W*args,const W*dir,int show){return NULL;}
static P lv[21],pv[8];static P *lo=lv,*po=pv;
static int MS qi(P obj,const void*id,P*out){*out=&po;return 0;}
static D MS release(P obj){return 0;}
static int MS linkset(P obj,const W*s){return 0;}
static int MS iconset(P obj,const W*s,int i){assert(contains(s,"SheetMindAI.exe"));return 0;}
static int MS linksave(P obj,const W*s,int remember){assert(contains(s,"SheetMind AI.lnk"));links++;return 0;}
static int MS coinit(P p,D f){return 0;}
static int MS create(P a,P b,D c,P d,P*out){*out=&lo;return 0;}
static void MS couninit(void){}
static int MS regcreate(P base,const W*name,D r,W*cl,D o,D access,P sec,P*out,D*disp){*out=(P)1;assert(contains(name,"Uninstall\\SheetMindAI"));return 0;}
static int MS regset(P h,const W*name,D r,D t,const unsigned char*value,D bytes){regwrites++;return 0;}
static int MS regclose(P h){return 0;}
static int MS regdelete(P h,const W*name){regdeletes++;assert(contains(name,"Uninstall\\SheetMindAI"));return 0;}
static void *api[IMPORT_COUNT];
#define SET(n,f) api[I_##n]=(void*)f
static void setup_api(void){
SET(GetModuleFileNameW,getmodule);SET(GetEnvironmentVariableW,getenvw);SET(GetFileAttributesW,attrs);SET(CreateDirectoryW,mkdirw);SET(CreateFileW,createfile);SET(WriteFile,writefile);SET(CloseHandle,closeh);SET(GetLastError,lasterror);SET(DeleteFileW,del);SET(RemoveDirectoryW,rmdirw);SET(CopyFileW,copyf);SET(GetCommandLineW,getlinew);SET(ExitProcess,exitp);SET(Sleep,sleepw);SET(GetTempPathW,temppath);SET(GetCurrentProcessId,pid);SET(WideCharToMultiByte,wide2utf);SET(CreateProcessW,spawn);SET(MoveFileExW,movef);SET(MessageBoxW,message);SET(SHGetFolderPathW,shellfolder);SET(ShellExecuteW,shellexec);SET(CoInitializeEx,coinit);SET(CoCreateInstance,create);SET(CoUninitialize,couninit);SET(RegCreateKeyExW,regcreate);SET(RegSetValueExW,regset);SET(RegCloseKey,regclose);SET(RegDeleteKeyW,regdelete);
lv[0]=qi;lv[2]=release;lv[7]=lv[9]=lv[10]=lv[20]=linkset;lv[17]=iconset;pv[2]=release;pv[6]=linksave;
}
static D rd32(unsigned char*p){D d;memcpy(&d,p,4);return d;}
static unsigned short rd16(unsigned char*p){unsigned short x;memcpy(&x,p,2);return x;}
static void runpe(const char*name,int m){
mode=m;writes=copies=spawns=links=regwrites=deletes=dialogs=regdeletes=exitcode=0;memset(removed,0,sizeof removed);
size_t n;unsigned char*f=readall(name,&n);D pe=rd32(f+0x3c);assert(!memcmp(f+pe,"PE\0\0",4));unsigned char *op=f+pe+24;D size=rd32(op+56),ep=rd32(op+16),iarva=rd32(op+112+12*8);unsigned short num=rd16(f+pe+6),optsz=rd16(f+pe+20);unsigned char*image=mmap(NULL,size,PROT_READ|PROT_WRITE|PROT_EXEC,MAP_PRIVATE|MAP_ANONYMOUS,-1,0);assert(image!=MAP_FAILED);unsigned char*sh=op+optsz;
for(int i=0;i<num;i++,sh+=40){D rva=rd32(sh+12),raw=rd32(sh+16),off=rd32(sh+20);assert(rva+raw<=size&&off+raw<=n);if(raw)memcpy(image+rva,f+off,raw);}
memcpy(image+iarva,api,sizeof api);
if(!setjmp(exitjmp)){((void(MS*)(void))(image+ep))();assert(!"entry unexpectedly returned");}
assert(exitcode==0);
if(m==0){assert(writes==3&&copies==1&&spawns==1&&links==2&&regwrites==8);for(int i=0;i<3;i++)assert(seen[i]==sizes[i]);assert(strstr(started_exe,"SheetMindAI.exe"));puts("PASS setup: exact embedded application + HTML + icon, 2 shortcuts, uninstall registration, launch");}
if(m==1){assert(spawns==1);assert(strstr(started_exe,"msedge.exe"));assert(strstr(started_command,"--app=file:///C:/Users/Test%20User/AppData/Local/Programs/SheetMind%20AI/SheetMind.html"));assert(strstr(started_command,"--user-data-dir=C:\\Users\\Test User\\AppData\\Local\\SheetMindAI\\BrowserProfile"));puts("PASS launcher: dedicated local Edge app URL, separate local profile, space-encoded local URL");}
if(m==2){assert(copies==1&&spawns==1&&strstr(started_command," --remove"));puts("PASS uninstall initiation: temporary uninstaller launched");}
if(m==3){assert(deletes==6&&regdeletes==1);puts("PASS uninstall cleanup: only known app files, shortcuts and registration removed");}
munmap(image,size);free(f);
}
int main(){setup_api();for(int i=0;i<3;i++)contents[i]=readall(filenames[i],&sizes[i]);runpe("../SheetMind-AI-Setup-0.2-x64.exe",0);runpe("build/SheetMindAI.exe",1);runpe("../SheetMind-AI-Setup-0.2-x64.exe",2);runpe("../SheetMind-AI-Setup-0.2-x64.exe",3);return 0;}
