#ifndef Desk108_COMMON_H
#define Desk108_COMMON_H
#include "api_indices.h"
typedef unsigned short W;typedef unsigned int D;typedef long long LL;typedef unsigned long long U;typedef void* P;typedef int B;typedef int HR;typedef unsigned short US;
#define NULL ((P)0)
#define N 4096
#define INVALID ((P)(LL)-1)
#define CALL(name,ret,...) ((ret (*)(__VA_ARGS__))iat[I_##name])
volatile U iat[IMPORT_COUNT] __attribute__((section(".data")))={1};
#define TITLE L"Desk 108"
#define HKCU ((P)(LL)-2147483647LL)
#define SHEET_REG L"Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\SheetMindAI"
#define MANAGER_REG L"Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Desk108"
typedef struct{D size;W *reserved,*desktop,*title;D x,y,xsize,ysize,xchars,ychars,fill,flags;US show,reserved2;unsigned char *resbytes;P in,out,err;} STARTUPINFO;
typedef struct{P process,thread;D pid,tid;} PROCESSINFO;
typedef struct{D a;US b,c;unsigned char d[8];} GUID;
static const GUID CLSID_ShellLink={0x00021401,0,0,{0xc0,0,0,0,0,0,0,0x46}};
static const GUID IID_IShellLinkW={0x000214f9,0,0,{0xc0,0,0,0,0,0,0,0x46}};
static const GUID IID_IPersistFile={0x0000010b,0,0,{0xc0,0,0,0,0,0,0,0x46}};
static W local[N],programroot[N],mmdir[N],mmexe[N],mmun[N],mmicon[N],sheetdir[N],sheetexe[N],sheethtml[N],sheetico[N],sheetun[N],sheetdata[N],self[N],temp[N],cmd[16384],msg[8192],linkpath[N],programs[N],desktop[N],stage[N];
static unsigned char readbuffer[8192];
static int len(const W*s){int n=0;while(s[n])n++;return n;}
static int append(W*s,const W*t,int cap){int i=len(s),j=0;while(t[j]&&i<cap-1)s[i++]=t[j++];s[i]=0;return !t[j];}
static void copy(W*s,const W*t,int cap){s[0]=0;append(s,t,cap);}
static void path(W*s,const W*p,const W*tail,int cap){copy(s,p,cap);if(len(s)&&s[len(s)-1]!=L'\\')append(s,L"\\",cap);append(s,tail,cap);}
static int equals(const W*a,const W*b){int i=0;while(a[i]&&a[i]==b[i])i++;return a[i]==b[i];}
static int option(const W*s,const W*needle){int i=0,j=0;while(s[i]==L' ')i++;if(s[i]==L'"'){i++;while(s[i]&&s[i]!=L'"')i++;if(s[i])i++;}else while(s[i]&&s[i]!=L' ')i++;while(s[i]==L' ')i++;while(needle[j]&&s[i+j]==needle[j])j++;return !needle[j]&&(!s[i+j]||s[i+j]==L' ');}
static void add_decimal(W*s,D n,int cap){W a[16];int i=0;do{a[i++]=L'0'+n%10;n/=10;}while(n);while(i){W t[2]={a[--i],0};append(s,t,cap);}}
static void zero(P p,U n){unsigned char*s=p;while(n--)*s++=0;}
static int box(P parent,const W*s,D flags){return CALL(MessageBoxW,int,P,const W*,const W*,D)(parent,s,TITLE,flags);}
static void die(const W*s){box(NULL,s,0x10);CALL(ExitProcess,void,D)(1);}
static int present(const W*s){D a=CALL(GetFileAttributesW,D,const W*)(s);return a!=0xffffffff&&!(a&16);}
static int directory(const W*s){D a=CALL(GetFileAttributesW,D,const W*)(s);return a!=0xffffffff&&(a&16);}
static int mkdirw(const W*s){return CALL(CreateDirectoryW,B,const W*,P)(s,NULL)||(CALL(GetLastError,D,void)()==183&&directory(s));}
static void modulepath(){D n=CALL(GetModuleFileNameW,D,P,W*,D)(NULL,self,N);if(!n||n>=N)die(L"Cannot locate the Desk 108 program.");}
static void paths(){if(CALL(SHGetFolderPathW,HR,P,int,P,D,W*)(NULL,28,NULL,0,local)<0||!len(local))die(L"Can't locate your local application folder.");path(programroot,local,L"Programs",N);path(mmdir,programroot,L"Desk 108",N);path(mmexe,mmdir,L"Desk108.exe",N);path(mmun,mmdir,L"Uninstall.exe",N);path(mmicon,mmdir,L"SheetMind.ico",N);path(sheetdir,programroot,L"SheetMind AI",N);path(sheetexe,sheetdir,L"SheetMindAI.exe",N);path(sheethtml,sheetdir,L"SheetMind.html",N);path(sheetico,sheetdir,L"SheetMind.ico",N);path(sheetun,sheetdir,L"Uninstall.exe",N);path(sheetdata,local,L"SheetMindAI",N);}
static int writefile(const W*name,const unsigned char*data,U size){D wrote=0,ask;P h=CALL(CreateFileW,P,const W*,D,D,P,D,D,P)(name,0x40000000,0,NULL,2,0x80,NULL);if(h==INVALID)return 0;while(size){ask=size>0x100000?0x100000:(D)size;if(!CALL(WriteFile,B,P,const void*,D,D*,P)(h,data,ask,&wrote,NULL)||!wrote){CALL(CloseHandle,B,P)(h);return 0;}data+=wrote;size-=wrote;}return CALL(CloseHandle,B,P)(h);}
static int stagefile(const W*name,const unsigned char*data,U size){copy(stage,name,N);if(!append(stage,L".mm108.part",N))return 0;
  if(!writefile(stage,data,size)){CALL(DeleteFileW,B,const W*)(stage);return 0;}
  if(!CALL(MoveFileExW,B,const W*,const W*,D)(stage,name,0x9)){CALL(DeleteFileW,B,const W*)(stage);return 0;}return 1;}
static int matchfile(const W*name,const unsigned char*data,U size){P h=CALL(CreateFileW,P,const W*,D,D,P,D,D,P)(name,0x80000000,7,NULL,3,0x80,NULL);if(h==INVALID)return 0;LL actual=0;int result=CALL(GetFileSizeEx,B,P,LL*)(h,&actual)&&actual==(LL)size;U offset=0;while(result&&offset<size){D amount=(D)(size-offset>sizeof(readbuffer)?sizeof(readbuffer):size-offset),got=0;if(!CALL(ReadFile,B,P,void*,D,D*,P)(h,readbuffer,amount,&got,NULL)||got!=amount){result=0;break;}for(D i=0;i<got;i++)if(readbuffer[i]!=data[offset+i]){result=0;break;}offset+=got;}CALL(CloseHandle,B,P)(h);return result;}
static void quote_append(W*s,const W*arg,int cap){append(s,L"\"",cap);append(s,arg,cap);append(s,L"\"",cap);}
static int spawn(const W*exe,W*command,const W*cwd){STARTUPINFO si;PROCESSINFO pi;zero(&si,sizeof(si));zero(&pi,sizeof(pi));si.size=sizeof(si);B result=CALL(CreateProcessW,B,const W*,W*,P,P,B,D,P,const W*,STARTUPINFO*,PROCESSINFO*)(exe,command,NULL,NULL,0,0,NULL,cwd,&si,&pi);if(result){CALL(CloseHandle,B,P)(pi.process);CALL(CloseHandle,B,P)(pi.thread);}return result;}
static int launch(const W*exe,const W*cwd,const W*args){cmd[0]=0;quote_append(cmd,exe,16384);if(args&&len(args)){append(cmd,L" ",16384);append(cmd,args,16384);}return spawn(exe,cmd,cwd);}
static int shortcut(const W*link,const W*target,const W*cwd,const W*description){P object=NULL,persist=NULL;HR init=CALL(CoInitializeEx,HR,P,D)(NULL,2);if(init<0)return 0;HR hr=CALL(CoCreateInstance,HR,const GUID*,P,D,const GUID*,P*)(&CLSID_ShellLink,NULL,1,&IID_IShellLinkW,&object);if(hr>=0&&object){P*v=*(P**)object;hr=((HR(*)(P,const W*))v[20])(object,target);if(hr>=0)hr=((HR(*)(P,const W*))v[9])(object,cwd);if(hr>=0)hr=((HR(*)(P,const W*))v[10])(object,L"");if(hr>=0)hr=((HR(*)(P,const W*))v[7])(object,description);if(hr>=0)hr=((HR(*)(P,const W*,int))v[17])(object,target,0);if(hr>=0)hr=((HR(*)(P,const GUID*,P*))v[0])(object,&IID_IPersistFile,&persist);if(hr>=0&&persist){P*t=*(P**)persist;hr=((HR(*)(P,const W*,int))t[6])(persist,link,1);((D(*)(P))t[2])(persist);}((D(*)(P))v[2])(object);}CALL(CoUninitialize,void,void)();return hr>=0;}
static int shortcuts(const W*name,const W*exe,const W*cwd,const W*desc){int a=0,b=0;if(CALL(SHGetFolderPathW,HR,P,int,P,D,W*)(NULL,2,NULL,0,programs)>=0){path(linkpath,programs,name,N);a=shortcut(linkpath,exe,cwd,desc);}if(CALL(SHGetFolderPathW,HR,P,int,P,D,W*)(NULL,16,NULL,0,desktop)>=0){path(linkpath,desktop,name,N);b=shortcut(linkpath,exe,cwd,desc);}return a&&b;}
static void delete_shortcuts(const W*name){if(CALL(SHGetFolderPathW,HR,P,int,P,D,W*)(NULL,2,NULL,0,programs)>=0){path(linkpath,programs,name,N);CALL(DeleteFileW,B,const W*)(linkpath);}if(CALL(SHGetFolderPathW,HR,P,int,P,D,W*)(NULL,16,NULL,0,desktop)>=0){path(linkpath,desktop,name,N);CALL(DeleteFileW,B,const W*)(linkpath);}}
static int regstr(P key,const W*name,const W*value){return CALL(RegSetValueExW,int,P,const W*,D,D,const unsigned char*,D)(key,name,0,1,(const unsigned char*)value,(len(value)+1)*2)==0;}
static int register_uninstall(const W*regkey,const W*name,const W*version,const W*dir,const W*exe,const W*un){P k=NULL;D disp=0,one=1;int r=CALL(RegCreateKeyExW,int,P,const W*,D,W*,D,D,P,P*,D*)(HKCU,regkey,0,NULL,0,0x20006,NULL,&k,&disp);if(r)return 0;cmd[0]=0;quote_append(cmd,un,16384);append(cmd,L" --uninstall",16384);int ok=regstr(k,L"DisplayName",name)&&regstr(k,L"DisplayVersion",version)&&regstr(k,L"Publisher",L"AI Workspace")&&regstr(k,L"InstallLocation",dir)&&regstr(k,L"DisplayIcon",exe)&&regstr(k,L"UninstallString",cmd);CALL(RegSetValueExW,int,P,const W*,D,D,const unsigned char*,D)(k,L"NoModify",0,4,(unsigned char*)&one,4);CALL(RegSetValueExW,int,P,const W*,D,D,const unsigned char*,D)(k,L"NoRepair",0,4,(unsigned char*)&one,4);CALL(RegCloseKey,int,P)(k);return ok;}
static int delete_known(const W*file){return !present(file)||CALL(DeleteFileW,B,const W*)(file)||!present(file);}
static void openfolder(P parent,const W*folder){if(!directory(folder)){box(parent,L"This folder does not exist yet.",0x40);return;}if((LL)CALL(ShellExecuteW,P,P,const W*,const W*,const W*,const W*,int)(parent,L"open",folder,NULL,NULL,1)<=32)box(parent,L"Could not open the folder.",0x30);}
#endif
