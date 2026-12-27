// Offline verifier: public keys only. No network, customer email, hardware fingerprint or secret.
const enc=new TextEncoder(); const dec=new TextDecoder('utf-8',{fatal:true});
export const MAX_OFFLINE_SECONDS=7*24*3600;
export const PRODUCT='desk108';
export function b64url(bytes){return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')}
export function decode64(x){if(typeof x!=='string'||!x||!/^[A-Za-z0-9_-]+$/.test(x)||x.length%4===1)throw Error('bad base64url');const bin=atob(x.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-x.length%4)%4));const bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));if(b64url(bytes)!==x)throw Error('noncanonical encoding');return bytes;}
export function validateClaims(c,now,device){
 const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{16,128}$/.test(x);
 if(!c||Object.keys(c).sort().join(',')!=='device,exp,iat,issuer,product,sub,v'||c.v!==1||c.product!==PRODUCT||c.issuer!=='mailmindai.online'||!id(c.sub)||!id(device)||c.device!==device||!Number.isSafeInteger(c.iat)||!Number.isSafeInteger(c.exp)||c.iat<=0||c.exp<=c.iat||c.exp-c.iat>MAX_OFFLINE_SECONDS||c.iat>now+300||c.exp<=now)throw Error('invalid or inactive entitlement');
 return c;
}
export async function verifyOffline(token,publicSPKI,device,now=Math.floor(Date.now()/1000),lastVerifiedTime=0){
 try{
  if(!Number.isSafeInteger(now)||!Number.isSafeInteger(lastVerifiedTime)||lastVerifiedTime<0||now+300<lastVerifiedTime)return {ok:false,reason:'clock-check'};
  if(typeof token!=='string'||token.length>4096)throw Error('invalid token');
  const [prefix,payload,sig,extra]=token.split('.');if(prefix!=='DM108v1'||extra!==undefined||!payload||!sig)throw Error('invalid envelope');
  const signature=decode64(sig);if(signature.length!==64)throw Error('invalid signature length');
  const key=await crypto.subtle.importKey('spki',publicSPKI,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,signature,enc.encode(prefix+'.'+payload)))return {ok:false,reason:'signature'};
  const c=validateClaims(JSON.parse(dec.decode(decode64(payload))),Math.max(now,lastVerifiedTime),device);
  return {ok:true,expires:c.exp,subject:c.sub,lastVerifiedTime:Math.max(now,lastVerifiedTime)};
 }catch{return {ok:false,reason:'invalid-or-expired'};}
}
