// Server-only prototype. Do not import this file into the desktop/browser bundle.
// The entitlement argument MUST come from a verified server-side payment/subscription record.
import {sign,createPrivateKey} from 'node:crypto';
import {MAX_OFFLINE_SECONDS,PRODUCT,validateClaims} from './verify.mjs';
export function issueOfflineLicense({entitlement,device,privateKey,now=Math.floor(Date.now()/1000)}){
 if(!entitlement||entitlement.product!==PRODUCT||entitlement.status!=='active'||entitlement.paymentVerified!==true||typeof entitlement.accountId!=='string'||!Number.isSafeInteger(entitlement.paidUntil)||entitlement.paidUntil<=now)throw Error('No verified active Desk 108 subscription');
 const exp=Math.min(entitlement.paidUntil,now+MAX_OFFLINE_SECONDS);
 const claims={v:1,issuer:'mailmindai.online',product:PRODUCT,sub:entitlement.accountId,device,iat:now,exp};validateClaims(claims,now,device);
 const key=typeof privateKey==='string'||Buffer.isBuffer(privateKey)?createPrivateKey(privateKey):privateKey;
 if(key?.type!=='private'||key.asymmetricKeyType!=='ec'||key.asymmetricKeyDetails?.namedCurve!=='prime256v1')throw Error('A dedicated P-256 server signing key is required');
 const body='DM108v1.'+Buffer.from(JSON.stringify(claims),'utf8').toString('base64url');
 const signature=sign('sha256',Buffer.from(body),{key,dsaEncoding:'ieee-p1363'}).toString('base64url');
 return body+'.'+signature;
}
