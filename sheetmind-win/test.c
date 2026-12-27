typedef unsigned short WCHAR;
typedef unsigned long long UINT64;
typedef unsigned int DWORD;
typedef unsigned long long HANDLE;
volatile UINT64 iat[2] __attribute__((section(".iat")))={0x1111111111111111,0x2222222222222222};
volatile unsigned char directory[4096] __attribute__((section(".impt")))={0x42};
const WCHAR msg[]=L"SheetMind AI";
void entry(void) {
  ((int (*)(HANDLE,const WCHAR*,const WCHAR*,DWORD))iat[0])(0,msg,msg,0x40);
  ((void (*)(DWORD))iat[1])(0);
}
