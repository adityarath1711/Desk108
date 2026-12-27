/* Original SheetMind AI Windows shell / installer. Freestanding x64 WinAPI implementation. */
#include "api_indices.h"
typedef unsigned short W;
typedef unsigned int D;
typedef long long LL;
typedef unsigned long long U;
typedef void *P;
typedef int B;
typedef int HR;
#define NULL ((P)0)
#define N 4096
#define INVALID ((P)(LL)-1)
#define CALL(name,ret,...) ((ret (*)(__VA_ARGS__))iat[I_##name])
volatile U iat[IMPORT_COUNT] __attribute__((section(".data")))={1};
#define TITLE L"SheetMind AI"
#define APPNAME L"SheetMindAI.exe"
#define HTMLNAME L"SheetMind.html"
#define ICONNAME L"SheetMind.ico"
#define UNINSTALLER L"Uninstall.exe"
#define REGKEY L"Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\SheetMindAI"
#define HKCU ((P)(LL)-2147483647LL)
static W root[N],base[N],app[N],html[N],ico[N],uninstaller[N],self[N],browser[N],profile[N],temp[N],cmd[16384],msg[8192],linkpath[N],programs[N],desktop[N],utf8wide[16384];
static char utf8[16384];
typedef struct{D size;W *reserved,*desktop,*title;D x,y,xsize,ysize,xchars,ychars,fill,flags;unsigned short show,reserved2;unsigned char *resbytes;P in,out,err;} STARTUPINFO;
typedef struct{P process,thread;D pid,tid;} PROCESSINFO;
typedef struct{D a;unsigned short b,c;unsigned char d[8];} GUID;
static const GUID CLSID_ShellLink={0x00021401,0,0,{0xc0,0,0,0,0,0,0,0x46}};
static const GUID IID_IShellLinkW={0x000214f9,0,0,{0xc0,0,0,0,0,0,0,0x46}};
static const GUID IID_IPersistFile={0x0000010b,0,0,{0xc0,0,0,0,0,0,0,0x46}};
static int len(const W *s){int n=0;while(s[n])n++;return n;}
static int append(W *s,const W *t,int cap){int i=len(s),j=0;while(t[j]&&i<cap-1)s[i++]=t[j++];s[i]=0;return !t[j];}
static void copy(W *s,const W *t,int cap){s[0]=0;append(s,t,cap);}
static void path(W *s,const W *p,const W *tail,int cap){copy(s,p,cap);if(len(s)&&s[len(s)-1]!=L'\\')append(s,L"\\",cap);append(s,tail,cap);}
static void add_decimal(W *s,D n,int cap){W a[16];int i=0;do{a[i++]=L'0'+n%10;n/=10;}while(n);while(i){W t[2]={a[--i],0};append(s,t,cap);}}
static int option(const W *s,const W *needle){int i=0,j=0;while(s[i]==L' ')i++;if(s[i]==L'"'){i++;while(s[i]&&s[i]!=L'"')i++;if(s[i])i++;}else while(s[i]&&s[i]!=L' ')i++;while(s[i]==L' ')i++;while(needle[j]&&s[i+j]==needle[j])j++;return !needle[j]&&(!s[i+j]||s[i+j]==L' ');}
static int equal(const W *a,const W *b){int i=0;while(a[i]&&a[i]==b[i])i++;return a[i]==b[i];}
static void zero(void *p,U n){unsigned char *s=p;while(n--)*s++=0;}
static int box(const W *s,D flags){return CALL(MessageBoxW,int,P,const W*,const W*,D)(NULL,s,TITLE,flags);}
static void die(const W *s){box(s,0x10);CALL(ExitProcess,void,D)(1);}
static int present(const W *s){D a=CALL(GetFileAttributesW,D,const W*)(s);return a!=0xffffffff&&!(a&16);}
static int mkdirw(const W *s){return CALL(CreateDirectoryW,B,const W*,P)(s,NULL)||CALL(GetLastError,D,void)()==183;}
static void modulepath(){D n=CALL(GetModuleFileNameW,D,P,W*,D)(NULL,self,N);if(!n||n>=N)die(L"Could not locate the SheetMind program.");}
static int localpath(W *out){return CALL(SHGetFolderPathW,HR,P,int,P,D,W*)(NULL,28,NULL,0,out)>=0&&len(out)>0;}
static void installpaths(){if(!localpath(root))die(L"Cannot locate your local application folder.");path(base,root,L"Programs",N);path(root,base,L"SheetMind AI",N);path(app,root,APPNAME,N);path(html,root,HTMLNAME,N);path(ico,root,ICONNAME,N);path(uninstaller,root,UNINSTALLER,N);}
static int writefile(const W *name,const unsigned char *data,U size){D wrote=0,ask;P h=CALL(CreateFileW,P,const W*,D,D,P,D,D,P)(name,0x40000000,0,NULL,2,0x80,NULL);if(h==INVALID)return 0;while(size){ask=size>0x100000?0x100000:(D)size;if(!CALL(WriteFile,B,P,const void*,D,D*,P)(h,data,ask,&wrote,NULL)||!wrote){CALL(CloseHandle,B,P)(h);return 0;}data+=wrote;size-=wrote;}CALL(CloseHandle,B,P)(h);return 1;}
static void quote_append(W *s,const W *arg,int cap){append(s,L"\"",cap);append(s,arg,cap);append(s,L"\"",cap);}
static int spawn(const W *exe,W *command,const W *cwd){STARTUPINFO si;PROCESSINFO pi;zero(&si,sizeof(si));zero(&pi,sizeof(pi));si.size=sizeof(si);B result=CALL(CreateProcessW,B,const W*,W*,P,P,B,D,P,const W*,STARTUPINFO*,PROCESSINFO*)(exe,command,NULL,NULL,0,0,NULL,cwd,&si,&pi);if(result){CALL(CloseHandle,B,P)(pi.process);CALL(CloseHandle,B,P)(pi.thread);}return result;}
static int browsercandidate(const W *env,const W *suffix){D n=CALL(GetEnvironmentVariableW,D,const W*,W*,D)(env,temp,N);if(!n||n>=N)return 0;path(browser,temp,suffix,N);return present(browser);}
static int localurl(W *out,const W *input,int cap){int n=CALL(WideCharToMultiByte,int,D,D,const W*,int,char*,int,P,P)(65001,0,input,-1,utf8,sizeof(utf8),NULL,NULL);if(!n)return 0;copy(out,L"file:///",cap);const W hex[]=L"0123456789ABCDEF";for(int i=0;i<n-1;i++){unsigned char c=utf8[i];W s[4]={0,0,0,0};if(c=='\\')s[0]='/';else if((c>='a'&&c<='z')||(c>='A'&&c<='Z')||(c>='0'&&c<='9')||c==':'||c=='/'||c=='-'||c=='_'||c=='.'||c=='~')s[0]=c;else{s[0]='%';s[1]=hex[c>>4];s[2]=hex[c&15];}if(!append(out,s,cap))return 0;}return 1;}
static void launch_app(){modulepath();copy(root,self,N);int n=len(root);while(n&&root[n-1]!=L'\\')n--;root[n? n-1:0]=0;path(html,root,HTMLNAME,N);if(!present(html))die(L"SheetMind files are missing. Reinstall SheetMind AI from its setup file.");
    if(!localpath(base))die(L"Cannot locate your local application folder.");
    path(profile,base,L"SheetMindAI",N);if(!mkdirw(profile))die(L"Cannot create the SheetMind local workspace.");
    path(base,profile,L"BrowserProfile",N);if(!mkdirw(base))die(L"Cannot create the SheetMind local workspace.");
    if(!browsercandidate(L"ProgramFiles(x86)",L"Microsoft\\Edge\\Application\\msedge.exe")&&
       !browsercandidate(L"ProgramFiles",L"Microsoft\\Edge\\Application\\msedge.exe")&&
       !browsercandidate(L"LOCALAPPDATA",L"Microsoft\\Edge\\Application\\msedge.exe")&&
       !browsercandidate(L"ProgramFiles",L"Google\\Chrome\\Application\\chrome.exe")&&
       !browsercandidate(L"ProgramFiles(x86)",L"Google\\Chrome\\Application\\chrome.exe")&&
       !browsercandidate(L"LOCALAPPDATA",L"Google\\Chrome\\Application\\chrome.exe")){
        die(L"SheetMind AI needs an installed Microsoft Edge or Google Chrome browser engine to open its dedicated offline app window. No cloud account or Internet connection is required.");}
    if(!localurl(utf8wide,html,16384))die(L"Cannot form the local workbook URL.");
    cmd[0]=0;quote_append(cmd,browser,16384);append(cmd,L" \"--app=",16384);append(cmd,utf8wide,16384);append(cmd,L"\" \"--user-data-dir=",16384);append(cmd,base,16384);append(cmd,L"\" --no-first-run --no-default-browser-check --disable-extensions --disable-sync --disable-background-networking --disable-component-update",16384);
    if(!spawn(browser,cmd,root))die(L"Could not open the SheetMind application window.");
    CALL(ExitProcess,void,D)(0);
}
#ifdef SETUP
extern const unsigned char payload_app_start[],payload_app_end[],payload_html_start[],payload_html_end[],payload_ico_start[],payload_ico_end[];
static int shortcut(const W *link,const W *target,const W *args,const W *description,const W *icon){
  P object=NULL,persist=NULL;HR init=CALL(CoInitializeEx,HR,P,D)(NULL,2);
  if(init<0)return 0;
  HR hr=CALL(CoCreateInstance,HR,const GUID*,P,D,const GUID*,P*)(&CLSID_ShellLink,NULL,1,&IID_IShellLinkW,&object);
  if(hr>=0&&object){P *v=*(P**)object;hr=((HR(*)(P,const W*))v[20])(object,target);
    if(hr>=0)hr=((HR(*)(P,const W*))v[9])(object,root);
    if(hr>=0)hr=((HR(*)(P,const W*))v[10])(object,args);
    if(hr>=0)hr=((HR(*)(P,const W*))v[7])(object,description);
    if(hr>=0)hr=((HR(*)(P,const W*,int))v[17])(object,icon,0);
    if(hr>=0)hr=((HR(*)(P,const GUID*,P*))v[0])(object,&IID_IPersistFile,&persist);
    if(hr>=0&&persist){P *t=*(P**)persist;hr=((HR(*)(P,const W*,int))t[6])(persist,link,1);((D(*)(P))t[2])(persist);}
    ((D(*)(P))v[2])(object);
  }
  CALL(CoUninitialize,void,void)();return hr>=0;
}
static int regstr(P key,const W *name,const W *value){return CALL(RegSetValueExW,int,P,const W*,D,D,const unsigned char*,D)(key,name,0,1,(const unsigned char*)value,(len(value)+1)*2)==0;}
static int register_uninstall(){
    P k=NULL;D disp=0,no=1;int r=CALL(RegCreateKeyExW,int,P,const W*,D,W*,D,D,P,P*,D*)(HKCU,REGKEY,0,NULL,0,0x20006,NULL,&k,&disp);if(r)return 0;
    cmd[0]=0;quote_append(cmd,uninstaller,16384);append(cmd,L" --uninstall",16384);
    int ok=regstr(k,L"DisplayName",L"SheetMind AI")&&regstr(k,L"DisplayVersion",L"0.2.0")&&regstr(k,L"Publisher",L"Mind Workspace")&&regstr(k,L"InstallLocation",root)&&regstr(k,L"DisplayIcon",app)&&regstr(k,L"UninstallString",cmd);
    CALL(RegSetValueExW,int,P,const W*,D,D,const unsigned char*,D)(k,L"NoModify",0,4,(unsigned char*)&no,4);
    CALL(RegSetValueExW,int,P,const W*,D,D,const unsigned char*,D)(k,L"NoRepair",0,4,(unsigned char*)&no,4);
    CALL(RegCloseKey,int,P)(k);return ok;
}
static void delete_shortcuts(){
  if(CALL(SHGetFolderPathW,HR,P,int,P,D,W*)(NULL,2,NULL,0,programs)>=0){
    path(linkpath,programs,L"SheetMind AI.lnk",N);CALL(DeleteFileW,B,const W*)(linkpath);
  }
  if(CALL(SHGetFolderPathW,HR,P,int,P,D,W*)(NULL,16,NULL,0,desktop)>=0){
    path(linkpath,desktop,L"SheetMind AI.lnk",N);CALL(DeleteFileW,B,const W*)(linkpath);
  }
}
static void remove_installed(){
    installpaths();
    // Wait briefly for the source uninstaller to exit, then remove only known app files.
    CALL(Sleep,void,D)(700);
    int ok=1;
    const W* files[4];files[0]=app;files[1]=html;files[2]=ico;files[3]=uninstaller;
    for(int i=0;i<4;i++){int tries=0;while(present(files[i])&&!CALL(DeleteFileW,B,const W*)(files[i])&&tries++<10)CALL(Sleep,void,D)(300);if(present(files[i]))ok=0;}
    delete_shortcuts();CALL(RegDeleteKeyW,int,P,const W*)(HKCU,REGKEY);CALL(RemoveDirectoryW,B,const W*)(root);
    box(ok?L"SheetMind AI was uninstalled. Your saved workbook files and local data have been preserved.":L"SheetMind AI could not remove every program file. Close the app, then remove the remaining program files from your local Programs folder. Workbook data is preserved.",ok?0x40:0x30);
    // Schedule only the temporary uninstaller file for deletion if the OS allows it.
    CALL(MoveFileExW,B,const W*,const W*,D)(self,NULL,4);
    CALL(ExitProcess,void,D)(ok?0:1);
}
static void start_remove(){
  if(box(L"Uninstall SheetMind AI? Your saved workbooks and local workspace data will be kept.",0x24)!=6)CALL(ExitProcess,void,D)(0);
  D n=CALL(GetTempPathW,D,D,W*)(N,temp);if(!n||n>=N)die(L"Could not locate the temporary folder.");
  path(base,temp,L"SheetMind-Uninstall-",N);add_decimal(base,CALL(GetCurrentProcessId,D,void)(),N);append(base,L".exe",N);
  if(!CALL(CopyFileW,B,const W*,const W*,B)(self,base,1))die(L"Could not prepare the temporary uninstaller.");
  cmd[0]=0;quote_append(cmd,base,16384);append(cmd,L" --remove",16384);
  if(!spawn(base,cmd,temp)){CALL(DeleteFileW,B,const W*)(base);die(L"Could not launch the uninstaller.");}
  CALL(ExitProcess,void,D)(0);
}
static void setup(){
    installpaths();
    copy(msg,L"Install SheetMind AI 0.2 for Windows?\r\n\r\nThe program will be installed for your Windows account in:\r\n",8192);
    append(msg,root,8192);append(msg,L"\r\n\r\nA Start menu shortcut, desktop shortcut and uninstall entry will be created. No administrator access, account or AI API is required.",8192);
    if(box(msg,0x24)!=6)CALL(ExitProcess,void,D)(0);
    if(!mkdirw(base)||!mkdirw(root))die(L"Could not create the installation folder.");
    if(!writefile(app,payload_app_start,(U)(payload_app_end-payload_app_start))||!writefile(html,payload_html_start,(U)(payload_html_end-payload_html_start))||!writefile(ico,payload_ico_start,(U)(payload_ico_end-payload_ico_start)))die(L"Could not write SheetMind program files. Close any running SheetMind windows and try again.");
    if(!equal(self,uninstaller)&&!CALL(CopyFileW,B,const W*,const W*,B)(self,uninstaller,0))die(L"The app files were installed but the uninstaller could not be written. Please run Setup again.");
    int start=0,desk=0;
    if(CALL(SHGetFolderPathW,HR,P,int,P,D,W*)(NULL,2,NULL,0,programs)>=0){
      path(linkpath,programs,L"SheetMind AI.lnk",N);start=shortcut(linkpath,app,L"",L"SheetMind AI — offline spreadsheet",app);
    }
    if(CALL(SHGetFolderPathW,HR,P,int,P,D,W*)(NULL,16,NULL,0,desktop)>=0){
      path(linkpath,desktop,L"SheetMind AI.lnk",N);desk=shortcut(linkpath,app,L"",L"SheetMind AI — offline spreadsheet",app);
    }
    int reg=register_uninstall();
    copy(msg,L"SheetMind AI installation completed.\r\n\r\n",8192);
    if(!start||!desk||!reg)append(msg,L"One or more shortcuts or the uninstall registration could not be created. You can still run SheetMindAI.exe or Uninstall.exe from the installation folder.\r\n\r\n",8192);
    append(msg,L"Launch SheetMind AI now?",8192);
    if(box(msg,0x24)==6){cmd[0]=0;quote_append(cmd,app,16384);if(!spawn(app,cmd,root))box(L"Could not start SheetMind AI. Open it from the Start menu.",0x30);}
    CALL(ExitProcess,void,D)(0);
}
#endif
void entry(void){
#ifdef SETUP
  modulepath();
  const W *line=CALL(GetCommandLineW,W*,void)();
  if(option(line,L"--remove"))remove_installed();
  if(option(line,L"--uninstall"))start_remove();
  setup();
#else
  launch_app();
#endif
}
